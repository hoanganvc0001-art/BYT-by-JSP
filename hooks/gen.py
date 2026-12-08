"""Sinh trang văn bản, trang chuyên khoa và chỉ mục tra cứu từ data/van-ban.yml trước mỗi lần build."""
import json, re, unicodedata
from pathlib import Path
import yaml

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"


def slug(s):
    s = unicodedata.normalize("NFD", s.replace("đ", "d").replace("Đ", "D"))
    s = "".join(c for c in s if unicodedata.category(c) != "Mn").lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def year(ngay):
    return str(ngay)[-4:]


def doc_slug(v):
    return slug(f"{v['so'].split(' ')[0]}-{year(v['ngay'])}")


def parse_benh(line):
    ten, _, kw = line.partition("|")
    return ten.strip(), [k.strip() for k in kw.split(",") if k.strip()]


def badge(v):
    if v.get("moi"):
        return '<span class="pd-badge pd-full">Bản mới nhất (kiểm tra 12/2026)</span>'
    if v["xm"]:
        return '<span class="pd-badge pd-ok">Đã đối chiếu số QĐ, chưa xác minh bản mới nhất</span>'
    return '<span class="pd-badge pd-warn">Chưa đối chiếu, có thể đã có bản mới hơn</span>'


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    if not path.exists() or path.read_text(encoding="utf-8") != text:
        path.write_text(text, encoding="utf-8")


