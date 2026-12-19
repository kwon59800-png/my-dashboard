# 🎲 DICE SHAKE TEST — 3D SIM (`/dice-sim/`)

주사위 컵 AI 예측 릴스(`@ai.money.brief`)용 **3D 와이어프레임 시뮬레이터 + 3트랙 오디오 파형 HUD**.
레퍼런스 `pppi_live` 의 "DICE SHAKE TEST" 공학 대시보드 포맷을 그대로 구현했습니다.

- 라이브: **https://kwon59800-png.github.io/my-dashboard/dice-sim/**
- 파일: `dice-sim/index.html` (단일 파일 · Three.js CDN, 실패 시 2D 캔버스 폴백)

## 12초 자동 루프

| 시간 | 단계 | REAL 배지 | 3D SIM 배지 | 무슨 일이 일어나나 |
|---|---|---|---|---|
| 0.0 – 3.5 s | SHAKE | `cup shaking` | `cup motion` | 컵 흔들기 · 주사위 난반사 · contacts/SIM CONTACTS 폭주 · 확률 요동 |
| 3.5 – 5.0 s | SETTLE | `cup down` | `cup settling` | 내려놓기 · 타격 잔향 · 확률 55% 수렴 |
| 5.0 – 7.0 s | HOLD | `cup still` | `cup still` | 2초 정적 · `ai predicting · 128 sims` 카운트업 → **top face 확정** |
| 7.0 – 10.0 s | REVEAL | `cup lifted` | `cup lifted` | 컵 리프트(페이드) + 카메라 푸시인 · 주사위 윗면 공개 · `✓ match · top face N` |
| 10.0 – 12.0 s | RESET | `cup reset` | `cup reset` | 컵 복귀 · 주사위 재투입 · 다음 사이클 |

- 타깃 눈: `?target=1` … `?target=6` 또는 컨트롤 패널 버튼 / 키보드 `1`–`6`.
- 확률 바: 흔드는 동안 요동치다가 HOLD에서 목표 눈 약 **41%**로 수렴하며 하이라이트.
- 파형 3트랙: `REAL AUDIO`(틸) · `DETECTED HITS`(퍼플, 87 hits) · `SIM CONTACTS`(오렌지, 실제 물리 접촉).

## URL 파라미터

| 파라미터 | 값 | 설명 |
|---|---|---|
| `target` | `1`–`6` (기본 `4`) | 최종 예측 눈 |
| `mode` | `sample`(기본) · `chroma` · `upload` · `black` | 왼쪽 REAL 패널 소스 |
| `ui` | `0` | 컨트롤 패널·핸들 없이 클린 화면(녹화용) |
| `t` | `0`–`11.999` | 시작 시점(초) — `?t=8.8` 이면 REVEAL부터 |
| `pause` | `1` | 시작 상태로 일시정지 (스틸 컷용) |

예: `?target=4&mode=chroma&ui=0` — 크로마 그린 클린 화면
예: `?target=5&t=8.8&pause=1&ui=0` — 공개 직후 스틸

## 키보드

| 키 | 동작 |
|---|---|
| `H` | 컨트롤 패널 숨김 / 열기 |
| `1`–`6` | 타깃 눈 변경 |
| `Space` | 일시정지 / 계속 |
| `R` | 0초부터 다시 |

## 컨트롤 패널의 REAL 소스

- **샘플** — 코드로 그린 모의 실사 클립(컵 흔들기 → 내려놓기 → 정적 → 들어올려 주사위 공개). 기본값.
- **크로마 그린** — `#00B140` 단색. FCP `키잉(Keyer)`으로 왼쪽 REAL 영역을 뚫어 실사 영상을 비출 때 사용.
- **영상 업로드** — 실제 촬영본(mp4/mov)을 불러와 왼쪽 REAL에 재생(브라우저 로컬 Object URL · 서버 전송 없음). 좌우 반전·반복 재생 옵션.
- **블랙** — 매트.

## 3분할 합성 (Final Cut Pro)

1. 이 페이지를 `?target=N&mode=chroma&ui=0` 으로 열어 1080×1920 세로 창(또는 브라우저 전체)에서 **12초 이상 화면 기록**.
2. FCP에서 실사 영상을 배경(0:00)에 깔고, dice-sim 화면 기록을 그 위(연결 클립)에 올린 뒤 **합성 모드 → 키잉(Keyer)** 으로 그린을 제거 → 왼쪽 REAL 영역이 투명해지며 실사가 그 자리에 보임.

## 검증 메모 (2026-12-19)

- Chromium(WebGL/SwiftShader) 1080×1920 · 1440×900 로컬 테스트: 콘솔 에러 0, 페이지 에러 0, 실패 요청 0.
- Three.js CDN 차단 상태에서도 2D 캔버스 폴백(`data-sim="canvas2d"`)으로 동작.
- 물리: 컵 안 원통벽·바닥·뚜껑 충돌(반발 0.5–0.58), 흔들기 1회 사이클에 접촉 약 30–45회.
