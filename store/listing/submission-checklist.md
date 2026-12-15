# Edge 첫 제출 순서

1. [Partner Center](https://partner.microsoft.com/dashboard/microsoftedge/overview)에 Microsoft Edge 게시자 계정으로 로그인하고 새 확장 프로그램을 만듭니다. 이미 같은 제품이 있다면 해당 제품을 선택합니다.
2. Packages에 **toolbox-for-brain-0.3.3.zip** 한 개를 올립니다. edge-kit 파일에는 설명서와 이미지도 포함되어 있으므로 그 파일을 직접 올리지 않습니다.
3. Availability와 Properties에서 공개 범위, 시장, 지원 주소, 분류를 검토합니다. 구체적인 입력값은 listing/edge-addons.md에 있습니다.
4. Privacy에서 listing/permissions.txt를 항목별로 복사하고 개인정보처리방침 URL을 로그아웃한 창에서 확인합니다. 게시자 본인이 실제 데이터 처리와 일치하는 내용을 확인하고 체크합니다.
5. 한국어와 영어의 Details에 각각 listing/ko.txt와 listing/en.txt, 300×300 로고, 언어별 스크린샷 3장과 프로모션 타일을 넣습니다. 스크린샷과 프로모션 타일은 선택 사항입니다.
6. 심사 메모에 listing/edge-certification-notes.txt를 붙여 넣습니다. 미리보기에서 언어, 아이콘, 줄바꿈, 링크를 확인합니다.
7. 게시자가 제출 내용을 확인한 뒤 Submit for review를 선택합니다. 승인과 실제 노출 시점은 Microsoft 심사 결과에 따릅니다.

## 기능 영상

자료 묶음의 video/index.html을 열면 한국어와 영어로 각각 36초 영상을 재생할 수 있습니다. 두 MP4 원본은 video/assets에 있습니다. 스토어에서 선택 사항인 YouTube 주소는 비워 두었습니다. 앱 패키지에는 영상을 넣지 않습니다.

## 올리기 전 빠른 확인

압축을 풀고 edge://extensions 에서 개발자 모드를 켠 뒤 ‘압축 풀린 확장 로드’로 manifest.json이 들어 있는 폴더를 선택합니다. 테스트 도메인 example.com에서 차단 → 15분 허용 → 다시 차단을 확인합니다. 저장한 입력값이 없는 탭에서 시험하세요. 테스트용 설치의 규칙이 스토어 설치로 자동 이전되지 않을 수 있으니 필요한 규칙은 먼저 JSON으로 내보냅니다.

[Microsoft 공식 제출 안내](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension)
