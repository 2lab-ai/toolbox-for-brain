import assert from 'node:assert/strict';

// The guide arrives after the page shell and may reuse an entry on SPA navigation.
export async function checkShorts(site) {
  await site.evaluate(() => {
    document.body.insertAdjacentHTML('beforeend', `
      <ytd-guide-entry-renderer id="guide-home"><a href="/">홈</a></ytd-guide-entry-renderer>
      <ytd-guide-entry-renderer id="shorts-full"><a id="endpoint" role="link" title="Shorts">Shorts</a></ytd-guide-entry-renderer>
      <ytd-guide-entry-renderer id="guide-subs"><a href="/feed/subscriptions">구독</a></ytd-guide-entry-renderer>
      <ytd-guide-entry-renderer id="guide-channel"><a id="endpoint" href="/@shorts" title="Shorts">Shorts</a></ytd-guide-entry-renderer>
      <ytd-mini-guide-entry-renderer id="shorts-mini"><a id="endpoint" href="/shorts/" title="Shorts" aria-label="Shorts">Shorts</a></ytd-mini-guide-entry-renderer>
      <ytd-mini-guide-entry-renderer id="guide-more"><a href="/shortstory">Other</a></ytd-mini-guide-entry-renderer>
      <ytd-rich-item-renderer id="shorts-tile"><a href="/shorts/video">Short</a></ytd-rich-item-renderer>
      <ytd-rich-item-renderer id="long-video"><a href="/watch?v=video" title="Shorts">Shorts</a></ytd-rich-item-renderer>
    `);
  });
  const visible = id => site.locator('#'+id).isVisible();
  for (const id of ['shorts-full','shorts-mini','shorts-tile']) {
    assert.equal(await visible(id), false, id+' should be hidden');
  }
  for (const id of ['guide-home','guide-subs','guide-channel','guide-more','long-video']) {
    assert.equal(await visible(id), true, id+' should remain visible');
  }
  const link = site.locator('#guide-more a');
  for (const href of ['/shorts','/shorts/','/shorts?feature=guide','/feed/subscriptions']) {
    await link.evaluate((a, path) => a.setAttribute('href',path), href);
    assert.equal(await visible('guide-more'), href==='/feed/subscriptions', href);
  }
}
