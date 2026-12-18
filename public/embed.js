/* VSL Player embed — https://<your-domain>/embed.js
 * Usage on the sales page:
 *   <div data-vsl-id="VIDEO_ID"></div>
 *   <script src="https://<your-domain>/embed.js"></script>
 * Optional: any element with data-vsl-delay="VIDEO_ID" stays hidden until the
 * player reaches the CTA time (the "pitch"), then appears.
 */
(function () {
  var script = document.currentScript;
  if (!script) return;
  var base = new URL(script.src).origin;

  if (!document.getElementById("vsl-embed-style")) {
    var style = document.createElement("style");
    style.id = "vsl-embed-style";
    style.textContent =
      "[data-vsl-delay]:not(.vsl-show){display:none!important}" +
      ".vsl-wrap{position:relative;width:100%;overflow:hidden;background:#000;border-radius:8px}" +
      ".vsl-wrap iframe{position:absolute;inset:0;width:100%;height:100%;border:0}";
    (document.head || document.documentElement).appendChild(style);
  }

  var wraps = {};

  function mount(el) {
    if (el.getAttribute("data-vsl-mounted")) return;
    el.setAttribute("data-vsl-mounted", "1");
    var id = el.getAttribute("data-vsl-id");
    var ratio = el.getAttribute("data-vsl-ratio") || "16:9";
    var wrap = document.createElement("div");
    wrap.className = "vsl-wrap";
    setRatio(wrap, ratio);
    var iframe = document.createElement("iframe");
    iframe.src =
      base + "/e/" + encodeURIComponent(id) +
      "?q=" + encodeURIComponent(location.search.replace(/^\?/, "")) +
      "&ref=" + encodeURIComponent(document.referrer || "");
    iframe.allow = "autoplay; fullscreen; picture-in-picture; encrypted-media";
    iframe.setAttribute("allowfullscreen", "");
    iframe.title = "Vídeo";
    wrap.appendChild(iframe);
    el.appendChild(wrap);
    wraps[id] = wrap;
  }

  function setRatio(wrap, ratio) {
    var p = String(ratio).split(":");
    var w = Number(p[0]) || 16, h = Number(p[1]) || 9;
    wrap.style.paddingTop = (h / w) * 100 + "%";
    if (h > w) { wrap.style.maxWidth = "420px"; wrap.style.margin = "0 auto"; }
  }

  function mountAll() {
    var els = document.querySelectorAll("[data-vsl-id]");
    for (var i = 0; i < els.length; i++) mount(els[i]);
  }

  window.addEventListener("message", function (e) {
    if (e.origin !== base || !e.data || typeof e.data !== "object") return;
    var d = e.data;
    if (d.type === "vsl:ready" && wraps[d.id] && d.aspect) setRatio(wraps[d.id], d.aspect);
    if (d.type === "vsl:cta") {
      var els = document.querySelectorAll('[data-vsl-delay="' + d.id + '"], [data-vsl-delay=""]');
      for (var i = 0; i < els.length; i++) els[i].classList.add("vsl-show");
    }
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountAll);
  else mountAll();
})();
