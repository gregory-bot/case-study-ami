"""Markdown -> print-ready HTML in the website's theme (used by build_pdfs.py).

The look mirrors the React site: Baloo 2 headings, Fira Sans body, the deep-teal to cyan
gradient header, coral accents, tinted table headers. Chrome prints the HTML to A4 PDF;
CSS page-margin boxes add the running footer and page numbers.
"""
import html
import re

import markdown

LIST_ITEM = re.compile(r"^\s*([-*]|\d+\.)\s")

FONTS = ("<link rel='preconnect' href='https://fonts.googleapis.com'>"
         "<link rel='preconnect' href='https://fonts.gstatic.com' crossorigin>"
         "<link href='https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800"
         "&family=Fira+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400&display=block' rel='stylesheet'>")

THEME_CSS = """
:root{--night:#243233;--deep:#285756;--teal:#3b7576;--sea:#469394;--cyan:#62ccd1;--coral:#e54d4f;
--amber:#eba44d;--ink:#1d2b2c;--muted:#5b6b6c;--line:#dfe7e7;--tint:#eef6f5;--sand:#fbf8f4}
*{box-sizing:border-box}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;padding:0 16mm;font:10pt/1.5 'Fira Sans',Arial,sans-serif;color:var(--ink)}
h1,h2,h3,h4{font-family:'Baloo 2','Fira Sans',sans-serif;color:var(--deep);line-height:1.15;margin:0}
a{color:var(--teal);text-decoration:none;border-bottom:1px solid rgba(59,117,118,.35)}
strong,b{font-weight:600}
code{font:8.6pt/1.3 'SFMono-Regular',Menlo,Consolas,monospace;background:var(--tint);color:var(--deep);padding:1px 4px;border-radius:4px}
pre{background:var(--tint);padding:8px 10px;border-radius:8px;overflow:hidden;white-space:pre-wrap}
pre code{background:none;padding:0}
.brand{display:flex;align-items:center;gap:8px;font:700 10.5pt 'Baloo 2',sans-serif;color:#fff}
.brand small{display:block;font:400 7.5pt 'Fira Sans',sans-serif;opacity:.85}
.bars{display:flex;align-items:flex-end;gap:2.5px;height:20px}
.bars i{display:block;width:5px;border-radius:3px}
.bars i:nth-child(1){height:11px;background:var(--coral)}
.bars i:nth-child(2){height:15px;background:var(--amber)}
.bars i:nth-child(3){height:20px;background:var(--cyan)}
.band{margin:0 -16mm 7mm;padding:11mm 16mm 9mm;color:#fff;position:relative;overflow:hidden;
  background:linear-gradient(115deg,var(--deep) 0%,var(--sea) 58%,var(--cyan) 100%)}
.band::after{content:"";position:absolute;inset:0;opacity:.13;
  background:repeating-radial-gradient(circle at 8% 130%,transparent 0 26px,rgba(255,255,255,.7) 27px 28px)}
.band>*{position:relative;z-index:1}
.eyebrow{font:600 7.6pt 'Fira Sans',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#ffe3a6;margin:9mm 0 2mm}
.band h1{color:#fff;font-size:25pt;font-weight:800;margin:0}
.band .lede{font-size:10.5pt;color:rgba(255,255,255,.93);margin:3mm 0 0;max-width:150mm}
.band .meta{font-size:7.8pt;color:rgba(255,255,255,.8);margin-top:4mm}
.prose h1{display:none}
.prose h2{font-size:15pt;margin:7mm 0 2.5mm;padding-top:1mm;break-after:avoid;break-inside:avoid}
.prose h2+p,.prose h3+p{break-after:avoid}
.prose h2::before{content:"";display:block;width:26px;height:3px;border-radius:2px;background:var(--coral);margin-bottom:2.2mm}
.prose h3{font-size:12pt;margin:5mm 0 1.5mm;break-after:avoid;break-inside:avoid}
.prose p{margin:2mm 0}
.prose ul,.prose ol{margin:1.5mm 0;padding-left:5.5mm}
.prose li{margin:1mm 0}
.prose li::marker{color:var(--sea)}
.prose hr{border:0;border-top:1px solid var(--line);margin:6mm 0}
.prose blockquote{margin:3mm 0;padding:3mm 4mm;background:var(--tint);border-left:3px solid var(--sea);border-radius:0 8px 8px 0}
table{width:100%;border-collapse:separate;border-spacing:0;font-size:8.6pt;margin:2.5mm 0 3.5mm;
  border:1px solid var(--line);border-radius:8px;overflow:hidden;font-variant-numeric:tabular-nums}
thead{display:table-header-group}
tr{break-inside:avoid}
th{background:var(--tint);color:var(--deep);font-weight:600;text-align:left;padding:2mm 2.5mm;font-size:7.8pt;
  text-transform:uppercase;letter-spacing:.04em}
td{padding:1.8mm 2.5mm;border-top:1px solid var(--line);vertical-align:top}
.check{display:inline-block;width:9px;height:9px;border:1.3px solid var(--sea);border-radius:2px;margin-right:5px;vertical-align:-1px}
.prose li.task{list-style:none;margin-left:-5mm}
.figure{margin:3mm 0 5mm;break-inside:avoid}
.figure img{width:100%;border:1px solid var(--line);border-radius:8px;display:block}
.figure figcaption{font-size:8pt;color:var(--muted);margin-top:1.5mm}
.callout{background:var(--night);color:#fff;border-radius:10px;padding:4mm 5mm;margin:4mm 0;break-inside:avoid}
.callout b{color:var(--amber)}
@page{size:A4;margin:14mm 0 16mm;
  @bottom-left{content:"WYE Analytics";font:7.5pt 'Fira Sans',sans-serif;color:#7d8b8c;padding-left:16mm}
  @bottom-right{content:"Page " counter(page) " of " counter(pages);font:7.5pt 'Fira Sans',sans-serif;color:#7d8b8c;padding-right:16mm}}
@page:first{margin-top:0}
"""


