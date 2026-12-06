(function () {
  const norm = s => (s || "").replace(/đ/g, "d").replace(/Đ/g, "D")
    .normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const card = x => `
    <a class="pd-card${x.cu ? " pd-old" : ""}" href="${x.url}">
      <div class="pd-name">${x.ten}</div>
      <div class="pd-meta">${x.ck} · ${x.so}${x.ngay ? " · " + x.ngay : ""}</div>
      ${x.cu ? `<div class="pd-doc">Dùng bản mới: <b>${x.ban_moi}</b>, ${x.van_ban}</div>`
             : (x.nhom ? "" : `<div class="pd-doc">${x.van_ban}</div>`)}
      <div>${x.noi_dung ? '<span class="pd-badge pd-sum">Có tóm tắt</span>' : ""}
      ${x.cu ? '<span class="pd-badge pd-bad">Đã bị thay thế</span>'
             : x.moi ? '<span class="pd-badge pd-full">Bản mới nhất</span>'
             : x.xm ? '<span class="pd-badge pd-ok">Đã đối chiếu số QĐ</span>' : '<span class="pd-badge pd-warn">Chưa đối chiếu</span>'}
      ${x.nhom ? '<span class="pd-badge">Văn bản nhiều bệnh</span>' : ""}</div>
    </a>`;
  function init() {
    const box = document.getElementById("pd-q");
    if (!box || box.dataset.ready) return;
    box.dataset.ready = "1";
    const out = document.getElementById("pd-results"), chips = document.getElementById("pd-chips");
    const onlyOk = document.getElementById("pd-ok"), count = document.getElementById("pd-count");
    const recent = document.getElementById("pd-recent");
    let data = [], ck = "";
    fetch("assets/moi.json").then(r => r.json()).then(d => {
      recent.innerHTML = d.map(x => `<li><a href="${x.url}"><b>${x.ten}</b></a><br><small>${x.so} · ${x.ngay}</small></li>`).join("");
    });
    fetch("assets/benh.json").then(r => r.json()).then(d => {
      data = d.map(x => ({ ...x, _h: norm([x.ten, x.kw.join(" "), x.so, x.van_ban, x.ck].join(" ")) }));
      const cks = [...new Set(d.map(x => x.ck))].sort((a, b) => a.localeCompare(b, "vi"));
      chips.innerHTML = ['<button class="pd-chip on" data-ck="">Tất cả</button>']
        .concat(cks.map(c => `<button class="pd-chip" data-ck="${c}">${c}</button>`)).join("");
      chips.onclick = e => {
        if (!e.target.dataset || e.target.dataset.ck === undefined) return;
        ck = e.target.dataset.ck;
        chips.querySelectorAll(".pd-chip").forEach(b => b.classList.toggle("on", b === e.target));
        render();
      };
      const q = new URLSearchParams(location.search).get("q");
      if (q) box.value = q;
      render();
    });
    function render() {
      const toks = norm(box.value).split(/\s+/).filter(Boolean);
      const searching = toks.length > 0;
      const res = data.filter(x => (!ck || x.ck === ck) && (!onlyOk.checked || (x.moi && !x.cu))
        && (searching || !x.cu) && toks.every(t => x._h.includes(t)));
      res.sort((a, b) => (a.cu - b.cu) || (b.noi_dung - a.noi_dung) || (b.moi - a.moi) || (b.xm - a.xm) || a.ten.localeCompare(b.ten, "vi"));
      count.textContent = `${res.length} kết quả`;
      document.getElementById("pd-home").hidden = searching;
      out.innerHTML = res.slice(0, 300).map(card).join("")
        || "<p>Không tìm thấy. Thử gõ không dấu hoặc viết tắt (VD: copd, sxh, tha).</p>";
    }
    box.addEventListener("input", render);
    onlyOk.addEventListener("change", render);
    document.addEventListener("keydown", e => {
      if (e.key === "/" && document.activeElement !== box) { e.preventDefault(); box.focus(); }
    });
  }
  if (window.document$) document$.subscribe(init); else document.addEventListener("DOMContentLoaded", init);
})();
