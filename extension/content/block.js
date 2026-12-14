(() => {
  let release, revision = 0;

  function lock() {
    const root = document.documentElement;
    const inert = root.hasAttribute('inert');
    if (!inert) root.setAttribute('inert', '');
    // Only an inline !important filter needs an inline override.
    const style = root.style;
    const previous = style.getPropertyPriority('filter') === 'important' && style.filter;
    if (previous) style.setProperty('filter','grayscale(1)','important');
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
      if (previous && style.filter === 'grayscale(1)' && style.getPropertyPriority('filter') === 'important')
        style.setProperty('filter',previous,'important');
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter(s=>s!==sheet);
    };
  }

  async function refresh(native = false) {
    const current = ++revision;
    // Browser-provided intermediate origins only. The worker already knows the frame and tab URLs.
    const parents = native ? [] : Array.from(location.ancestorOrigins).slice(0,-1).filter(o=>/^https?:\/\//.test(o));
    const blocked = await chrome.runtime.sendMessage({type:'blocked',native,parents}).catch(()=>undefined);
    if (current !== revision || typeof blocked !== 'boolean') return;
    if (blocked && native) return location.reload(); // Reapply request blocking to this frame only.
    if (!!release === blocked) return;
    if (blocked) release = lock();
    else { release(); release = undefined; }
  }

  chrome.runtime.onMessage.addListener((msg, sender, reply) => {
    if (sender.id !== chrome.runtime.id) return;
    if (msg?.type === 'blockReady') return reply(true);
    if (msg?.type !== 'blockChanged') return;
    reply(true); // Acknowledge before requesting the worker's updated decision.
    if (msg.native && window === top) {
      // Only allowed top pages get a native notification. Cancel any old decision.
      ++revision;
      release?.();
      release = undefined;
    } else refresh(msg.native);
  });
  window.addEventListener('pageshow', event=>{ if (event.persisted) refresh(); });
  if (document.documentElement) refresh();
  else document.addEventListener('DOMContentLoaded', ()=>refresh(), {once:true});
})();
