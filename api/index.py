"""Vercel Python Serverless Function entrypoint."""

import os
import sys

# Ensure project root is importable when Vercel invokes api/index.py
_ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if _ROOT_DIR not in sys.path:
    sys.path.insert(0, _ROOT_DIR)

from server import TrackerRequestHandler, ensure_db_ready

# Initialize local /tmp SQLite schema on cold start; remote Upstash sync runs per API request
ensure_db_ready(sync_remote=False)


class handler(TrackerRequestHandler):
    """Vercel BaseHTTPRequestHandler serverless function handler."""

    pass
