"""Xuất mỗi bài phác đồ thành 1 file PDF đơn lẻ (chữ ký JSP góc trên trái, nguồn cuối bài,
không có liên kết quay lại web) và thêm nút "Mã QR" trỏ tới PDF đó.

- PDF nằm ở site/pdf/<ten-bai>.pdf, sinh khi build (cần WeasyPrint).
- Liên kết nội bộ của web trong PDF được bỏ (chỉ giữ chữ); giữ liên kết tới văn bản gốc BYT và mục lục trong bài.
- Đặt PD_PDF=0 để bỏ qua bước sinh PDF khi build thử cho nhanh.
"""
import html as _html
import io
import os
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CHU_KY = (ROOT / "docs" / "assets" / "xuat" / "jsp-chu-ky.svg").read_text(encoding="utf-8")
NAVY, BLUE, MID, LINE = "#042C53", "#185FA5", "#378ADD", "#85B7EB"


def _hinh_mo():
    """Watermark chữ JSP rất mờ giữa trang PDF (vẽ bằng nét, không cần phông)."""
    import urllib.parse
    d = ("M37,30 V58 A10,10 0 0 1 17,58 M68,36 C64,29 50,29 50,40 C50,50 68,48 68,59 C68,71 51,71 48,64 "
         "M79,70 V30 H89 A10,10 0 0 1 89,50 H79")
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="10 22 92 56"><g transform="rotate(-24 56 50)">'
           f'<path d="{d}" fill="none" stroke="{NAVY}" stroke-opacity="0.06" stroke-width="6" '
           f'stroke-linecap="round" stroke-linejoin="round"/></g></svg>')
    return "data:image/svg+xml," + urllib.parse.quote(svg)


HINH_MO = _hinh_mo()


def la_bai(page):
    """Bài phác đồ = trang có mục 'Nguồn' ở cuối, không phải trang văn bản/chuyên khoa sinh tự động."""
    src = page.file.src_uri
    if page.is_homepage or src.startswith(("van-ban/", "chuyen-khoa/")) or src.count("/") != 1:
        return False
    return "\n## Nguồn" in (page.markdown or "")


def ten_pdf(page):
    return page.file.src_uri.split("/")[-1][:-3] + ".pdf"


def so_qd(md):
    m = re.search(r"QĐ\s*(\d+/QĐ-BYT)[^\n]*?(\d{1,2}/\d{1,2}/\d{4})", md)
    return f"QĐ {m.group(1)} ngày {m.group(2)}" if m else ""


def qr_svg(text, size):
    import qrcode
    q = qrcode.QRCode(border=0, error_correction=qrcode.constants.ERROR_CORRECT_M)
    q.add_data(text)
    q.make()
    m = q.get_matrix()
    n = len(m)
    d = "".join(f"M{j},{i}h1v1h-1z" for i, r in enumerate(m) for j, v in enumerate(r) if v)
    return f'<svg viewBox="0 0 {n} {n}" width="{size}" height="{size}" shape-rendering="crispEdges"><path d="{d}" fill="{NAVY}"/></svg>'


def the_qr(url, ten, qd):
    """Thẻ QR (SVG thuần, dùng để xem và tải ảnh): chữ ký góc trên trái."""
    ky = CHU_KY.replace("<svg ", '<svg x="16" y="14" width="48" height="48" ', 1)
    qr = qr_svg(url, 220).replace("<svg ", '<svg x="50" y="78" ', 1)
    e = _html.escape
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 380" width="320" height="380" class="pd-qr-the">'
            f'<rect x="1" y="1" width="318" height="378" rx="14" fill="#fff" stroke="{LINE}" stroke-width="2"/>{ky}{qr}'
            f'<text x="160" y="330" text-anchor="middle" font-family="Inter,Roboto,Arial,sans-serif" font-size="16" font-weight="700" fill="{NAVY}">{e(ten)}</text>'
            f'<text x="160" y="352" text-anchor="middle" font-family="Inter,Roboto,Arial,sans-serif" font-size="12" fill="{BLUE}">{e(qd)}</text></svg>')


def ngay_cap_nhat(page):
    """Ngày sửa gần nhất của file bài (git); không có git thì lấy ngày đối chiếu ghi trong bài."""
    import subprocess
    try:
        d = subprocess.run(["git", "log", "-1", "--format=%cd", "--date=format:%d/%m/%Y", "--", page.file.abs_src_path],
                           cwd=ROOT, capture_output=True, text=True, timeout=10).stdout.strip()
        if d:
            return d
    except Exception:
        pass
    m = re.search(r"[Đđ]ối chiếu (?:ngày )?(\d{1,2}/\d{1,2}/\d{4})", page.markdown or "")
    return m.group(1) if m else ""


