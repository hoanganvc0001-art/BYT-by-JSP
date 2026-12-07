// Nút "Mã QR bài này": mở hộp thẻ QR, tải thẻ thành ảnh PNG để in. Chạy cả khi không có mạng.
document.addEventListener("click", function (e) {
  var t = e.target;
  var box = t.closest && t.closest(".pd-xuat");
  if (!box) return;
  var hop = box.querySelector("dialog");
  if (t.classList.contains("pd-qr-mo")) { hop.showModal(); }
  else if (t.classList.contains("pd-qr-dong") || t === hop) { hop.close(); }
  else if (t.classList.contains("pd-qr-tai")) {
    var svg = box.querySelector("svg.pd-qr-the");
    var src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
    var img = new Image();
    img.onload = function () {
      var k = 4, c = document.createElement("canvas");
      c.width = 320 * k; c.height = 380 * k;
      var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      var a = document.createElement("a");
      a.download = "QR-" + (location.pathname.split("/").filter(Boolean).pop() || "bai") + ".png";
      a.href = c.toDataURL("image/png"); a.click();
    };
    img.src = src;
  }
});

