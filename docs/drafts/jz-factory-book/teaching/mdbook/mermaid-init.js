// Renders ```mermaid blocks client-side. mdBook emits them as <code class="language-mermaid">.
// mermaid.min.js is copied in by build.sh from npm (not committed).
(function () {
  var dark = /(navy|coal|ayu)/.test(document.documentElement.className);
  document.querySelectorAll('code.language-mermaid').forEach(function (code) {
    var div = document.createElement('div');
    div.className = 'mermaid';
    div.textContent = code.textContent;
    code.parentElement.replaceWith(div);
  });
  mermaid.initialize({ startOnLoad: false, theme: dark ? 'dark' : 'default' });
  mermaid.run();
})();

// Tap a diagram to open it full screen, scrollable; tap again to close.
(function () {
  var st = document.createElement('style');
  st.textContent = '.mermaid{cursor:zoom-in}.mermaid.zoom{position:fixed;inset:0;z-index:9999;background:var(--bg,var(--sl-color-bg,#fff));overflow:auto;padding:16px;cursor:zoom-out;margin:0!important}.mermaid.zoom svg{max-width:none!important;width:max(100%,900px)!important;height:auto}';
  document.head.appendChild(st);
  document.addEventListener('click', function (e) {
    var m = e.target.closest && e.target.closest('.mermaid');
    if (m) m.classList.toggle('zoom');
  });
})();
