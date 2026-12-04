#!/usr/bin/env python3
"""Локальный просмотр сайта без кэша: python3 tools/serve.py  →  http://127.0.0.1:8765"""
import http.server, functools, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


http.server.ThreadingHTTPServer(("127.0.0.1", 8765), functools.partial(NoCache, directory=ROOT)).serve_forever()
