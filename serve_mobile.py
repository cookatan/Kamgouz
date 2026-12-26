#!/usr/bin/env python3
import http.server
import os
import socket
import socketserver

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = 8765

def get_lan_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("8.8.8.8", 80))
        return s.getsockname()[0]
    except Exception:
        return "127.0.0.1"
    finally:
        s.close()

class ReusableTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True

def main():
    os.chdir(ROOT)
    ip = get_lan_ip()
    url = f"http://{ip}:{PORT}/index.html"
    print("=" * 64)
    print("  KAMGOUZ — TELEFON & MOBIL UYGULAMA SUNUCUSU")
    print("=" * 64)
    print(f"  Telefonunuzdan ayni Wi-Fi aginda bu adresi acin:")
    print(f"  >>>  {url}")
    print("")
    print("  iPhone (Safari): Paylas -> 'Ana Ekrana Ekle'")
    print("  Android (Chrome): Menu (⋮) -> 'Uygulamayi yukle' / 'Ana ekrana ekle'")
    print("  Kurduktan sonra internet / sunucu olmadan cevrimdisi da calisir.")
    print("  Kapatmak icin Ctrl+C tuslarina basin.")
    print("=" * 64)
    handler = http.server.SimpleHTTPRequestHandler
    with ReusableTCPServer(("0.0.0.0", PORT), handler) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nSunucu durduruldu.")

if __name__ == "__main__":
    main()
