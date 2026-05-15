"""
FastAPI server — uses Groq (free) for LLM inference.
Switch LLM_BACKEND to "bedrock" once AWS model access is approved.
"""

import os
import json
import boto3
from groq import Groq
from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from rag_engine import ingest_document, has_document, warmup
from crag import crag_retrieve, web_search, wants_web_search

load_dotenv()

app = FastAPI(title="RAG Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── LLM config ─────────────────────────────────────────────────────────────────
# Set to "bedrock" once AWS Anthropic use-case form is approved
LLM_BACKEND = "groq"

groq_client = Groq(api_key=os.environ.get("GROQ_API_KEY", ""))

bedrock = boto3.client(
    service_name="bedrock-runtime",
    region_name=os.environ.get("AWS_DEFAULT_REGION", "us-east-1"),
    aws_access_key_id=os.environ.get("AWS_ACCESS_KEY_ID"),
    aws_secret_access_key=os.environ.get("AWS_SECRET_ACCESS_KEY"),
)

SYSTEM_PROMPT_WITH_CONTEXT = (
    "You are a helpful assistant. Answer the user's question using ONLY the "
    "context provided below. If the answer is not present in the context, say so clearly. "
    "Do not make up information."
)

SYSTEM_PROMPT_NO_CONTEXT = (
    "You are a helpful assistant. Answer the user's question to the best of your ability."
)


def call_groq(system: str, user_message: str) -> str:
    completion = groq_client.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user_message},
        ],
        temperature=0.2,
        max_tokens=1024,
    )
    return completion.choices[0].message.content


def call_bedrock(system: str, user_message: str) -> str:
    body = json.dumps({
        "anthropic_version": "bedrock-2023-05-31",
        "max_tokens": 1024,
        "temperature": 0.2,
        "system": system,
        "messages": [{"role": "user", "content": user_message}],
    })
    response = bedrock.invoke_model(
        modelId="anthropic.claude-3-haiku-20240307-v1:0",
        contentType="application/json",
        accept="application/json",
        body=body,
    )
    result = json.loads(response["body"].read())
    return result["content"][0]["text"]


def call_llm(system: str, user_message: str) -> str:
    if LLM_BACKEND == "bedrock":
        return call_bedrock(system, user_message)
    return call_groq(system, user_message)


# ── Startup warmup ─────────────────────────────────────────────────────────────

@app.on_event("startup")
async def startup_event():
    import threading
    threading.Thread(target=warmup, daemon=True).start()


# ── /reset ─────────────────────────────────────────────────────────────────────

@app.post("/reset")
async def reset():
    """Clear the vector store — called when the user starts a new chat."""
    from rag_engine import _get_collection
    _get_collection(reset=True)
    return {"ok": True}


# ── /upload ────────────────────────────────────────────────────────────────────

IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".gif"}
DOC_EXTS = {".pdf", ".txt"}


def extract_text_from_image(file_bytes: bytes, mime_type: str) -> str:
    """Use a vision LLM to transcribe all text and describe the image content."""
    import base64
    b64 = base64.b64encode(file_bytes).decode("utf-8")
    data_url = f"data:{mime_type};base64,{b64}"

    completion = groq_client.chat.completions.create(
        model="meta-llama/llama-4-scout-17b-16e-instruct",
        messages=[
            {
                "role": "user",
                "content": [
                    {
                        "type": "text",
                        "text": (
                            "Transcribe ALL text visible in this image word-for-word. "
                            "Then describe any charts, diagrams, tables, or visual elements in detail. "
                            "Be thorough — this will be the only record of the image's content."
                        ),
                    },
                    {"type": "image_url", "image_url": {"url": data_url}},
                ],
            }
        ],
        temperature=0.1,
        max_tokens=2048,
    )
    return completion.choices[0].message.content


