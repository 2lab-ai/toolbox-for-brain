# <img src="extension/icons/48.png" alt="2lab.ai" width="38" height="38"> Toolbox for Brain

[![Microsoft Edge 추가 기능](https://img.shields.io/badge/dynamic/json?label=Edge%20Add-ons&query=%24.version&prefix=v&url=https%3A%2F%2Fmicrosoftedge.microsoft.com%2Faddons%2Fgetproductdetailsbycrxid%2Fdfjoacjdmmcaclholnplejodomdcgpkm&color=0078D7)](https://microsoftedge.microsoft.com/addons/detail/toolbox-for-brain/dfjoacjdmmcaclholnplejodomdcgpkm)

**차단은 한 번. 다시 볼 때는 원하는 시간만큼.**

‘딱 5분만 보고 꺼야지.’ 인터넷 방송을 틀고 시계를 다시 보니 한 시간이 지나 있습니다.

Toolbox for Brain은 자주 열게 되는 사이트를 차단하고, 필요할 때만 잠깐 열어 보는 Microsoft Edge 확장 프로그램입니다. **5분, 10분, 15분, 30분, 60분** 중 하나를 누르면 그동안만 차단이 풀립니다. 시간이 끝나면 이미 보고 있던 탭도 다시 차단합니다.

[English](README.md) · [설치 방법](#설치-방법) · [한국어 영상](https://github.com/2lab-ai/toolbox-for-brain/raw/refs/heads/main/docs/assets/focus-story-ko.mp4) · [English video](https://github.com/2lab-ai/toolbox-for-brain/raw/refs/heads/main/docs/assets/focus-story.mp4) · [기능별 사용법](#기능별-사용법)

[![사이트 차단과 15분 허용, 자동 재차단 과정을 보여 주는 36초 영상](docs/assets/focus-story-ko.gif)](https://github.com/2lab-ai/toolbox-for-brain/raw/refs/heads/main/docs/assets/focus-story-ko.mp4)

**36초 사용 예시** · 실제 확장 프로그램 화면과 예시 도메인을 사용했습니다. 브라우저 동작은 테스트 환경에서 재현했고 15분의 카운트다운은 빠르게 돌렸습니다. [장면별 설명과 영상 파일](examples/focus-story/README.md)

## 기본 사용법

1. **지금 보는 사이트를 차단합니다.** 도구 모음에서 확장 프로그램을 누르고 **이 사이트 차단**을 선택합니다. 기본적으로 페이지가 흑백으로 바뀌고 재생 중인 영상과 소리가 멈춥니다. 클릭, 입력, 스크롤도 할 수 없습니다.
2. **필요한 시간만 고릅니다.** 예를 들어 팝업에서 **15분**을 누르면 화면에 색이 돌아오고 다시 조작할 수 있습니다. 멈춘 영상은 직접 재생하세요.
3. **시간이 끝나면 자동으로 다시 차단합니다.** 팝업에서 남은 시간을 확인하고 **다시 차단**을 눌러 일찍 끝낼 수도 있습니다. 브라우저 세션이 끝나면 남은 허용 시간도 사라집니다.

페이지가 아예 열리지 않게 하려면 **설정 → 잠깐 허용 및 유튜브 설정 → 차단한 사이트를 흑백으로 표시**를 끄세요. Edge가 페이지와 프레임 요청을 차단합니다. 전환할 때 해당 탭이 새로고침될 수 있으니 작성 중인 내용은 먼저 저장하세요. Edge 차단 화면에서도 도구 모음에서 팝업을 열 수 있습니다.

기본적으로 **일반 차단 목록 전체**가 잠깐 풀립니다. 한 곳만 열려면 **설정 → 잠깐 허용 및 유튜브 설정 → 잠깐 허용을 현재 사이트에만 적용**을 켜세요. 항상 차단과 예약 시간에 들어온 규칙은 그대로 유지됩니다.

## 왜 만들었나

드라마에는 엔딩 크레딧이 있습니다. 인터넷 방송은 저녁을 먹기 시작할 때 틀어도 다음 날 아침까지 이어질 수 있습니다. 시청을 시작할 때는 언제 끌지 정하기 쉽지만, 한참 보고 있을 때는 그 결정을 계속 미루게 됩니다.

그래서 **보기 전에 끝날 시간을 정하고, 끄는 일은 브라우저에 맡기는 방식**으로 만들었습니다. 처음 설치하면 차단 목록은 비어 있습니다. 일단 한 곳만 차단해 보세요.

## 기능별 사용법

| 하고 싶은 일 | 선택할 기능 | 동작 |
| --- | --- | --- |
| 자주 들어가는 사이트를 평소에는 닫아 두기 | 일반 차단 | 팝업에서 원하는 시간만큼 열 수 있습니다. |
| 다른 사이트를 허용해도 인터넷 방송은 계속 막기 | 항상 차단 | 잠깐 허용이 적용되지 않습니다. 설정에서 규칙을 삭제할 수 있습니다. |
| 저녁 식사 시간에 피드 끊기 | 요일별 예약 | 예를 들어 매일 18시 30분부터 20시까지 선택한 사이트를 막습니다. |
| 금요일 밤부터 토요일 아침까지 차단하기 | 금요일 22시부터 08시까지 | 시작 요일을 금요일로 고르면 다음 날 아침까지 이어집니다. |
| 검색한 유튜브 영상만 보기 | 유튜브에서 숨기기 | 쇼츠 목록, 홈 피드, 추천 동영상, 댓글을 각각 숨깁니다. 사이트 자체를 차단하지 않았다면 직접 연 영상은 재생됩니다. |
| 동영상의 여백 줄이기 | 유튜브에서 동영상 크기 펼치기 | 최대 8배 확대, 가로 늘리기, 위치 이동, 너비·높이 맞춤을 사용합니다. 기본값은 전체 화면에서만 적용입니다. |
| 다른 컴퓨터로 옮기기 | 규칙 내보내기와 가져오기 | JSON 백업이나 이전 버전의 도메인 목록을 합칩니다. 중복을 제외하고 최대 500개를 저장합니다. |

![설정 화면에서 사이트마다 다른 차단 규칙을 선택하는 예시](store/assets/screenshots/ko/02-schedule.png)

## 설치 방법

[Microsoft Edge 추가 기능](https://microsoftedge.microsoft.com/addons/detail/toolbox-for-brain/dfjoacjdmmcaclholnplejodomdcgpkm)에서 Toolbox for Brain을 설치하면 Edge가 자동으로 업데이트합니다.

**소스에서 직접 설치하려면 아래 단계를 따르세요.**

1. [소스 ZIP](https://github.com/2lab-ai/toolbox-for-brain/archive/refs/heads/main.zip)을 내려받아 압축을 풉니다.
2. Edge 주소창에 `edge://extensions`를 입력하고 **개발자 모드**를 켭니다.
3. **압축 풀린 확장 로드**를 누르고 manifest.json이 들어 있는 **extension** 폴더를 선택합니다. 확장 프로그램을 도구 모음에 고정하면 바로 쓸 수 있습니다.

별도 빌드가 필요 없습니다. [example.com](https://example.com/)에서 차단 → 15분 허용 → 다시 차단을 시험한 뒤 설정에서 규칙을 삭제해 보세요.

설치 ID가 바뀌거나 컴퓨터를 옮길 때는 이전 확장을 지우기 전에 규칙을 내보내세요. 동일 ID로 업데이트하면 인식 가능한 이전 목록을 자동으로 옮기고 기존 허용 시간은 초기화합니다. 동영상 설정이나 임시 허용 시간은 백업에 포함되지 않습니다.

## 적용 범위와 개인정보

하위 도메인에도 같은 규칙을 적용합니다. 경로나 포트를 구분하지 않습니다. 다른 앱은 차단하지 않으며 확장 프로그램을 직접 끄거나 삭제할 수 있습니다. 기기가 절전 상태라면 깨어난 뒤 차단이 적용될 수 있습니다. 유튜브 화면 정리는 www.youtube.com에서 작동하며 사이트 구조가 바뀌면 일부 기능에 조정이 필요할 수 있습니다.

계정이 필요 없습니다. HTTP와 HTTPS 페이지 및 프레임에서 확장 프로그램의 스크립트가 실행되고, 기기 안에서 주소와 차단 규칙을 비교합니다. 흑백 차단에는 사이트 접근 권한이 필요하며, 페이지 자체는 해당 사이트와 계속 통신합니다. 영상 조절과 화면 숨기기 기능은 데스크톱 유튜브에서만 실행합니다. 개발사에 방문 기록을 전송하지 않습니다.

[개인정보처리방침](PRIVACY.md) · [스토어 제출 자료](store/listing/edge-addons.md) · [빌드 및 배포](docs/release.md) · [2lab.ai](https://github.com/2lab-ai)
