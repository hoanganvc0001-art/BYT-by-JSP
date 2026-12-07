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
  let data = null, bar, box, list;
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
      list.innerHTML = res.slice(0, 30).map(x =>
        `<a class="pd-ts-item" href="${b}${x.url}"><span class="pd-ts-name">${esc(x.ten)}</span></a>`).join("")
        + (res.length ? "" : `<div class="pd-ts-none">Không tìm thấy bệnh này.</div>`)
        + `<a class="pd-ts-more" href="${b}?q=${encodeURIComponent(box.value.trim())}#tim">Tìm cả trong nội dung bài →</a>`;
      list.hidden = false;
    });
  }
  function build() {
    const header = document.querySelector(".md-header");
    if (!header || document.querySelector(".pd-ts")) return;
    bar = document.createElement("div");
    bar.className = "pd-ts";
    bar.innerHTML = `<label class="pd-ts-box"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 3A6.5 6.5 0 0 1 16 9.5c0 1.61-.59 3.09-1.56 4.23l.27.27h.79l5 5-1.5 1.5-5-5v-.79l-.27-.27A6.52 6.52 0 0 1 9.5 16 6.5 6.5 0 0 1 3 9.5 6.5 6.5 0 0 1 9.5 3m0 2C7 5 5 7 5 9.5S7 14 9.5 14 14 12 14 9.5 12 5 9.5 5"/></svg>`
      + `<input type="search" placeholder="Tìm tên bệnh, viết tắt…" autocomplete="off" enterkeyhint="search" aria-label="Tìm bệnh"></label>`
      + `<div class="pd-ts-list" hidden></div>`;
    header.appendChild(bar);
    box = bar.querySelector("input"); list = bar.querySelector(".pd-ts-list");
    box.addEventListener("focus", () => { load(); bar.classList.add("pd-ts-on"); render(); });
    box.addEventListener("input", render);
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
    box.value = ""; list.hidden = true; list.innerHTML = ""; bar.classList.remove("pd-ts-on");
  }
  if (window.document$) document$.subscribe(update); else document.addEventListener("DOMContentLoaded", update);
})();
