(function () {
  const norm = s => (s || "").replace(/đ/g, "d").replace(/Đ/g, "D")
    .normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const card = x => `<a class="pd-card pd-has" href="${x.url}"><div class="pd-name">${x.ten}</div></a>`;
  // Từ viết tắt thường gặp -> cách viết đầy đủ (đã bỏ dấu) để tìm trong nội dung bài.
  const ABBR = {
    dka: ["nhiem toan ceton"], hhs: ["tang ap luc tham thau"], sjs: ["stevens-johnson", "stevens johnson"],
    ten: ["lyell", "hoai tu thuong bi nhiem doc"], dress: ["dress"], agep: ["mun mu cap toan than", "agep"],
    nkh: ["nhiem khuan huyet"], vmn: ["viem mang nao"], sxh: ["sot xuat huyet"], sxhd: ["sot xuat huyet"],
    tcm: ["tay chan mieng"], hpq: ["hen phe quan"], vmdu: ["viem mui di ung"], vkm: ["viem ket mac"],
    vdcd: ["viem da co dia"], hae: ["phu mach di truyen"], dtd: ["dai thao duong"],
    tha: ["tang huyet ap"], copd: ["phoi tac nghen"], bptnmt: ["phoi tac nghen"], vgb: ["viem gan b"],
    vgc: ["viem gan c"], cap: ["viem phoi"], vpmpcd: ["viem phoi"], ha: ["huyet ap"], ttm: ["truyen tinh mach", "tinh mach"],
    tm: ["tinh mach"], tb: ["tiem bap"], icu: ["hoi suc"], spo2: ["spo2"], pcr: ["pcr"], crp: ["crp"]
  };
  const esc = t => t.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function variants(t) { return [t].concat(ABBR[t] || []); }
  // Khớp theo âm tiết: "ban" không khớp "bàng"; từ dài (≥ 5 ký tự) được khớp phần đầu.
  const reCache = {};
  function re(v) {
    if (!reCache[v]) {
      const e = v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      reCache[v] = new RegExp("(^|[^a-z0-9])" + e + (v.length >= 5 ? "" : "(?![a-z0-9])"), "g");
    }
    return reCache[v];
  }
  function has(s, t) { return variants(t).some(v => { const r = re(v); r.lastIndex = 0; return r.test(s); }); }
  function findAll(s, v, from, to) {
    const r = re(v), out = []; r.lastIndex = from; let m;
    while ((m = r.exec(s)) && m.index < to) { const a = m.index + m[1].length; out.push([a, a + v.length]); }
    return out;
  }
  function init() {
    const box = document.getElementById("pd-q");
    if (!box || box.dataset.ready) return;
    box.dataset.ready = "1";
    const out = document.getElementById("pd-results"), count = document.getElementById("pd-count");
    const hint = count.textContent;
    let data = [], secs = null, loading = false, articles = {};
    fetch("assets/benh.json").then(r => r.json()).then(d => {
      data = d.filter(x => !x.cu).map(x => ({ ...x, _h: " " + norm([x.ten, x.kw.join(" ")].join(" ")).replace(/[^a-z0-9]+/g, " ") }));
      d.filter(x => x.noi_dung).forEach(x => { articles[x.url] = x; });
      const q = new URLSearchParams(location.search).get("q");
      if (q) box.value = q;
      render();
    });
    function loadSecs() {
      if (secs || loading) return;
      loading = true;
      fetch("search/search_index.json").then(r => r.json()).then(ix => {
        secs = [];
        const pageTitle = {};
        ix.docs.forEach(doc => { if (!doc.location.includes("#")) pageTitle[doc.location] = doc.title; });
        ix.docs.forEach(doc => {
          const [path, anchor] = doc.location.split("#");
          const a = articles[path] || (path.startsWith("so-sanh/") && path !== "so-sanh/"
            ? (articles[path] = { url: path, ten: pageTitle[path] || path, ck: "Bảng so sánh", so: "nhiều văn bản", _h: norm((pageTitle[path] || "") + " so sanh") })
            : null);
          if (!a || !anchor || anchor === "nguon-va-van-ban-goc") return;
          const div = document.createElement("div"); div.innerHTML = doc.text;
          const txt = div.textContent.replace(/\s+/g, " ").trim();
          const ttl = doc.title.replace(/\s*\(tr\.[^)]*\)\s*$/, "");
          secs.push({ a, url: doc.location, ttl, txt, _t: norm(ttl), _x: norm(txt) });
        });
        render();
      }).catch(() => { loading = false; });
    }
    function snippet(sec, toks) {
      let marks = [];
      toks.forEach(t => variants(t).forEach(v => { marks = marks.concat(findAll(sec._x, v, 0, sec._x.length)); }));
      if (!marks.length) return esc(sec.txt.slice(0, 140)) + (sec.txt.length > 140 ? "…" : "");
      marks.sort((p, q) => p[0] - q[0]);
      const pos = marks[0][0];
      const st = Math.max(0, pos - 50), en = Math.min(sec.txt.length, pos + 140);
      let out = "", i = st;
      for (const [a, b] of marks) {
        if (a < i || a >= en) continue;
        out += esc(sec.txt.slice(i, a)) + "<mark>" + esc(sec.txt.slice(a, Math.min(b, en))) + "</mark>"; i = Math.min(b, en);
      }
      out += esc(sec.txt.slice(i, en));
      return (st > 0 ? "…" : "") + out + (en < sec.txt.length ? "…" : "");
    }
    function fullText(toks, shown) {
      if (!secs) { loadSecs(); return "<p class='pd-none'>Đang tìm trong nội dung bài…</p>"; }
      const scored = [];
      for (const sec of secs) {
        const body = sec._t + " " + sec._x;
        // Mỗi từ phải có trong mục này; từ đã có trong tên bài/tên gọi khác thì không bắt buộc.
        const need = toks.filter(t => !has(sec.a._h, t));
        if (!need.length) { if (!toks.some(t => has(body, t))) continue; }
        else if (!need.every(t => has(body, t))) continue;
        let sc = 0;
        toks.forEach(t => variants(t).forEach(v => { if (has(sec._t, v)) sc += 5; sc += Math.min(5, findAll(sec._x, v, 0, sec._x.length).length); }));
        if (toks.length > 1) { const ph = toks.join(" "); if (has(sec._t, ph)) sc += 30; else if (has(sec._x, ph)) sc += 20; }
        scored.push([sc, sec]);
      }
      scored.sort((p, q) => q[0] - p[0]);
      const groups = new Map();
      for (const [, sec] of scored) {
        if (shown && shown.has(sec.a.url)) continue;
        if (!groups.has(sec.a.url) && groups.size >= 15) continue;
        const g = groups.get(sec.a.url) || []; if (g.length < 3) g.push(sec); groups.set(sec.a.url, g);
      }
      if (!groups.size) return "";
      let html = `<div class="pd-ft-head">Bệnh có nhắc đến "${esc(box.value.trim())}"</div>`;
      for (const [, g] of groups) {
        const a = g[0].a;
        html += `<a class="pd-card pd-has pd-ft-card" href="${g[0].url}"><div class="pd-name">${a.ten}</div></a>`;
      }
      return html;
    }
    function render() {
      const toks = norm(box.value).split(/\s+/).filter(Boolean);
      if (!toks.length) { out.innerHTML = ""; count.textContent = hint; return; }
      const res = data.filter(x => toks.every(t => variants(t).some(v => x._h.includes(" " + v))));
      const whole = x => toks.every(t => (x._h + " ").includes(" " + t + " ")) ? 1 : 0, inName = x => toks.every(t => (" " + norm(x.ten)).includes(" " + t)) ? 1 : 0;
      res.sort((a, b) => (inName(b) - inName(a)) || (whole(b) - whole(a)) || (!!b.noi_dung - !!a.noi_dung) || a.ten.length - b.ten.length || a.ten.localeCompare(b.ten, "vi"));
      const seen = new Set(); for (let i = res.length - 1; i >= 0; i--) { const k = norm(res[i].ten); if (seen.has(k)) res.splice(i, 1); else seen.add(k); }
      count.textContent = "";
      const shown = new Set(res.map(x => x.url));
      const ft = toks.join("").length >= 3 ? fullText(toks, shown) : "";
      out.innerHTML = (res.slice(0, 100).map(card).join("") + ft)
        || "<p class='pd-none'>Không tìm thấy. Thử gõ không dấu, viết tắt hoặc triệu chứng (VD: sxh, dka, sốt phát ban).</p>";
    }
    box.addEventListener("input", render);
    document.querySelectorAll(".pd-chips [data-q]").forEach(b => b.addEventListener("click", () => {
      box.value = b.dataset.q; render(); box.focus();
    }));
    document.addEventListener("keydown", e => {
      if (e.key === "/" && document.activeElement !== box) { e.preventDefault(); box.focus(); }
    });
  }
  // Nút kính lúp trên thanh đầu trang: mở ô tìm tên bài ở trang chủ (không dùng ô tìm toàn văn).
  document.addEventListener("click", e => {
    const btn = e.target.closest('label[for="__search"]');
    if (!btn) return;
    e.preventDefault(); e.stopPropagation();
    const q = document.getElementById("pd-q");
    if (q) { q.focus(); q.scrollIntoView({ block: "center" }); return; }
    const home = document.querySelector("a.md-logo");
    location.href = (home ? home.href : "/") + "#tim";
  }, true);
  document.addEventListener("DOMContentLoaded", () => {
    if (location.hash === "#tim") { const q = document.getElementById("pd-q"); if (q) q.focus(); }
  });
  if (window.document$) document$.subscribe(init); else document.addEventListener("DOMContentLoaded", init);
})();