def ensure_list_spacing(text: str) -> str:
    """python-markdown needs a blank line before a list that follows a paragraph (GitHub doesn't)."""
    out = []
    for line in text.splitlines():
        if (LIST_ITEM.match(line) and out and out[-1].strip() and not LIST_ITEM.match(out[-1])
                and not out[-1].startswith(("  ", "|"))):
            out.append("")
        out.append(line)
    return "\n".join(out)


def md_to_html(text: str, link_map: dict | None = None) -> str:
    body = markdown.markdown(ensure_list_spacing(text), extensions=["tables", "fenced_code", "sane_lists"])
    # GitHub task lists: "- [ ] item" -> a drawn checkbox.
    body = re.sub(r"<li>\s*\[ \]\s*", '<li class="task"><span class="check"></span>', body)
    for old, new in (link_map or {}).items():
        body = body.replace(f'href="{old}"', f'href="{new}"')
    return body


def brand_html() -> str:
    return ("<div class='brand'><span class='bars'><i></i><i></i><i></i></span>"
            "<span>WYE Analytics<small>Women &amp; Youth Enterprise Programme</small></span></div>")


def themed_page(*, title: str, eyebrow: str, lede: str, meta: str, body_html: str,
                footer: str, extra_css: str = "") -> str:
    """A full themed document: gradient header band on page 1, then the body."""
    footer_css = f'@page{{@bottom-left{{content:"{footer}"}}}}'
    return (
        "<!DOCTYPE html><html lang='en'><head><meta charset='utf-8'>"
        f"<title>{html.escape(title)}</title>{FONTS}"
        f"<style>{THEME_CSS}{footer_css}{extra_css}</style></head><body>"
        f"<header class='band'>{brand_html()}<p class='eyebrow'>{eyebrow}</p>"
        f"<h1>{title}</h1><p class='lede'>{lede}</p><p class='meta'>{meta}</p></header>"
        f"<main class='prose'>{body_html}</main></body></html>"
    )
