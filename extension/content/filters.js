(() => {
  const selectors = {
    shorts: [
      'ytd-reel-shelf-renderer', 'ytd-rich-shelf-renderer[is-shorts]',
      'ytd-rich-section-renderer:has(a[href^="/shorts/"])',
      // The full guide can omit href. Don't hide a channel link named Shorts.
      ':is(ytd-guide-entry-renderer,ytd-mini-guide-entry-renderer):has(' +
        'a[href="/shorts"],a[href^="/shorts/"],a[href^="/shorts?"],' +
        'a#endpoint:not([href])[title="Shorts"])',
      'ytd-video-renderer:has(a[href^="/shorts/"])',
      'ytd-rich-item-renderer:has(a[href^="/shorts/"])',
      'ytm-shorts-lockup-view-model', 'ytd-reel-item-renderer'
    ],
    home: ['ytd-browse[page-subtype="home"] ytd-rich-grid-renderer'],
    related: ['ytd-watch-flexy #related', 'ytd-watch-next-secondary-results-renderer'],
    comments: ['ytd-watch-flexy #comments', 'ytd-comments']
  };
  const style = document.createElement('style');
  const keys = Object.keys(selectors);
  function apply(settings) {
    const names = keys.filter(key => settings[key]).flatMap(key => selectors[key]);
    style.textContent = names.length ? names.join(',\n') + '{display:none!important}' : '';
    if (!style.isConnected && document.documentElement) document.documentElement.append(style);
  }
  const refresh = async () => apply(await chrome.storage.local.get(keys));
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && keys.some(k => k in changes)) refresh();
  });
  if (document.documentElement) refresh();
  else document.addEventListener('DOMContentLoaded', refresh, {once:true});
})();
