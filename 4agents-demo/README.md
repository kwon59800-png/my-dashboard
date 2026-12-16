# Agent Alliance - Multi-Agent Orchestration (demo UI, R6: 한·영 혼용 + 상황별 모션)

macOS 앱 창(1920x1080) 가짜 시연 화면. 휴대폰 촬영용 연속 워크플로(슬라이드 아님).

## 실행
- zip을 풀고 index.html 더블클릭(오프라인, CDN·빌드·서버 없음). assets/ 폴더가 옆에 있어야 함.
- Run #0412가 약 92초 재생, 약 4초 정지 후 Run #0413으로 조용히 리셋·반복(루프 96초).

## 한·영 혼용 기획
- 영어 유지: 브랜드, 메뉴바, 사이드바, 상태 배지, 지표, 버튼, 에이전트 이름·역할명.
- 한글: 프롬프트 입력창(오늘 릴스 1편 제작하고, 일정 정리랑 거래처 후속 연락까지 한 번에 처리해 줘), Task Queue, handoff.log, 패킷 라벨, 아티팩트 설명.
- 폰트: Pretendard, "Apple SD Gothic Neo", "SF Pro Text", sans-serif (assets/fonts 번들, 입력창·로그·큐 동일).

## 캐릭터 모션(상태별)
IDLE 숨쉬기 / 프롬프트 접수 경청(Pickle) / SEND 스윙 / RECEIVE 캐치 / WORKING 역할별 4종(Dots 스캔, Muse 스웨이, Duet 펄스, Pickle 틸트) / FIX 리액션(Duet) / DONE 점프 세리머니. 수치는 회신 메일의 표 참고.

## 숨은 단축키(화면에 안 보임, 우하단 모서리에 마우스를 올리면 작은 힌트)
- Space: 일시정지/재생, ←/→: 이전/다음 단계, 1-8: 단계 점프, R: 재시작, F: 전체화면
- 테스트용 URL 파라미터: ?t=초&freeze=1

## 촬영 팁
- F로 전체화면, 폰은 약 2m 거리 가로 촬영. 창 크기에 맞춰 레터박스로 스케일.
- 타임라인: 0-8 INTAKE, 8-20 ROUTE, 20-45 PARALLEL RUN, 45-62 EXCHANGE, 62-78 REVIEW, 78-92 SHIP.

## 파일
- index.html, assets/agent-alliance-icon.svg / -1024.png, assets/char-*.png(4종), assets/fonts/Pretendard-*.otf(4종).
