"""
Corrective RAG (CRAG) — adds a grading step between retrieval and generation.

Pipeline:
  1. Retrieve top-N chunks from ChromaDB
  2. Grade each chunk: relevant / partial / irrelevant
  3. Branch:
     - >= 2 relevant      → answer with the relevant ones
     - only partial       → rewrite query, retry retrieval, re-grade
     - all irrelevant     → fall back to web search via Tavily
"""

import os
import json
import re
from typing import Literal, TypedDict
from groq import Groq
from tavily import TavilyClient

import re
from rag_engine import retrieve

# Phrases that signal the user wants a web search regardless of document relevance
_WEB_INTENT_RE = re.compile(
    r"\b(web\s*search|search\s+(?:the\s+)?web|search\s+online|look\s+(?:it\s+)?up\s+online|"
    r"google\s+(?:it|this|that)|search\s+google|find\s+online|on\s+the\s+(?:internet|web))\b",
    re.IGNORECASE,
)


def wants_web_search(question: str) -> bool:
    return bool(_WEB_INTENT_RE.search(question))

Grade = Literal["relevant", "partial", "irrelevant"]

GRADER_MODEL = "llama-3.1-8b-instant"  # fast on Groq
REWRITER_MODEL = "llama-3.1-8b-instant"

_groq_client: Groq | None = None
_tavily_client: TavilyClient | None = None


def _get_groq() -> Groq:
    global _groq_client
    if _groq_client is None:
        _groq_client = Groq(api_key=os.environ.get("GROQ_API_KEY", ""))
    return _groq_client


def _get_tavily() -> TavilyClient | None:
    global _tavily_client
    if _tavily_client is None:
        key = os.environ.get("TAVILY_API_KEY")
        if not key:
            return None
        _tavily_client = TavilyClient(api_key=key)
    return _tavily_client


class GradedChunk(TypedDict):
    text: str
    grade: Grade


class CRAGResult(TypedDict):
    chunks: list[str]                # the chunks chosen as final context
    relevant_count: int
    partial_count: int
    irrelevant_count: int
    rewritten_query: str | None      # the rewritten query, if rewriting happened
    web_search_used: bool
    source: Literal["document", "web", "none"]


# ── Grader ────────────────────────────────────────────────────────────────────

GRADER_SYSTEM = (
    "You are a STRICT relevance grader. For each numbered text chunk, decide whether it "
    "actually contains information needed to answer the user's question.\n\n"
    "Grades (be strict — when in doubt, mark irrelevant):\n"
    '  "relevant"   – contains specific facts that DIRECTLY answer the question\n'
    '  "partial"    – mentions the same topic/entity AND has facts that contribute to answering\n'
    '  "irrelevant" – different topic, or only tangentially related, or just keyword overlap\n\n'
    "Important: a chunk that merely shares a few words with the question but talks about a different "
    "subject is IRRELEVANT, not partial. Only mark partial if the chunk is genuinely about the question's topic.\n\n"
    'Output ONLY a JSON array, one object per chunk in order: '
    '[{"id":1,"grade":"relevant"},{"id":2,"grade":"irrelevant"}, ...]. No explanation.'
)


def grade_chunks(question: str, chunks: list[str]) -> list[GradedChunk]:
    if not chunks:
        return []

    numbered = "\n\n".join(f"[{i + 1}] {c}" for i, c in enumerate(chunks))
    user = f"Question: {question}\n\nChunks:\n{numbered}"

    try:
        completion = _get_groq().chat.completions.create(
            model=GRADER_MODEL,
            messages=[
                {"role": "system", "content": GRADER_SYSTEM},
                {"role": "user", "content": user},
            ],
            temperature=0,
            max_tokens=400,
        )
        raw = completion.choices[0].message.content or "[]"
        # Strip markdown code fences if the model wrapped them
        match = re.search(r"\[.*\]", raw, re.DOTALL)
        parsed = json.loads(match.group(0)) if match else []
    except Exception:
        # If grading fails, treat everything as partial so we still try
        return [{"text": c, "grade": "partial"} for c in chunks]

    graded: list[GradedChunk] = []
    for i, chunk in enumerate(chunks):
        grade = "partial"
        for entry in parsed:
            if entry.get("id") == i + 1:
                g = entry.get("grade", "partial")
                if g in ("relevant", "partial", "irrelevant"):
                    grade = g
                break
        graded.append({"text": chunk, "grade": grade})  # type: ignore[arg-type]
    return graded


# ── Query rewriter ────────────────────────────────────────────────────────────