def on_page_content(html, page, config, files, **kw):
    if not la_bai(page):
        return html
    ngay = ngay_cap_nhat(page)
    html += f'<p class="pd-bien-soan">Biên soạn: JSP{" · Cập nhật " + ngay if ngay else ""}</p>'
    url = config["site_url"].rstrip("/") + "/pdf/" + ten_pdf(page)
    page.meta["_pdf"] = True
    the = the_qr(url, page.title, so_qd(page.markdown))
    nut = (f'<div class="pd-xuat"><button type="button" class="pd-qr-mo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z"/></svg> Mã QR / PDF</button>'
           f'<dialog class="pd-qr-hop"><div class="pd-qr-noi">{the}'
           f'<div class="pd-qr-nut"><button type="button" class="pd-qr-b chinh pd-qr-tai">Tải ảnh QR</button>'
           f'<a class="pd-qr-b" href="{url}" target="_blank" rel="noopener" download>Tải PDF</a>'
           f'<button type="button" class="pd-qr-b pd-qr-dong">Đóng</button></div>'
           f'<p class="pd-qr-ghi">Quét mã để mở bản PDF của riêng bài này.</p></div></dialog></div>')
    if "</h1>" not in html:
        return nut + html
    # Nút nằm cùng dòng với tên bài, bên phải
    return html.replace("<h1", '<div class="pd-h1row"><h1', 1).replace("</h1>", "</h1>" + nut + "</div>", 1)


CSS = f"""
@page {{ size: A4; margin: 16mm 16mm 20mm 16mm;
  background: url("{HINH_MO}") no-repeat center / 150mm auto;
  @bottom-left {{ content: element(kyten); vertical-align: middle; }}
  @bottom-center {{ content: string(tieude); font-size: 8pt; color: {BLUE}; vertical-align: middle; }}
  @bottom-right {{ content: "Trang " counter(page) "/" counter(pages); font-size: 8pt; color: {BLUE}; vertical-align: middle; }} }}
#kyten {{ position: running(kyten); display: flex; align-items: center; gap: 2mm; white-space: nowrap; }}
#kyten svg {{ width: 7mm; height: 7mm; }}
#kyten span {{ font-size: 8pt; font-weight: 700; color: {NAVY}; letter-spacing: .2pt; }}
html {{ font-family: Inter, Roboto, "DejaVu Sans", sans-serif; font-size: 9.5pt; line-height: 1.45; color: #1a1a1a; }}
h1 {{ string-set: tieude content(text); color: {NAVY}; font-size: 17pt; margin: 0 0 4mm; }}
h2 {{ color: {NAVY}; font-size: 12.5pt; border-bottom: 1.5px solid {LINE}; padding-bottom: 1mm; margin: 6mm 0 2.5mm; break-after: avoid; }}
h3 {{ color: {BLUE}; font-size: 10.5pt; margin: 4mm 0 2mm; break-after: avoid; }}
h2.pd-dt {{ color: {BLUE}; }}
a {{ color: {BLUE}; text-decoration: none; }}
small {{ font-size: 7.5pt; color: #555; }}
table {{ border-collapse: collapse; width: 100%; margin: 2mm 0 3mm; font-size: 8.5pt; }}
th {{ background: #E6F1FB; color: {NAVY}; text-align: left; }}
th, td {{ border: 0.6pt solid {LINE}; padding: 1.2mm 1.8mm; vertical-align: top; }}
tr {{ break-inside: avoid; }}
img {{ max-width: 100%; height: auto; }}
p:has(> img), a:has(> img) {{ break-inside: avoid; }}
.admonition, details {{ border-left: 3px solid {MID}; background: #F4F8FD; padding: 1.5mm 3mm; margin: 3mm 0; break-inside: avoid; }}
.admonition.tomtat {{ border-color: {NAVY}; }}
.admonition.warning, .admonition.danger {{ border-color: #d08a00; background: #FFF8EA; }}
.admonition-title, summary {{ font-weight: 700; color: {NAVY}; margin: 0 0 1mm; }}
details > * {{ display: block; }}
.pd-toc {{ border: 0.6pt solid {LINE}; background: #F4F8FD; padding: 2mm 4mm; margin: 0 0 4mm; font-size: 8.5pt; }}
.pd-toc-h {{ font-weight: 700; color: {NAVY}; }}
.pd-toc ul {{ margin: 0; padding-left: 4mm; }}
.pd-toc a::after {{ content: leader(".") target-counter(attr(href), page); color: #666; }}
.pd-ck, .pd-badge {{ display: inline-block; font-size: 7.5pt; padding: 0.3mm 2mm; border-radius: 2mm; background: #E6F1FB; color: {NAVY}; margin: 0 1mm 1mm 0; }}
.pd-num {{ color: {MID}; }}
.md-button {{ display: none; }}
.pd-goc {{ font-size: 8pt; color: #555; word-break: break-all; }}
.pd-cuoi {{ margin-top: 6mm; padding-top: 2mm; border-top: 0.6pt solid {LINE}; font-size: 7.5pt; color: #666; }}
"""


