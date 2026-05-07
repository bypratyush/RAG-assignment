#!/bin/bash
# Run from the backend/ directory:  bash start.sh
cd "$(dirname "$0")"
source venv/bin/activate
uvicorn main:app --host 0.0.0.0 --port 8000 --reload --reload-exclude "chroma_store"
