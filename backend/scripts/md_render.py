"""Markdown -> standalone HTML page (shared by the site builder and the submission packager)."""
import re

import markdown

LIST_ITEM = re.compile(r"^\s*([-*]|\d+\.)\s")

CSS = """body{font:15px/1.55 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#191919;max-width:860px;margin:0 auto;padding:24px}
h1{font-size:26px;color:#0b4f4a}h2{font-size:19px;color:#0b4f4a;margin-top:28px}h3{font-size:16px}
a{color:#00897b}table{border-collapse:collapse;width:100%;font-size:13px;margin:8px 0;display:block;overflow-x:auto}
th,td{border-bottom:1px solid #e3e6ea;padding:5px 8px;text-align:left;vertical-align:top}th{color:#5f6b76}
code{background:#eef4f3;padding:0 4px;border-radius:3px;font-size:13px}pre{background:#eef4f3;padding:10px;overflow-x:auto}
nav.back{font-size:13px;margin-bottom:8px}
@media print{body{font-size:10.5pt;max-width:none;padding:0}nav.back{display:none}table{display:table}}
@page{size:A4;margin:16mm}"""


def ensure_list_spacing(text: str) -> str:
    """python-markdown needs a blank line before a list that follows a paragraph (GitHub doesn't)."""
    out = []
    for line in text.splitlines():
        if (LIST_ITEM.match(line) and out and out[-1].strip() and not LIST_ITEM.match(out[-1])
                and not out[-1].startswith(("  ", "|"))):
            out.append("")
        out.append(line)
    return "\n".join(out)


def md_page(text: str, title: str, back_link: str | None = None, link_map: dict | None = None) -> str:
    body = markdown.markdown(ensure_list_spacing(text), extensions=["tables", "fenced_code"])
    for old, new in (link_map or {}).items():
        body = body.replace(f'href="{old}"', f'href="{new}"')
    back = f'<nav class="back"><a href="{back_link}">← Back to overview</a></nav>' if back_link else ""
    return (f"<!DOCTYPE html><html lang='en'><head><meta charset='utf-8'>"
            f"<meta name='viewport' content='width=device-width, initial-scale=1'><title>{title}</title>"
            f"<style>{CSS}</style></head><body>{back}{body}</body></html>")
