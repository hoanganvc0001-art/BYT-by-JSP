// Bài ghim, bài xem gần đây (lưu trong máy) và tải toàn bộ để dùng offline.
(function () {
  const KP = "pd-pin", KR = "pd-recent";
  const get = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch (e) { return []; } };
  const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const base = () => (window.__md_scope ? window.__md_scope.href : (document.querySelector("a.md-logo") || {}).href || "/");
  const rel = () => decodeURI(location.pathname).slice(decodeURI(new URL(base()).pathname).length);
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg>';

  function article() {
    const h1 = document.querySelector(".md-content .md-typeset h1");
    if (!h1 || !document.querySelector(".pd-ck, .pd-toc")) return;
    const url = rel(), ten = h1.textContent.replace(/¶/g, "").trim(), ck = (document.querySelector(".pd-ck") || {}).textContent || "";
    let r = get(KR).filter(x => x.url !== url); r.unshift({ url, ten, ck }); set(KR, r.slice(0, 8));
    if (document.querySelector(".pd-pin")) return;
    const b = document.createElement("button"); b.type = "button"; b.className = "pd-pin";
    const on = () => get(KP).some(x => x.url === url);
    const draw = () => { b.classList.toggle("on", on()); b.innerHTML = STAR + (on() ? "Đã ghim" : "Ghim bài"); };
    b.addEventListener("click", () => {
      let p = get(KP); p = on() ? p.filter(x => x.url !== url) : [{ url, ten, ck }, ...p]; set(KP, p); draw();
    });
    draw();
    const ckEl = document.querySelector(".pd-ck");
    if (ckEl) { const row = document.createElement("div"); row.className = "pd-ckrow"; ckEl.before(row); row.append(ckEl, b); }
    else h1.after(b);
  }

  function list(title, items, cls) {
    if (!items.length) return "";
    const b = base();
    return `<div class="pd-mine-h">${title}</div><div class="pd-mine-list ${cls}">` + items.map(x =>
      `<a class="pd-mine-i" href="${b}${esc(x.url)}"><span class="pd-mine-t">${esc(x.ten.replace(/¶/g, ""))}</span>${x.ck ? `<span class="pd-mine-ck">${esc(x.ck)}</span>` : ""}</a>`).join("") + "</div>";
  }
  function home() {
    const box = document.getElementById("pd-mine"); if (!box) return;
    const pins = get(KP), pinU = new Set(pins.map(x => x.url));
    box.innerHTML = list(STAR + "Bài đã ghim", pins, "pin") + list("Xem gần đây", get(KR).filter(x => !pinU.has(x.url)).slice(0, 5), "rec");
    offline();
  }

  async function offline() {
    const el = document.getElementById("pd-off"); if (!el) return;
    if (!("caches" in window)) { el.innerHTML = ""; return; }
    let info; try { info = await fetch(new URL("assets/offline.json", base()), { cache: "no-cache" }).then(r => r.json()); }
    catch (e) { info = JSON.parse(localStorage.getItem("pd-off") || "null"); }
    if (!info) { el.innerHTML = `<div class="pd-off-card"><span class="pd-off-dot"></span><div><b>Đang offline</b><span>Mở lại khi có mạng để tải toàn bộ.</span></div></div>`; return; }
    localStorage.setItem("pd-off", JSON.stringify({ v: info.v, ngay: info.ngay, urls: info.urls }));
    const name = "phac-do-byt-" + info.v, c = await caches.open(name), b = base();
    const keys = new Set((await c.keys()).map(r => decodeURI(new URL(r.url).pathname)));
    const miss = info.urls.filter(u => !keys.has(decodeURI(new URL(u, b).pathname)));
    const done = info.urls.length - miss.length, pct = Math.round(done * 100 / info.urls.length);
    const ok = miss.length === 0;
    el.innerHTML = `<div class="pd-off-card ${ok ? "ok" : ""}"><span class="pd-off-dot"></span><div>` +
      (ok ? `<b>Đã lưu offline toàn bộ</b><span>Cập nhật ngày ${info.ngay} · dùng được khi mất mạng</span>`
          : `<b>Đã lưu offline ${pct}%</b><span>Bản ngày ${info.ngay} · còn ${miss.length} tệp chưa tải</span>`) +
      `</div>${ok ? "" : `<button type="button" class="pd-off-btn">Tải toàn bộ</button>`}</div>`;
    const btn = el.querySelector(".pd-off-btn");
    if (btn) btn.addEventListener("click", async () => {
      btn.disabled = true; let n = 0;
      for (const u of miss) { try { await c.add(new URL(u, b)); } catch (e) {} n++; if (n % 5 === 0 || n === miss.length) btn.textContent = `Đang tải ${Math.round((done + n) * 100 / info.urls.length)}%`; }
      offline();
    });
  }

  function run() { article(); home(); }
  if (window.document$) document$.subscribe(run); else document.addEventListener("DOMContentLoaded", run);
})();
