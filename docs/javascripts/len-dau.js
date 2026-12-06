(function () {
  function init() {
    let b = document.getElementById("pd-top");
    if (!b) {
      b = document.createElement("button");
      b.id = "pd-top"; b.type = "button"; b.setAttribute("aria-label", "Lên đầu trang");
      b.innerHTML = "↑";
      b.onclick = () => window.scrollTo({ top: 0, behavior: "smooth" });
      document.body.appendChild(b);
      const f = () => b.classList.toggle("show", window.scrollY > 400);
      window.addEventListener("scroll", f, { passive: true }); f();
    }
  }
  if (window.document$) document$.subscribe(init); else document.addEventListener("DOMContentLoaded", init);
})();
