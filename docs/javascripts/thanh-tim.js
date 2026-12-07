// Ô tìm kiếm luôn hiện dưới thanh đầu trang (mọi trang trừ trang chủ). Chỉ tìm theo tên bài.
(function () {
  const norm = s => (s || "").replace(/đ/g, "d").replace(/Đ/g, "D")
    .normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const ABBR = { sxh: "sot xuat huyet", sxhd: "sot xuat huyet", tcm: "tay chan mieng", nkh: "nhiem khuan huyet",
    vmn: "viem mang nao", dka: "nhiem toan ceton", hhs: "tang ap luc tham thau", hpq: "hen phe quan",
    vmdu: "viem mui di ung", vkm: "viem ket mac", vdcd: "viem da co dia", hae: "phu mach di truyen",
    dtd: "dai thao duong", tha: "tang huyet ap", copd: "phoi tac nghen", bptnmt: "phoi tac nghen",
    vgb: "viem gan b", vgc: "viem gan c", vpmpcd: "viem phoi", sjs: "stevens", ten: "lyell" };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const base = () => (window.__md_scope ? window.__md_scope.href : (document.querySelector("a.md-logo") || {}).href || "/");
  let data = null, bar, box, list, xb;
  function load() {
    if (data) return Promise.resolve(data);
    return fetch(new URL("assets/benh.json", base())).then(r => r.json()).then(d => {
      data = d.filter(x => !x.cu).map(x => ({ ...x, _h: " " + norm([x.ten, x.kw.join(" ")].join(" ")).replace(/[^a-z0-9]+/g, " ") }));
      return data;
    });
  }
  function render() {
    const toks = norm(box.value).split(/\s+/).filter(Boolean);
    if (!toks.length) { list.hidden = true; list.innerHTML = ""; return; }
    load().then(d => {
      const res = d.filter(x => toks.every(t => x._h.includes(" " + t) || (ABBR[t] && x._h.includes(" " + ABBR[t]))));
      const whole = x => toks.every(t => (x._h + " ").includes(" " + t + " ")) ? 1 : 0, inName = x => toks.every(t => (" " + norm(x.ten)).includes(" " + t)) ? 1 : 0;
      res.sort((a, b) => (inName(b) - inName(a)) || (whole(b) - whole(a)) || (!!b.noi_dung - !!a.noi_dung) || a.ten.length - b.ten.length || a.ten.localeCompare(b.ten, "vi"));
      const seen = new Set(); for (let i = res.length - 1; i >= 0; i--) { const k = norm(res[i].ten); if (seen.has(k)) res.splice(i, 1); else seen.add(k); }
      const b = base();
      const hl = t => { let h = esc(t); const n = norm(t); let best = null;
        toks.forEach(k => { const i = (" " + n).indexOf(" " + k); if (i >= 0 && (!best || k.length > best[1])) best = [i, k.length]; });
        if (!best) return h; const raw = t; return esc(raw.slice(0, best[0])) + "<mark>" + esc(raw.slice(best[0], best[0] + best[1])) + "</mark>" + esc(raw.slice(best[0] + best[1])); };
      const CKC = { "Truyền nhiễm": "tn", "Nội tiết": "nt", "Dị ứng – Miễn dịch": "du" };
      list.innerHTML = (res.length ? `<div class="pd-ts-head">${res.length} bệnh</div>` : "") + res.slice(0, 30).map(x =>
        `<a class="pd-ts-item" href="${b}${x.url}"><span class="pd-ts-dot pd-ts-${CKC[x.ck] || "kh"}"></span><span class="pd-ts-txt"><span class="pd-ts-name">${hl(x.ten)}</span><span class="pd-ts-ck">${esc(x.ck || "")}</span></span><span class="pd-ts-go" aria-hidden="true">›</span></a>`).join("")
        + (res.length ? "" : `<div class="pd-ts-none">Không tìm thấy bệnh này.</div>`)
        + `<a class="pd-ts-more" href="${b}?q=${encodeURIComponent(box.value.trim())}#tim">Tìm cả trong nội dung bài →</a>`;
      list.hidden = false;
    });
  }
  function build() {
    if (bar) return;
    bar = document.querySelector(".pd-ts");
    if (!bar) return;
    box = bar.querySelector("input"); list = bar.querySelector(".pd-ts-list"); xb = bar.querySelector(".pd-ts-x");
    box.addEventListener("focus", () => { load(); bar.classList.add("pd-ts-on"); render(); });
    box.addEventListener("input", () => { xb.hidden = !box.value; render(); });
    xb.addEventListener("click", e => { e.preventDefault(); box.value = ""; xb.hidden = true; render(); box.focus(); });
    bar.querySelector(".pd-ts-cancel").addEventListener("click", () => { box.value = ""; xb.hidden = true; close(); });
    box.addEventListener("keydown", e => {
      if (e.key === "Enter") { const a = list.querySelector("a"); if (a) { e.preventDefault(); a.click(); } }
      if (e.key === "Escape") close();
    });
    document.addEventListener("click", e => { if (!bar.contains(e.target)) close(); });
  }
  function close() { if (!list) return; list.hidden = true; bar.classList.remove("pd-ts-on"); box.blur(); }
  function update() {
    build();
    if (!bar) return;
    const home = !!document.getElementById("pd-q");
    document.body.classList.toggle("pd-ts-home", home);
    box.value = ""; if (xb) xb.hidden = true; list.hidden = true; list.innerHTML = ""; bar.classList.remove("pd-ts-on");
  }
  if (window.document$) document$.subscribe(update); else document.addEventListener("DOMContentLoaded", update);
})();
