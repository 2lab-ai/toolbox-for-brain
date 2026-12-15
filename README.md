# <img src="extension/icons/48.png" alt="2lab.ai" width="38" height="38"> Toolbox for Brain

[![Microsoft Edge Add-ons](https://img.shields.io/badge/dynamic/json?label=Edge%20Add-ons&query=%24.version&prefix=v&url=https%3A%2F%2Fmicrosoftedge.microsoft.com%2Faddons%2Fgetproductdetailsbycrxid%2Fdfjoacjdmmcaclholnplejodomdcgpkm&color=0078D7)](https://microsoftedge.microsoft.com/addons/detail/toolbox-for-brain/dfjoacjdmmcaclholnplejodomdcgpkm)

**Block a site once. Choose how long to let it back in.**

You open a stream for five minutes. An hour later, it’s still playing.

Toolbox for Brain is a Microsoft Edge extension for that moment. Block a site from the toolbar. When you need it again, choose 5, 10, 15, 30 or 60 minutes. When the timer runs out, the site is blocked again, including open tabs.

[한국어](README.ko.md) · [Install](#install) · [English video](https://github.com/2lab-ai/toolbox-for-brain/raw/refs/heads/main/docs/assets/focus-story.mp4) · [한국어 영상](https://github.com/2lab-ai/toolbox-for-brain/raw/refs/heads/main/docs/assets/focus-story-ko.mp4) · [What you can do](#what-you-can-do)

[![36-second demo of blocking a site, allowing 15 minutes, and resuming the block](docs/assets/focus-story.gif)](https://github.com/2lab-ai/toolbox-for-brain/raw/refs/heads/main/docs/assets/focus-story.mp4)

**36 seconds** · See the popup, a 15-minute break in fast-forward, a dinner schedule and YouTube filters. The demo uses the extension’s interface with example domains and simulated browser events. [Transcript and video files](examples/focus-story/README.md)

## How it works

1. **Block the current site.** Open the extension and click **Block this site**. By default, the page stays visible in grayscale. Playback pauses and you can’t click, type or scroll.
2. **Give yourself a window.** Choose a duration in the popup. The page returns to color and you can interact with it again. Resume playback when ready.
3. **Let the timer stop playback.** The popup counts down. Select **End break** to finish early. A break ends when the browser session ends, even if time remains.

To prevent blocked pages from loading, turn off **Settings → Break settings and YouTube → Show blocked sites in grayscale**. Edge then blocks page and frame requests. Switching modes can reload matching tabs, so save unfinished work first. The toolbar still works on Edge’s blocked page.

By default, a break opens **all standard sites**. To open just the current one, go to **Settings → Break settings and YouTube → Only allow the current site during a break**. Always-block rules and active schedules take priority.

## Why this exists

An episode has credits. A live stream might still be going at breakfast. It’s easy to decide on a stopping time when you first sit down, and easy to ignore it once you’re watching. This extension lets you make that decision before playback and puts the browser in charge of stopping.

There is no required setup. Your list starts empty. More specific rules live in Settings so the next click stays simple.

## What you can do

| If you want to… | Choose | What happens |
| --- | --- | --- |
| Stay off a site most of the time | Standard block | Use a timed break when you need it. |
| Keep a live stream off during breaks | Always block | Timer buttons cannot open it. Remove the rule in Settings when you want to change it. |
| Eat dinner without a feed | Weekly schedule | Block selected sites from 18:30 to 20:00. You choose the days and local times. |
| Keep one block in place over midnight | Friday 22:00–08:00 | The window continues until Saturday morning. |
| Watch a specific video | Break settings and YouTube | Hide Shorts links and shelves, the home feed, related videos or comments independently. Direct video links still work unless you block the site. |
| Adjust the player | Video size on desktop YouTube | Zoom up to 8×, stretch, reposition or fit the image. Fullscreen only is on by default. |
| Move to a different browser profile | Export rules and Import rules | Merge a JSON backup or a legacy domain list. Keep up to 500 unique rules. |

[![Weekly schedule and block rules](store/assets/screenshots/en/02-schedule.png)](store/assets/screenshots/en/02-schedule.png)

## Install

Install Toolbox for Brain from [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/toolbox-for-brain/dfjoacjdmmcaclholnplejodomdcgpkm). Edge updates the extension automatically.

**Alternatively, install manually from source**

1. [Download this repository](https://github.com/2lab-ai/toolbox-for-brain/archive/refs/heads/main.zip) and extract it, or clone it with the command below.
2. Open `edge://extensions`, enable **Developer mode**, then click **Load unpacked**.
3. Select the **extension** directory containing manifest.json. Pin the extension to the toolbar.

~~~sh
git clone https://github.com/2lab-ai/toolbox-for-brain.git
~~~

No build is needed. To try it, open [example.com](https://example.com/), block the site, choose 15 minutes, then choose **End break**. Remove the rule in Settings.

Moving devices or changing extension IDs? Export your old rules before you uninstall. An in-place upgrade under the same ID migrates recognized entries and clears the old active break. Display preferences and timers are excluded from the export.

## Limits and privacy

Rules cover a domain and its subdomains, regardless of the path or port. This is a personal browser tool. It does not prevent removal or block other apps. Sleep can delay timer events until the device wakes. YouTube filters work on www.youtube.com and may need updates when its layout changes.

No account or tracking. Edge applies site rules locally. A packaged script runs on HTTP and HTTPS pages and frames. The extension checks addresses against your rules locally. Grayscale requires site access and the page still communicates with its site. Video controls and filters run only on desktop YouTube. The publisher receives no browsing history. [Privacy policy](PRIVACY.md) · [Security](SECURITY.md)

## Development and releases

Node.js 22+, npm, zip and unzip. The installed extension has no runtime dependencies. The videos and promotional artwork stay outside the extension package.

~~~sh
npm ci
npm test
npm run check
npx playwright install --with-deps chromium
npm run ui
npm run e2e
npm run kit
~~~

[Build and release](docs/release.md) · [Feature comparison](docs/comparison.md) · [Store listing](store/listing/edge-addons.md) · [Film source](examples/focus-story/README.md) · [Original specification](.prd/legacy-0.2.md)

Made by [2lab.ai](https://github.com/2lab-ai).
