# A 15-minute break in 36 seconds

[English MP4](https://github.com/2lab-ai/toolbox-for-brain/raw/refs/heads/main/docs/assets/focus-story.mp4) · [한국어 MP4](https://github.com/2lab-ai/toolbox-for-brain/raw/refs/heads/main/docs/assets/focus-story-ko.mp4) · [English preview](../../docs/assets/focus-story.gif) · [한국어 미리보기](../../docs/assets/focus-story-ko.gif)

Open docs/index.html from a checkout for native playback, seek, replay and language selection. In the Edge submission kit the same player is video/index.html. No server is needed. The videos are silent, with all explanations in the frame. Each uses the packaged interface and fictional domains, isolated storage and simulated browser events. The fifteen-minute break is intentionally accelerated.

## Story and transcript

| Time | English | 한국어 |
| --- | --- | --- |
| 00:00–00:04.5 | Just five minutes? The next video starts. An hour slips by. | 딱 5분만 보려고 했는데. 다음 영상이 바로 시작되고, 어느새 한 시간이 지납니다. |
| 00:04.5–00:08.5 | Block the site in one click. Open the extension. Select “Block this site”. | 지금 보는 사이트, 한 번 눌러 차단. 확장 프로그램을 열고 ‘이 사이트 차단’을 누르세요. |
| 00:08.5–00:12.8 | Need it now? Pick 15 minutes. A break opens all standard sites. Limit it to one site in Settings. | 다시 보고 싶다면 15분만 허용. 일반 차단이 모두 풀립니다. 설정에서 한 곳만 열 수도 있어요. |
| 00:12.8–00:18 | Time’s up. It blocks again. You can also end the break early. | 시간이 끝나면 자동으로 차단. ‘다시 차단’을 누르면 바로 끝나요. |
| 00:18–00:22.6 | One site stays off limits. “Always block” stays in effect during every break. | 이 사이트만은 계속 차단. ‘항상 차단’으로 지정한 곳은 잠깐 허용해도 열리지 않습니다. |
| 00:22.6–00:27.4 | Keep dinner screen-free. Block a site every day from 18:30 to 20:00. | 저녁 시간은 비워 두세요. 매일 18시 30분부터 20시까지 원하는 사이트를 차단하세요. |
| 00:27.4–00:32.2 | Keep the video. Hide suggestions. Hide Shorts and related videos. Direct links still play. | 영상은 그대로, 추천은 숨김. 쇼츠와 추천 목록을 숨겨도 직접 연 영상은 볼 수 있어요. |
| 00:32.2–00:36 | Toolbox for Brain. Your sites. Your time. | Toolbox for Brain. 차단은 한 번. 허용은 원하는 시간만큼. |

## Rebuild

Run commands at the repository root. Use Node.js 22+, Playwright Chromium, FFmpeg with libx264, ffprobe, Inter and Noto Sans CJK KR.

~~~sh
npm ci
npx playwright install --with-deps chromium
node examples/focus-story/render.mjs --review
npm run film
~~~

Review stills go to test-results/film. The renderer captures the popup and options, reads live button positions and draws an original monochrome animation around them. The countdown slot is replaced with an accelerated clock. The MP4 files are 1600×1000 H.264 at 30 fps with 1,080 frames each. Posters and smaller looping GIFs go in docs/assets. No film assets, test pages or animation code enter the extension archive.
