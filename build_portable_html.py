#!/usr/bin/env python3
"""
Kamgouz — Taşınabilir Tek Dosya Mobil HTML Oluşturucu
index.html + styles/main.css + 32 JS modülünü tek bir çevrimdışı .html dosyasında birleştirir.
"""
import base64
import os
import re

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(ROOT, "dist")
OUT_FILE = os.path.join(OUT_DIR, "Kamgouz-Mobil-TekDosya.html")

def read_text(rel_path):
    with open(os.path.join(ROOT, rel_path), "r", encoding="utf-8") as f:
        return f.read()

def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    html = read_text("index.html")
    css = read_text("styles/main.css")

    # Inline SVG icon as data URI for favicon & apple-touch-icon fallback
    svg_b64 = base64.b64encode(read_text("icons/icon.svg").encode("utf-8")).decode("ascii")
    with open(os.path.join(ROOT, "icons/apple-touch-icon.png"), "rb") as f:
        apple_b64 = base64.b64encode(f.read()).decode("ascii")

    html = re.sub(
        r'<link rel="icon" type="image/svg\+xml" href="[^"]*"\s*/>',
        f'<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,{svg_b64}" />',
        html,
    )
    html = re.sub(
        r'<link rel="apple-touch-icon"[^>]*href="[^"]*"\s*/>',
        f'<link rel="apple-touch-icon" sizes="180x180" href="data:image/png;base64,{apple_b64}" />',
        html,
    )
    html = re.sub(r'<link rel="manifest"[^>]*/>\s*', '', html)
    html = re.sub(
        r'<link rel="stylesheet" href="styles/main\.css[^"]*"\s*/>',
        lambda _: f"<style>\n{css}\n</style>",
        html,
    )

    def inline_img(match):
        src = match.group(1).split("?")[0]
        img_path = os.path.join(ROOT, src)
        if not os.path.exists(img_path):
            return match.group(0)
        ext = "webp" if src.lower().endswith(".webp") else ("jpeg" if src.lower().endswith((".jpg", ".jpeg")) else "png")
        with open(img_path, "rb") as f:
            b64 = base64.b64encode(f.read()).decode("ascii")
        return f'src="data:image/{ext};base64,{b64}"'

    html = re.sub(r'src="(assets/[^"]+\.(?:png|jpg|jpeg|webp))(?:\?[^"]*)?"', inline_img, html)

    def inline_script(match):
        src = match.group(1).split("?")[0]
        js = read_text(src)
        js_safe = js.replace("</script>", "<\\/script>")
        return f"<script>\n{js_safe}\n</script>"

    html = re.sub(r'<script src="([^"]+)"(?:\s+defer)?></script>', inline_script, html)

    with open(OUT_FILE, "w", encoding="utf-8") as f:
        f.write(html)
    print(f"BUILT_PORTABLE_HTML_OK: {OUT_FILE} ({os.path.getsize(OUT_FILE)} bytes)")

if __name__ == "__main__":
    main()