@app.post("/upload")
async def upload_document(file: UploadFile = File(...)):
    ext = os.path.splitext(file.filename or "")[-1].lower()
    if ext not in DOC_EXTS and ext not in IMAGE_EXTS:
        raise HTTPException(400, f"Unsupported file type '{ext}'. Accepted: PDF, TXT, PNG, JPG, WEBP, GIF")

    file_bytes = await file.read()
    if len(file_bytes) > 20 * 1024 * 1024:
        raise HTTPException(400, "File too large (max 20 MB)")

    try:
        if ext in IMAGE_EXTS:
            mime = f"image/{'jpeg' if ext in ('.jpg', '.jpeg') else ext[1:]}"
            extracted = extract_text_from_image(file_bytes, mime)
            # Feed the extracted text into the same RAG pipeline as a .txt file
            stats = ingest_document(file.filename, extracted.encode("utf-8"))
            stats["source_type"] = "image"
        else:
            stats = ingest_document(file.filename, file_bytes)
            stats["source_type"] = "document"
    except ValueError as e:
        raise HTTPException(422, str(e))

    return {
        "ok": True,
        "message": f"Ingested '{stats['filename']}' — {stats['chunk_count']} chunks from {stats['char_count']:,} characters.",
        **stats,
    }


# ── /chat ──────────────────────────────────────────────────────────────────────

class ChatRequest(BaseModel):
    message: str
    pasted_context: str | None = None


@app.post("/chat")
async def chat(req: ChatRequest):
    if not req.message.strip() and not req.pasted_context:
        raise HTTPException(400, "Message cannot be empty")

    context_parts: list[str] = []
    crag_meta = {
        "relevant_count": 0,
        "partial_count": 0,
        "irrelevant_count": 0,
        "rewritten_query": None,
        "web_search_used": False,
        "source": "none",
    }

    tavily_available = bool(os.environ.get("TAVILY_API_KEY"))
    explicit_web = wants_web_search(req.message) and tavily_available
    has_doc = has_document()

    # 1. Run CRAG over the document whenever one is loaded — preserves doc context
    if has_doc:
        crag = crag_retrieve(req.message, k=8)
        crag_meta = {
            "relevant_count": crag["relevant_count"],
            "partial_count": crag["partial_count"],
            "irrelevant_count": crag["irrelevant_count"],
            "rewritten_query": crag["rewritten_query"],
            "web_search_used": crag["web_search_used"],
            "source": crag["source"],
        }
        if crag["chunks"]:
            label = "From web search" if crag["web_search_used"] else "From uploaded document"
            context_parts.append(f"**{label}:**\n" + "\n\n---\n\n".join(crag["chunks"]))

    # 2. Run an additional web search when:
    #    - user explicitly asked for it, OR
    #    - there's no document and Tavily is available, OR
    #    - the document was loaded but produced ZERO directly-relevant chunks
    no_strong_doc_match = has_doc and crag_meta.get("relevant_count", 0) == 0
    need_web = explicit_web or (not has_doc and tavily_available) or no_strong_doc_match
    already_did_web = crag_meta.get("web_search_used", False)

    if need_web and not already_did_web and tavily_available:
        web_chunks = web_search(req.message)
        if web_chunks:
            crag_meta["web_search_used"] = True
            if crag_meta.get("source") in (None, "none"):
                crag_meta["source"] = "web"
            context_parts.append("**From web search:**\n" + "\n\n---\n\n".join(web_chunks))

    # 2. Pasted text the user included inline
    if req.pasted_context and req.pasted_context.strip():
        context_parts.append("**From pasted text:**\n" + req.pasted_context.strip())

    if context_parts:
        context = "\n\n" + "\n\n===\n\n".join(context_parts)
        user_prompt = f"Context:{context}\n\nQuestion: {req.message}"
        reply = call_llm(SYSTEM_PROMPT_WITH_CONTEXT, user_prompt)
    else:
        reply = call_llm(SYSTEM_PROMPT_NO_CONTEXT, req.message)

    return {"reply": reply, **crag_meta}
