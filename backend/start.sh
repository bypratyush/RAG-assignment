#!/bin/bash
# Local dev:  bash start.sh
# Render uses the start command directly, not this script
cd "$(dirname "$0")"
source venv/bin/activate
uvicorn main:app --host 0.0.0.0 --port 8000 --reload --reload-exclude "chroma_store"
