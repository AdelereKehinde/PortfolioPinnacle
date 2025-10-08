#!/usr/bin/env python3
"""
Advanced Portfolio Backend Runner
"""
import uvicorn
from main import app

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        workers=1,  # SQLite doesn't support multiple workers
        log_level="info",
        access_log=True
    )