def on_pre_build(config, **kw):
    data = yaml.safe_load((ROOT / "data" / "van-ban.yml").read_text(encoding="utf-8"))
    index, by_ck = [], {}
    for v in data:
        s = doc_slug(v)
        v["_slug"] = s
        by_ck.setdefault(v["ck"], []).append(v)
        cmap = v.get("chi_tiet_map", {})
        lines = [f"# {v['ten']}", "", badge(v), ""]
        if v.get("nguon"):
            lines += [f"[Mở văn bản gốc]({v['nguon']}){{ .md-button .md-button--primary target=_blank }}", ""]
        lines += [
                 "| Thông tin | Chi tiết |", "|---|---|",
                 f"| **Số văn bản** | {v['so']} |",
                 f"| **Ngày ban hành** | {v['ngay']} |",
                 f"| **Chuyên khoa** | {v['ck']} |"]
        if v.get("thay"):
            lines.append(f"| **Thay thế** | {'; '.join(v['thay'])} |")
        if v.get("nguon"):
            lines.append(f"| **Nguồn đối chiếu** | <{v['nguon']}> |")
        lines.append("")
        if v.get("ghi_chu"):
            lines += ['!!! note "Ghi chú"', f"    {v['ghi_chu']}", ""]
        if v.get("chi_tiet"):
            lines += [f"**Nội dung đã nhập:** [xem trang chi tiết](../../{v['chi_tiet']})", ""]
        if v["benh"]:
            lines += ["## Các bệnh trong văn bản", ""]
            for b in v["benh"]:
                ten, _ = parse_benh(b)
                link = cmap.get(ten)
                lines.append(f"- [{ten}](../../{link})" if link else f"- {ten}")
            lines.append("")
        if v.get("muc_luc") is False:
            lines += ["!!! warning \"Mục lục chưa nhập\"",
                      "    Văn bản gồm nhiều bệnh; danh sách bệnh chưa được đối chiếu và nhập.", ""]
        lines += ["## Nội dung", "", "**Chưa nhập.** Xem văn bản gốc."
                  if not v.get("chi_tiet") else "Xem trang chi tiết ở trên.", ""]
        write(DOCS / "van-ban" / s / "index.md", "\n".join(lines))

        base = {"so": v["so"], "ngay": str(v["ngay"]), "ck": v["ck"], "xm": v["xm"], "moi": bool(v.get("moi")),
                "van_ban": v["ten"], "url": f"van-ban/{s}/"}
        if v["benh"]:
            for b in v["benh"]:
                ten, kw_ = parse_benh(b)
                link = cmap.get(ten) or v.get("chi_tiet")
                index.append({**base, "ten": ten, "kw": kw_,
                              "url": link.replace(".md", "/") if link else base["url"],
                              "noi_dung": bool(link) and "!!! tomtat" in (DOCS / link).read_text(encoding="utf-8")})
        else:
            index.append({**base, "ten": v["ten"], "kw": [], "noi_dung": False, "nhom": True})

    # Văn bản đã bị thay thế: vẫn tìm được, nhưng dẫn sang bản mới
    for v in data:
        for t in v.get("thay", []):
            so_cu = t.split(" ")[0]
            index.append({"so": so_cu, "ngay": t[t.find("(") + 1:t.find(")")] if "(" in t else "",
                          "ck": v["ck"], "xm": v["xm"], "van_ban": v["ten"],
                          "ten": f"{so_cu} đã bị thay thế", "kw": [],
                          "url": f"van-ban/{v['_slug']}/", "noi_dung": False,
                          "cu": True, "moi": False, "ban_moi": f"{v['so']} ({v['ngay']})"})

    def key(v):
        d = str(v["ngay"]).split("/")
        return (d[-1], d[1] if len(d) == 3 else "00", d[0] if len(d) == 3 else "00")

    moi = [{"so": v["so"], "ngay": str(v["ngay"]), "ten": v["ten"], "ck": v["ck"],
            "url": f"van-ban/{v['_slug']}/"} for v in sorted([x for x in data if x["xm"]], key=key, reverse=True)[:8]]
    write(DOCS / "assets" / "moi.json", json.dumps(moi, ensure_ascii=False, indent=0))
    # Gộp các kết quả cùng trỏ về một bài thành 1 dòng (data/nhom.yml)
    for g in yaml.safe_load((ROOT / "data" / "nhom.yml").read_text(encoding="utf-8")) or []:
        same = [x for x in index if not x.get("cu") and x.get("url") == g["url"]]
        if len(same) > 1:
            keep = next((x for x in same if x["ten"] == g["ten"]), same[0])
            keep["kw"] = list(dict.fromkeys(k for x in same for k in [x["ten"]] + x.get("kw", []) if k != g["ten"]))
            keep["ten"], keep["noi_dung"] = g["ten"], any(x.get("noi_dung") for x in same)
            index[:] = [x for x in index if x is keep or x not in same]
    write(DOCS / "assets" / "benh.json", json.dumps(index, ensure_ascii=False, indent=0))

    # Trang chuyên khoa
    ck_lines = ["# Chuyên khoa", "", "| Chuyên khoa | Số văn bản |", "|---|---|"]
    for ck in sorted(by_ck):
        ck_lines.append(f"| [{ck}]({slug(ck)}.md) | {len(by_ck[ck])} |")
        rows = [f"# {ck}", "", "| Văn bản | Số QĐ | Ngày | Trạng thái |", "|---|---|---|---|"]
        for v in sorted(by_ck[ck], key=lambda x: x["ten"]):
            rows.append(f"| [{v['ten']}](../van-ban/{v['_slug']}/index.md) | {v['so']} | {v['ngay']} | "
                        f"{'Mới nhất' if v.get('moi') else ('Đã đối chiếu' if v['xm'] else 'Chưa đối chiếu')} |")
        write(DOCS / "chuyen-khoa" / f"{slug(ck)}.md", "\n".join(rows) + "\n")
    write(DOCS / "chuyen-khoa" / "index.md", "\n".join(ck_lines) + "\n")

    # Danh mục văn bản
    rows = ["# Danh mục văn bản BYT", "",
            f"Tổng: **{len(data)} văn bản**, trong đó **{sum(v['xm'] for v in data)}** đã đối chiếu số QĐ, ngày và văn bản thay thế với nguồn.", "",
            "| Số văn bản | Ngày | Tên | Chuyên khoa | Thay thế | Đối chiếu |", "|---|---|---|---|---|---|"]
    for v in sorted(data, key=lambda x: (x["ck"], x["ten"])):
        rows.append(f"| {v['so']} | {v['ngay']} | [{v['ten']}](van-ban/{v['_slug']}/index.md) | {v['ck']} | "
                    f"{'; '.join(v.get('thay', [])) or '–'} | {'✓' if v['xm'] else '–'} |")
    write(DOCS / "nguon-tham-khao.md", "\n".join(rows) + "\n")


