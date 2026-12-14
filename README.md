# Toolbox for Brain

[한국어](#한국어) · [Privacy](PRIVACY.md) · [Release guide](docs/release.md) · [Store materials](store/listing/edge-addons.md)

Block the site you are on. When you need it again, pick a short break. The extension runs locally in Microsoft Edge.

![The popup before and after blocking a site](store/assets/screenshots/en/01-quick.png)

## Quick start

1. Open a regular HTTP or HTTPS page. Select the extension and **Block this site**. The domain and its subdomains are added as a standard rule. Matching open tabs reload, so save unfinished work first.
2. On a blocked page, open the popup and select **5, 10, 15, 30 or 60 minutes**. The browser may show its native blocked page. The original URL stays in the tab. A break reloads the selected tab and temporarily opens all standard sites by default.
3. Use **End break** to stop early. A break lasts at most until the end of the current browser session. Browser alarms may be delayed while the device sleeps.

### Optional settings

| Setting | Behavior |
| --- | --- |
| Current site only | A break covers only the matched rule and its subdomains. Changing this setting ends a running break. |
| Always block | No temporary exception. You can delete the rule in Settings. |
| Weekly schedule | Choose start days and local times. Friday 22:00–08:00 ends Saturday morning. Active schedules override breaks. |
| YouTube | Hide Shorts links and shelves, home feed, related videos or comments independently. Direct video URLs remain usable. |
| Video size | On www.youtube.com expand Video size. Zoom up to 8×, stretch, pan or fit the video. Fullscreen only is on by default. |
| Export / Import | Merge JSON rule backups or older arrays of domains. Up to 500 unique rules. Breaks and display choices are private to the profile. |

An empty installation has no preselected sites. The extension does not lock your browser, prevent its removal, or block other apps. Matching is by domain, including subdomains, without path or port filters. YouTube may change its layout.

## 한국어

지금 보는 사이트에서 확장 프로그램을 누르고 **이 사이트 차단**을 선택합니다. 차단된 탭에서 확장 프로그램을 다시 열면 **5·10·15·30·60분** 중 하나를 바로 선택할 수 있습니다. 일반 차단 전체가 잠시 풀리고, 시간이 끝나거나 **다시 차단**을 누르면 해당 사이트가 차단됩니다. 차단이 적용되면 일치하는 탭을 새로고침하므로 작성 중인 내용은 먼저 저장하세요.

한 곳만 허용하려면 **설정 → 잠깐 허용 및 유튜브 설정**에서 범위를 바꾸세요. **항상 차단**과 적용 시간에 들어온 **요일별 예약**은 잠깐 허용해도 유지됩니다. 주말까지 넘어가는 예약은 시작하는 날을 선택합니다. 유튜브 화면 정리 기능은 기본적으로 꺼져 있습니다.

![사이트 및 예약 설정](store/assets/screenshots/ko/02-schedule.png)

### Install locally

Unzip the versioned package. Open edge://extensions, enable Developer mode and choose **Load unpacked**. Select the folder containing manifest.json. From a checkout, select **extension/** directly. No build is needed. To switch devices or extension IDs, export the old domain list before uninstalling and import it on the new installation. An in-place upgrade under the same ID migrates recognized entries automatically. An old active break is cleared.

### Development

Node.js 22+, npm, zip and unzip. Browser tests use Playwright. Runtime dependencies are not required.

~~~sh
npm ci
npm test
npm run check
npx playwright install --with-deps chromium
npm run ui
npm run e2e
npm run zip
npm run kit
~~~

- [Design references](docs/comparison.md)
- [Security and trust](SECURITY.md)
- [Certification notes](store/listing/edge-certification-notes.txt)
- [Historical 0.2 specification](.prd/legacy-0.2.md)
