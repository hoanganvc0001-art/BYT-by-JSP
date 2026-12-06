(function () {
  const norm = s => (s || "").replace(/đ/g, "d").replace(/Đ/g, "D")
    .normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const card = x => `
    <a class="pd-card${x.cu ? " pd-old" : ""}${x.noi_dung ? " pd-has" : ""}" href="${x.url}">
      <div class="pd-name">${x.ten}</div>
      <div class="pd-meta">${x.ck} · ${x.so}${x.ngay ? " · " + x.ngay : ""}</div>
      ${x.cu ? `<div class="pd-note">Đã bị thay thế, dùng bản mới: <b>${x.ban_moi}</b></div>`
             : (!x.xm && !x.moi ? '<div class="pd-note">Chưa đối chiếu văn bản gốc</div>' : "")}
    </a>`;
  function init() {
    const box = document.getElementById("pd-q");
    if (!box || box.dataset.ready) return;
    box.dataset.ready = "1";
    const out = document.getElementById("pd-results"), count = document.getElementById("pd-count");
    const hint = count.textContent;
    let data = [];
    fetch("assets/benh.json").then(r => r.json()).then(d => {
      data = d.map(x => ({ ...x, _h: norm([x.ten, x.kw.join(" "), x.so, x.van_ban, x.ck].join(" ")) }));
      const q = new URLSearchParams(location.search).get("q");
      if (q) box.value = q;
      render();
    });
    function render() {
      const toks = norm(box.value).split(/\s+/).filter(Boolean);
      if (!toks.length) { out.innerHTML = ""; count.textContent = hint; return; }
      const res = data.filter(x => toks.every(t => x._h.includes(t)));
      res.sort((a, b) => (a.cu - b.cu) || (b.noi_dung - a.noi_dung) || (b.moi - a.moi) || (b.xm - a.xm) || a.ten.localeCompare(b.ten, "vi"));
      count.textContent = res.length ? `${res.length} kết quả` : "";
      out.innerHTML = res.slice(0, 100).map(card).join("")
        || "<p class='pd-none'>Không tìm thấy. Thử gõ không dấu hoặc viết tắt (VD: copd, sxh, tha).</p>";
    }
    box.addEventListener("input", render);
    document.addEventListener("keydown", e => {
      if (e.key === "/" && document.activeElement !== box) { e.preventDefault(); box.focus(); }
    });
  }
  if (window.document$) document$.subscribe(init); else document.addEventListener("DOMContentLoaded", init);
})();
