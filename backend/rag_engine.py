"""
RAG Engine — document ingestion, chunking, embedding, retrieval.

Pipeline:
  PDF/TXT  →  extract text  →  split into chunks  →  embed  →  store in ChromaDB
  Query    →  embed query   →  cosine similarity  →  top-k chunks  →  return as context
"""

import uuid
import fitz  # PyMuPDF
import chromadb
from chromadb.utils.embedding_functions import SentenceTransformerEmbeddingFunction
from langchain_text_splitters import RecursiveCharacterTextSplitter

# ── Embedding model (runs locally, no API key needed) ──────────────────────────
# all-MiniLM-L6-v2: 384-dim vectors, ~22MB, fast on CPU
EMBED_MODEL = "all-MiniLM-L6-v2"

embedding_fn = SentenceTransformerEmbeddingFunction(model_name=EMBED_MODEL)

# ── ChromaDB: in-memory, no filesystem dependency — works on any platform ──────
chroma_client = chromadb.EphemeralClient()

# One collection per session; we reset on each new document upload
_collection_name = "rag_docs"


def _get_collection(reset: bool = False) -> chromadb.Collection:
    if reset:
        try:
            chroma_client.delete_collection(_collection_name)
        except Exception:
            pass
    return chroma_client.get_or_create_collection(
        name=_collection_name,
        embedding_function=embedding_fn,
        metadata={"hnsw:space": "cosine"},
    )


# ── Text extraction ────────────────────────────────────────────────────────────

def extract_text_from_pdf(file_bytes: bytes) -> str:
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    pages = []
    for page in doc:
        pages.append(page.get_text())
    return "\n".join(pages)


def extract_text_from_txt(file_bytes: bytes) -> str:
    return file_bytes.decode("utf-8", errors="replace")


# ── Chunking ───────────────────────────────────────────────────────────────────
# RecursiveCharacterTextSplitter tries paragraph → sentence → word boundaries.
# chunk_size=512 tokens ≈ ~400 chars; overlap=15% prevents context loss at edges.

splitter = RecursiveCharacterTextSplitter(
    chunk_size=500,
    chunk_overlap=75,
    separators=["\n\n", "\n", ". ", " ", ""],
)


def chunk_text(text: str) -> list[str]:
    return splitter.split_text(text)


# ── Ingest: extract → chunk → embed → store ───────────────────────────────────

def ingest_document(filename: str, file_bytes: bytes) -> dict:
    """Parse a file and load all chunks into ChromaDB. Returns stats."""
    if filename.lower().endswith(".pdf"):
        raw_text = extract_text_from_pdf(file_bytes)
    else:
        raw_text = extract_text_from_txt(file_bytes)

    if not raw_text.strip():
        raise ValueError("Could not extract any text from the document.")

    chunks = chunk_text(raw_text)
    if not chunks:
        raise ValueError("Document produced no chunks after splitting.")

    collection = _get_collection(reset=True)

    # ChromaDB batches embeddings internally; we just supply ids + documents
    ids = [str(uuid.uuid4()) for _ in chunks]
    metadatas = [{"source": filename, "chunk_index": i} for i, _ in enumerate(chunks)]

    collection.add(documents=chunks, ids=ids, metadatas=metadatas)

    return {
        "filename": filename,
        "char_count": len(raw_text),
        "chunk_count": len(chunks),
    }


# ── Retrieve: embed query → cosine search → top-k chunks ──────────────────────

def retrieve(query: str, k: int = 5) -> list[str]:
    """Return the k most relevant text chunks for the query."""
    collection = _get_collection()
    if collection.count() == 0:
        return []

    results = collection.query(
        query_texts=[query],
        n_results=min(k, collection.count()),
    )
    # results["documents"] is a list-of-lists (one per query)
    return results["documents"][0]


def has_document() -> bool:
    try:
        return _get_collection().count() > 0
    except Exception:
        return False


def warmup():
    """Force the embedding model to load at server startup so the first upload isn't slow."""
    embedding_fn(["warmup"])
