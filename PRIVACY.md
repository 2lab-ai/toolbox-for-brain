# Toolbox for Brain privacy policy

Effective 14 December 2026 · 2lab.ai · Microsoft Edge extension

## What stays on your device

Toolbox for Brain helps you decide which websites and video distractions to block. The publisher receives no browsing history, site lists, identifiers, telemetry or page content. There are no analytics, advertising, cloud accounts, external processing services or remote code.

- When you open the popup, the extension reads the current tab address to display the domain. It compares tab addresses with active rules locally and keeps no browsing log.
- **Version 0.3.1** uses Edge request rules to block pages and frames. Its content scripts run only on www.youtube.com.
- **Version 0.3.2** adds a packaged script on HTTP and HTTPS pages and frames. The extension checks frame addresses and the origins of enclosing frames locally and returns only a yes or no decision to the script. By default, blocked pages still load. The script displays them in grayscale, prevents interaction and pauses audio and video. Turn off grayscale to have Edge block page and frame requests. Switching modes may reload affected tabs.
- Microsoft Edge extension storage holds the domains, schedules, break preferences, the grayscale setting (0.3.2), YouTube display choices and video settings you choose. A temporary exception and its end time last for the current browser session at most. Unrecognized items migrated from an older installation may be kept locally for review.
- On www.youtube.com, packaged scripts interact with page elements to hide selected sections and adjust video size and position. They do not send the contents to us.
- Your browser still communicates with sites you visit, including pages shown in grayscale in 0.3.2. Those sites have their own policies. We do not sell, share or use your data for advertising.

## Your controls

Review or delete individual rules and change preferences in Settings. Export creates a plain JSON file of site rules only, in a location managed by your browser. Import merges rules locally. Keep that file private and delete it manually when no longer needed. Removing the extension removes its extension storage. It does not remove previously exported files or browser history.

Questions can be submitted via [project support](https://github.com/2lab-ai/toolbox-for-brain/issues). Issues are public. Please omit personal data and site lists. We will update this page if the extension's data practices change.

## 한국어 안내

Toolbox for Brain은 Microsoft Edge에서 사용자가 지정한 사이트와 동영상 화면 요소를 관리합니다. 개발사 2lab.ai는 방문 기록, 사이트 목록, 식별자, 분석 정보, 페이지 내용을 전송받지 않습니다. 광고, 분석 서비스, 외부 서버, 계정, 원격 실행 코드를 사용하지 않습니다.

- 팝업을 열면 현재 탭 주소에서 도메인을 확인합니다. 탭 주소를 기기에서 차단 규칙과 비교하며 방문 기록을 따로 만들지 않습니다.
- **0.3.1 버전**은 Edge의 요청 차단 규칙으로 페이지와 프레임을 차단합니다. 페이지 스크립트는 www.youtube.com에서만 실행됩니다.
- **0.3.2 버전**에서는 HTTP와 HTTPS 페이지 및 프레임에서 차단용 스크립트도 실행됩니다. 기기에서 프레임 주소와 상위 프레임의 출처를 확인하며 스크립트는 해당 페이지의 차단 여부만 응답으로 받습니다. 기본값인 흑백 차단에서는 페이지가 열리고 사이트와 통신합니다. 스크립트가 화면을 흑백으로 바꾸고 조작을 막으며 오디오와 동영상을 일시 정지합니다. 흑백 표시를 끄면 Edge가 페이지와 프레임 요청을 차단합니다. 전환 시 해당 탭이 새로고침될 수 있습니다.
- 사이트 목록, 예약 시간, 흑백 표시 여부(0.3.2), 허용 범위, 유튜브 화면 설정은 이 기기의 확장 저장소에 남습니다. 이전 버전에서 가져오지 못한 항목은 확인을 위해 기기에 보관할 수 있습니다. 임시 허용 정보는 브라우저 세션 종료 시까지 유지됩니다.
- www.youtube.com에서는 선택한 영역을 숨기고 영상 크기와 위치를 조정합니다. 사이트를 이용할 때 발생하는 해당 사이트와의 통신에는 각 사이트 정책이 적용됩니다. 개발사는 데이터를 판매하거나 공유하지 않습니다.
- 설정에서 규칙을 확인·삭제하거나 기본값을 바꿀 수 있습니다. 내보낸 JSON에는 규칙이 평문으로 포함됩니다. 가져오기는 기기에서 목록을 병합합니다. 확장 프로그램을 제거하면 확장 저장소가 삭제됩니다. 내려받은 파일과 브라우저 기록은 따로 삭제해야 합니다.
- [공개 문의 게시판](https://github.com/2lab-ai/toolbox-for-brain/issues)에 문의할 때는 개인 정보와 실제 사이트 목록을 제외해 주세요. 데이터 처리 방식이 바뀌면 이 문서를 갱신합니다.