def lam_sach(article, site_url):
    a = article
    a = re.sub(r'<a class="headerlink"[^>]*>.*?</a>', "", a, flags=re.S)
    a = re.sub(r'<div class="pd-report">.*?</div>', "", a, flags=re.S)
    a = re.sub(r'<div class="pd-xuat">.*?</dialog></div>', "", a, flags=re.S)
    a = re.sub(r"<details(?![^>]*\bopen\b)", "<details open", a)
    a = a.replace(' loading="lazy"', "")
    a = re.sub(r"\s*Chạm vào hình để phóng to\.?", "", a)

    def link(m):
        tag, href, inner = m.group(0), m.group(1), m.group(2)
        if href.startswith("#"):
            return tag
        if href.startswith(("http://", "https://")) and not href.startswith(site_url):
            # Nút "Mở văn bản gốc": in ra địa chỉ để người đọc PDF tự tra
            if "md-button" in tag:
                return f'<p class="pd-goc">Văn bản gốc: {_html.escape(href)}</p>'
            return tag
        return inner  # liên kết về web: chỉ giữ chữ / ảnh
    return re.sub(r'<a\b[^>]*?href="([^"]*)"[^>]*>(.*?)</a>', link, a, flags=re.S)


def on_post_build(config, **kw):
    if os.environ.get("PD_PDF", "1") == "0":
        return
    from weasyprint import HTML, CSS as WCSS
    import datetime as _dt
    site = Path(config["site_dir"])
    out = site / "pdf"
    out.mkdir(exist_ok=True)
    css = WCSS(string=CSS)
    ngay = (_dt.datetime.utcnow() + _dt.timedelta(hours=7)).strftime("%d/%m/%Y")
    chi = os.environ.get("PD_PDF_CHI")  # build thử 1 bài: PD_PDF_CHI=sot-xuat-huyet-dengue
    for f in sorted(site.rglob("index.html")):
        rel = f.parent.relative_to(site)
        if len(rel.parts) != 2 or rel.parts[0] in ("van-ban", "chuyen-khoa", "pdf"):
            continue
        if chi and rel.parts[1] != chi:
            continue
        h = f.read_text(encoding="utf-8")
        if 'class="pd-xuat"' not in h:
            continue
        i, j = h.find("<article"), h.find("</article>")
        m_t = re.search(r"<h1[^>]*>(.*?)</h1>", h, re.S)
        ten = re.sub(r"<[^>]+>", "", m_t.group(1)).replace("&para;", "").replace("¶", "").strip() if m_t else rel.parts[1]
        body = lam_sach(h[h.find(">", i) + 1:j], config["site_url"])
        doc = (f'<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>{_html.escape(ten)}</title>'
               f'<meta name="author" content="JSP"><meta name="description" content="Biên soạn và trình bày: JSP. Nội dung trích nguyên văn từ văn bản Bộ Y tế."></head><body>'
               f'<div id="kyten">{CHU_KY}<span>Made by JSP</span></div>{body}'
               f'<div class="pd-cuoi">Nội dung trích từ văn bản của Bộ Y tế, ghi nguồn ở mục "Nguồn" phía trên. '
               f'Bản xuất ngày {ngay}. Chỉ dùng để tham khảo, đối chiếu văn bản gốc trước khi áp dụng.</div></body></html>')
        HTML(string=doc, base_url=str(f.parent) + "/").write_pdf(out / f"{rel.parts[1]}.pdf", stylesheets=[css])