REWRITER_SYSTEM = (
    "Rewrite the user's question to make it more specific and easier to retrieve. "
    "Expand acronyms, add relevant context words, and convert short queries into full sentences. "
    "Output ONLY the rewritten question — no preamble, no explanation."
)


def rewrite_query(question: str) -> str:
    try:
        completion = _get_groq().chat.completions.create(
            model=REWRITER_MODEL,
            messages=[
                {"role": "system", "content": REWRITER_SYSTEM},
                {"role": "user", "content": question},
            ],
            temperature=0.3,
            max_tokens=120,
        )
        return (completion.choices[0].message.content or question).strip().strip('"')
    except Exception:
        return question


# ── Web search fallback ───────────────────────────────────────────────────────

def web_search(question: str, max_results: int = 4) -> list[str]:
    client = _get_tavily()
    if client is None:
        print("[CRAG] web_search skipped: TAVILY_API_KEY not set")
        return []
    try:
        result = client.search(query=question, max_results=max_results, search_depth="basic")
        chunks = [r["content"] for r in result.get("results", []) if r.get("content")]
        print(f"[CRAG] web_search → {len(chunks)} results for: {question[:60]}")
        return chunks
    except Exception as e:
        print(f"[CRAG] web_search FAILED: {type(e).__name__}: {e}")
        return []


# ── Main CRAG flow ────────────────────────────────────────────────────────────

def crag_retrieve(question: str, k: int = 8) -> CRAGResult:
    """Retrieve + grade + (optionally) rewrite + (optionally) web-search."""
    counts = {"relevant_count": 0, "partial_count": 0, "irrelevant_count": 0}

    raw_chunks = retrieve(question, k=k)

    if not raw_chunks:
        # No document indexed — go straight to web search
        web_chunks = web_search(question)
        return {
            "chunks": web_chunks,
            "rewritten_query": None,
            "web_search_used": bool(web_chunks),
            "source": "web" if web_chunks else "none",
            **counts,
        }

    graded = grade_chunks(question, raw_chunks)
    relevant = [g["text"] for g in graded if g["grade"] == "relevant"]
    partial = [g["text"] for g in graded if g["grade"] == "partial"]
    irrelevant = [g["text"] for g in graded if g["grade"] == "irrelevant"]
    counts = {
        "relevant_count": len(relevant),
        "partial_count": len(partial),
        "irrelevant_count": len(irrelevant),
    }

    # Branch 1: enough relevant chunks → use them
    if len(relevant) >= 2:
        return {
            "chunks": relevant[:5],
            "rewritten_query": None,
            "web_search_used": False,
            "source": "document",
            **counts,
        }

    rewritten_used: str | None = None

    # Branch 2: at least one relevant or some partials → try rewriting once
    if len(relevant) >= 1 or len(partial) >= 2:
        rewritten = rewrite_query(question)
        if rewritten and rewritten.lower() != question.lower():
            rewritten_used = rewritten
            retry_chunks = retrieve(rewritten, k=k)
            retry_graded = grade_chunks(rewritten, retry_chunks)
            retry_relevant = [g["text"] for g in retry_graded if g["grade"] == "relevant"]
            retry_partial = [g["text"] for g in retry_graded if g["grade"] == "partial"]
            counts = {
                "relevant_count": len(relevant) + len(retry_relevant),
                "partial_count": len(partial) + len(retry_partial),
                "irrelevant_count": counts["irrelevant_count"]
                + sum(1 for g in retry_graded if g["grade"] == "irrelevant"),
            }
            combined_relevant = relevant + retry_relevant
            combined_partial = partial + retry_partial

            # If retry surfaced enough relevant chunks, use them
            if len(combined_relevant) >= 2:
                return {
                    "chunks": combined_relevant[:5],
                    "rewritten_query": rewritten_used,
                    "web_search_used": False,
                    "source": "document",
                    **counts,
                }
            # Otherwise update relevant/partial pools for fallthrough
            relevant = combined_relevant
            partial = combined_partial

    # Branch 3: still no strong document match → web search fallback
    web_chunks = web_search(question)
    if web_chunks:
        return {
            "chunks": web_chunks,
            "rewritten_query": rewritten_used,
            "web_search_used": True,
            "source": "web",
            **counts,
        }

    # Last resort: best-effort with whatever chunks we have
    fallback = (relevant + partial)[:3]
    return {
        "chunks": fallback,
        "rewritten_query": rewritten_used,
        "web_search_used": False,
        "source": "document" if fallback else "none",
        **counts,
    }
