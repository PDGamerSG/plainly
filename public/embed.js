/*!
 * Plainly embed: add an "Explain this" button to any page.
 *
 *   <script src="https://plainly.pallabdas.me/embed.js" defer></script>
 *   <button data-plainly data-plainly-target="#letter">Explain this letter</button>
 *
 * Or from code: Plainly.open({ text, language: "es", readingLevel: "simple" })
 * The text goes only to the Plainly frame, which masks personal details
 * in the reader's browser before analyzing it.
 */
(function () {
  if (window.Plainly) return;
  var script = document.currentScript;
  var origin = script ? new URL(script.src).origin : "https://plainly.pallabdas.me";
  var overlay = null;

  function close() {
    if (overlay) overlay.remove();
    overlay = null;
    document.removeEventListener("keydown", onKey);
  }
  function onKey(e) {
    if (e.key === "Escape") close();
  }

  function open(opts) {
    opts = opts || {};
    close();
    overlay = document.createElement("div");
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Explain with Plainly");
    overlay.style.cssText =
      "position:fixed;inset:0;z-index:2147483646;background:rgba(28,27,24,.55);display:flex;align-items:center;justify-content:center;padding:16px";
    var panel = document.createElement("div");
    panel.style.cssText =
      "position:relative;width:min(1100px,100%);height:min(860px,100%);background:#f6f3ec;border-radius:16px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.35)";
    var bar = document.createElement("div");
    bar.style.cssText =
      "display:flex;align-items:center;justify-content:space-between;height:44px;padding:0 8px 0 16px;background:#1d4d3f;color:#f6f3ec;font:600 15px/1 system-ui,sans-serif";
    bar.textContent = "Explained by Plainly";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Close";
    btn.style.cssText =
      "border:0;border-radius:8px;background:rgba(246,243,236,.15);color:#f6f3ec;font:500 14px/1 system-ui,sans-serif;padding:8px 12px;cursor:pointer";
    btn.onclick = close;
    bar.appendChild(btn);
    var frame = document.createElement("iframe");
    frame.src = origin + "/embed";
    frame.title = "Plainly";
    frame.allow = "clipboard-write; microphone";
    frame.style.cssText = "display:block;width:100%;height:calc(100% - 44px);border:0";
    panel.appendChild(bar);
    panel.appendChild(frame);
    overlay.appendChild(panel);
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) close();
    });
    document.addEventListener("keydown", onKey);
    document.body.appendChild(overlay);

    if (opts.text) {
      var onMsg = function (e) {
        if (e.origin !== origin || e.source !== frame.contentWindow || !e.data || e.data.type !== "plainly:ready") return;
        window.removeEventListener("message", onMsg);
        frame.contentWindow.postMessage(
          { type: "plainly:analyze", text: String(opts.text), language: opts.language, readingLevel: opts.readingLevel },
          origin,
        );
      };
      window.addEventListener("message", onMsg);
    }
    btn.focus();
  }

  document.addEventListener("click", function (e) {
    var el = e.target && e.target.closest ? e.target.closest("[data-plainly]") : null;
    if (!el) return;
    e.preventDefault();
    var sel = el.getAttribute("data-plainly-target");
    var target = sel ? document.querySelector(sel) : null;
    open({
      text: target ? target.innerText || target.value || "" : el.getAttribute("data-plainly-text") || "",
      language: el.getAttribute("data-plainly-language") || undefined,
      readingLevel: el.getAttribute("data-plainly-level") || undefined,
    });
  });

  window.Plainly = { open: open, close: close };
})();