def on_post_build(config, **kw):
    """Sinh service worker có danh sách toàn bộ trang để dùng khi không có mạng."""
    site = Path(config["site_dir"])
    files = sorted(str(p.relative_to(site)).replace("\\", "/") for p in site.rglob("*")
                   if p.is_file() and p.suffix in {".html", ".css", ".js", ".json", ".png", ".svg", ".woff2", ".webmanifest"}
                   and p.name != "sw.js" and "lunr/" not in str(p.relative_to(site)))
    urls = ["./"] + [f[:-10] if f.endswith("index.html") else f for f in files]
    import hashlib
    h = hashlib.sha1()
    for f in files:
        h.update(f.encode()); h.update((site / f).read_bytes())
    version = h.hexdigest()[:10]
    sw = f"""const CACHE = "phac-do-byt-{version}";
const URLS = {json.dumps(urls, ensure_ascii=False)};
self.addEventListener("install", e => {{
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(URLS.map(u => c.add(u)))).then(() => self.skipWaiting()));
}});
self.addEventListener("activate", e => {{
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
}});
self.addEventListener("fetch", e => {{
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  const url = new URL(e.request.url);
  const save = r => {{ if (r.ok) {{ const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }} return r; }};
  // Trang, CSS, JS, dữ liệu tìm kiếm: lấy bản mới trên mạng trước (tối đa 4 giây), mất mạng mới dùng bản đã lưu.
  if (e.request.mode === "navigate" || /\\.(css|js|json|webmanifest)$/.test(url.pathname)) {{
    const net = fetch(e.request, {{ cache: "no-cache" }}).then(save);
    const timeout = new Promise(res => setTimeout(res, 4000));
    e.respondWith(Promise.race([net.catch(() => null), timeout.then(() => null)]).then(r => r ||
      caches.match(e.request, {{ ignoreSearch: true }}).then(hit => hit || net.catch(() =>
        e.request.mode === "navigate" ? caches.match("./") : Response.error()))));
    return;
  }}
  // Hình ảnh, phông chữ: dùng bản đã lưu ngay, cập nhật ở nền.
  const net = fetch(e.request).then(save);
  e.respondWith(caches.match(e.request, {{ ignoreSearch: true }}).then(hit => {{
    if (hit) {{ e.waitUntil(net.catch(() => {{}})); return hit; }}
    return net.catch(() => Response.error());
  }}));
}});
"""
    (site / "sw.js").write_text(sw, encoding="utf-8")
    import datetime as _dt
    ngay = (_dt.datetime.utcnow() + _dt.timedelta(hours=7)).strftime("%d/%m/%Y")
    (site / "assets" / "offline.json").write_text(json.dumps({"v": version, "ngay": ngay, "urls": urls}, ensure_ascii=False), encoding="utf-8")


def on_page_content(html, page, config, files, **kw):
    """Mục lục (h2 + h3, đánh số 1.1, 1.2...) ngay sau tiêu đề h1; đánh số h3 trong bài."""
    import re as _re
    # <small> dài (chú thích sơ đồ...) phải ngắt dòng, nếu không trang tràn ngang trên điện thoại
    html = _re.sub(r"<small>((?:(?!</small>).){40,}?)</small>",
                   r'<small class="pd-dai">\1</small>', html, flags=_re.S)
    if page.is_homepage or "toc" in (page.meta.get("hide") or []):
        return html
    items = [t for top in page.toc for t in (top.children if top.level == 1 else [top])]
    if len(items) < 3 or "</h1>" not in html:
        return html
    clean = lambda t: _re.sub(r"\s*\((?:[^()]*\s)?tr\. [^()]*\)", "",
                              _re.sub(r"<small>.*?</small>", "", t)).strip()
    li = []
    for t in items:
        m = _re.match(r"(\d+)\.\s", clean(t.title))
        sub = []
        for k, c in enumerate(t.children, 1):
            num = f"{m.group(1)}.{k}" if m else ""
            if num:
                html = html.replace(f'<h3 id="{c.id}">', f'<h3 id="{c.id}"><span class="pd-num">{num}</span> ', 1)
            sub.append(f'<li><a href="{c.url}">{(num + " ") if num else ""}{clean(c.title)}</a></li>')
        li.append(f'<li><a href="{t.url}">{clean(t.title)}</a>' + (f'<ul>{"".join(sub)}</ul>' if sub else "") + "</li>")
    nav = f'<nav class="pd-toc" aria-label="Mục lục"><div class="pd-toc-h">Mục lục</div><ul>{"".join(li)}</ul></nav>'
    # Đề mục điều trị: màu xanh ngọc (h2 có chữ điều trị/xử trí/truyền/thuốc)
    for t in items:
        if _re.search(r"điều trị|xử trí|truyền|thuốc|nhóm [abc]\b", clean(t.title), _re.I):
            html = html.replace(f'<h2 id="{t.id}">', f'<h2 id="{t.id}" class="pd-dt">', 1)
    # Nhãn chuyên khoa cạnh tiêu đề
    ck = CK_NHAN.get(page.file.src_uri.split("/")[0])
    if ck:
        nav = f'<div class="pd-ck pd-ck-{ck[0]}">{ck[1]}</div>' + nav
    return html.replace("</h1>", "</h1>" + nav, 1)


CK_NHAN = {
    "truyen-nhiem": ("tn", "Truyền nhiễm"),
    "noi-tiet": ("nt", "Nội tiết"),
    "di-ung-mien-dich": ("du", "Dị ứng – Miễn dịch"),
    "ho-hap": ("hh", "Hô hấp"),
    "tim-mach": ("hh", "Tim mạch"),
    "huyet-hoc": ("hh", "Huyết học"),
    "ky-sinh-trung": ("tn", "Ký sinh trùng"),
    "chong-doc": ("hh", "Hồi sức – Chống độc"),
    "da-lieu": ("hh", "Da liễu"),
    "co-xuong-khop": ("hh", "Cơ xương khớp"),
}
