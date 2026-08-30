#!/usr/bin/env python3
"""
Cisco Cyber Security Lab - One-Click Launcher
Binds explicitly to 127.0.0.1 (IPv4), handles busy ports automatically, and opens browser.
"""
import http.server
import socketserver
import webbrowser
import os
import socket

DIRECTORY = os.path.dirname(os.path.abspath(__file__))

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

class ReusableTCPServer(socketserver.TCPServer):
    allow_reuse_address = True

def find_available_port(start_port=8080):
    port = start_port
    while port < 8100:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            if s.connect_ex(('127.0.0.1', port)) != 0:
                return port
        port += 1
    return start_port

def main():
    os.chdir(DIRECTORY)
    port = find_available_port(8080)
    
    with ReusableTCPServer(("127.0.0.1", port), Handler) as httpd:
        url = f"http://127.0.0.1:{port}"
        print(f"\n===========================================================")
        print(f"🚀 Cisco Cyber Security Lab is LIVE at: {url}")
        print(f"===========================================================\n")
        webbrowser.open(url)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer stopped.")

if __name__ == "__main__":
    main()
