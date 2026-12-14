(() => {
  let release, revision = 0;

  function lock() {
    const root = document.documentElement;
    const inert = root.hasAttribute('inert');
    if (!inert) root.setAttribute('inert', '');
    // Keep the site's own inline styles intact, including changes during a block.
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(':root { filter:grayscale(1)!important; overflow:hidden!important; pointer-events:none!important; touch-action:none!important }');
    document.adoptedStyleSheets.push(sheet);

    const controller = new AbortController();
    const options = {capture:true, passive:false, signal:controller.signal};
    const stop = event => {
      event.stopImmediatePropagation();
      event.preventDefault();
    };
    for (const type of ['click','auxclick','dblclick','contextmenu','pointerdown','pointerup','mousedown','mouseup',
      'keydown','keypress','keyup','beforeinput','wheel','touchstart','touchmove']) {
      window.addEventListener(type, stop, options);
    }
    window.addEventListener('play', event => {
      if (event.target instanceof HTMLMediaElement) event.target.pause();
    }, options);
    document.querySelectorAll('audio,video').forEach(media=>media.pause());

    return () => {
      controller.abort();
      if (!inert) root.removeAttribute('inert');
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter(s=>s!==sheet);
    };
  }

  async function refresh(native = false) {
    const current = ++revision;
    const blocked = await chrome.runtime.sendMessage({type:'blocked',native}).catch(()=>undefined);
    if (current !== revision || typeof blocked !== 'boolean') return;
    if (blocked && native) return location.reload(); // Reapply request blocking to this frame only.
    if (!!release === blocked) return;
    if (blocked) release = lock();
    else { release(); release = undefined; }
  }

  chrome.runtime.onMessage.addListener((msg, sender, reply) => {
    if (msg?.type !== 'blockChanged' || sender.id !== chrome.runtime.id) return;
    reply(true); // Acknowledge before requesting the worker's updated decision.
    if (!msg.native || window !== top) refresh(msg.native);
  });
  window.addEventListener('pageshow', event=>{ if (event.persisted) refresh(); });
  if (document.documentElement) refresh();
  else document.addEventListener('DOMContentLoaded', ()=>refresh(), {once:true});
})();
