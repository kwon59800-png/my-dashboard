# agent-finder-sorter v2 (G2 최종)

macOS Finder 화면 안에서 4인방(Dots · Muse · Claude Duet · Pickle)이 사진·파일 76장(고유 이미지 73 + 중복 사본 3)을 4개 폴더로 뛰어다니며 분류하고, 중복 3장을 검수대에서 걸러내는 21.0초 촬영용 HTML. 무입력 자동 재생, 오프라인.

- 작성: 맥 어사이드 / 2026-12-22 KST (G2)
- 납품 구성: agent_finder_sorter_v2_html.zip(index.html · assets/ · README.md) · agent_finder_sorter_v2_9x16_1080x1920_60fps_audio.mp4 · cover.png · qa_report.txt
- GitHub Pages `my-dashboard/agent-finder-sorter/` 에 폴더째 덮어쓰기 배포 가능(상대경로, 외부 요청 0건). 게시·배포는 하지 않았다.

## 실행

- 폴더째 두고 `index.html` 더블클릭(file://) 또는 `python3 -m http.server` 후 http://127.0.0.1:8000/index.html. 외부 요청 0건.
- 열면 클릭 없이 0.0초부터 재생, 21.0초에 깜빡임 없이 리셋해 반복(기본 ON). 모바일/데스크톱 모두 창 크기에 맞춰 비율 유지 스케일. 세로 창은 9:16 자동.

## 단축키

| 키 | 동작 |
|---|---|
| F | 전체화면 |
| Space | 일시정지/재개 |
| R | 즉시 0.0초부터 다시 |
| H | 하단 컨트롤 바 숨김/표시 |
| L | 루프 토글(OFF면 21.0초에서 마지막 프레임 정지) |
| V | 16:9 / 9:16 전환 |

## URL 옵션

- `?shoot=1` 컨트롤 바 숨김(촬영용) · `?ratio=16:9`(1920x1080) · `?ratio=9:16`(1080x1920) · `?loop=0` 루프 끔 · `?t=<초>&freeze=1` 특정 시각 정지.
- 개발용 API: `window.__demo.seek(t)` / `timing()` / `state()` / `agents(t)` (결정론: 화면 상태가 시각 t의 함수).

## 타임라인(실측은 qa_report.txt)

| 시각(초) | 장면 |
|---|---|
| 0~3 | 사진 76장이 위에서 떨어져 더미로 쌓임, 4인방 0.4 / 0.8 / 1.2 / 1.6초에 한 마리씩 등장 |
| 3~12.9 | 4인방이 더미로 달려가 집고(웅크림·점프), 폴더 쪽으로 달리며 운반, 던져 넣기. 카운터 N / 76 상승, 폴더 배지 증가 |
| 12.4~15.9 | 중복 사본 3장을 Dots / Muse / Claude Duet 가 Pickle 검수대에 패스, 돋보기 → `중복 DUP` 도장 → 휴지통 |
| 15.95~18 | 76 / 76, `Approved ✓` 도장, 세리머니·하이파이브(17.25 / 17.57초) |
| 18~21 | 완료 리포트 패널 + 화면 푸시인 1.05배, 21.0초 리셋·루프 |

## 자산·라이선스

- 캐릭터 4장(char-dots/muse/aside/pickle.png)·폰트 5종(Pretendard 4, IBM Plex Mono Medium)은 기존 4agents-demo 번들과 byte 동일.
- 고유 사진 73장: Pexels 사진 48장 + 로컬 합성(자체 제작, 가짜 데이터) 25장. 정확한 구분은 아래 표(Pexels License, 무료 상업 이용 가능, 출처 표기 의무 없음). 전부 assets/photos/ 에 로컬 저장, 런타임 핫링크 없음.
- 중복 3장(`receipt_20261204 copy.jpg` · `product_serum_01 copy.jpg` · `chart_sales_q4 copy.png`)은 기존 원본과 같은 이미지 파일을 가리키는 연출용 사본이라 새 이미지가 아니다.
- 효과음(MP4 전용)은 numpy 로 자체 합성. 외부 음원 0. 이미지 생성 AI·유료 크레딧·유료 스톡 사용 0.
- 인물 사진: portrait_studio_01 · portrait_outdoor_02 · portrait_closeup_05 · model_lookbook_04 (v1 부터 있던 4장)는 얼굴이 크게 나온다. Pexels 가 모델 릴리스를 개별 보증하지 않는다. 문제가 되면 해당 파일만 교체한다.

## 사진 73장 출처 표 (고유 이미지 기준)

| # | 정본 파일명 | 저장 파일 | 출처 |
|---|---|---|---|
| 1 | receipt_20261204.jpg | assets/photos/receipt_20261204.jpg | 로컬 합성(HTML/Canvas 렌더, 자체 제작) · 가짜 데이터 · 외부 저작물 없음 |
| 2 | receipt_20261209.jpg | assets/photos/receipt_20261209.jpg | 로컬 합성(HTML/Canvas 렌더, 자체 제작) · 가짜 데이터 · 외부 저작물 없음 |
| 3 | invoice_1140.pdf | assets/photos/invoice_1140.pdf.jpg | 로컬 합성(HTML/Canvas 렌더, 자체 제작) · 가짜 데이터 · 외부 저작물 없음 |
| 4 | contract_scan_02.pdf | assets/photos/contract_scan_02.pdf.jpg | 로컬 합성(HTML/Canvas 렌더, 자체 제작) · 가짜 데이터 · 외부 저작물 없음 |
| 5 | research_note_01.png | assets/photos/research_note_01.png | 로컬 합성(HTML/Canvas 렌더, 자체 제작) · 가짜 데이터 · 외부 저작물 없음 |
| 6 | reference_cover.jpg | assets/photos/reference_cover.jpg | Pexels 사진 ID 8084481 (https://www.pexels.com/photo/8084481/) · "magazine" · Pexels License(무료 상업 이용) |
| 7 | article_clip_ai.png | assets/photos/article_clip_ai.png | 로컬 합성(HTML/Canvas 렌더, 자체 제작) · 가짜 데이터 · 외부 저작물 없음 |
| 8 | book_page_041.jpg | assets/photos/book_page_041.jpg | Pexels 사진 ID 39921634 (https://www.pexels.com/photo/39921634/) · "book pages" · Pexels License(무료 상업 이용) |
| 9 | whiteboard_notes.jpg | assets/photos/whiteboard_notes.jpg | Pexels 사진 ID 7964146 (https://www.pexels.com/photo/7964146/) · "whiteboard" · Pexels License(무료 상업 이용) |
| 10 | survey_raw_data.pdf | assets/photos/survey_raw_data.pdf.jpg | 로컬 합성(HTML/Canvas 렌더, 자체 제작) · 가짜 데이터 · 외부 저작물 없음 |
| 11 | meeting_minutes.png | assets/photos/meeting_minutes.png | 로컬 합성(HTML/Canvas 렌더, 자체 제작) · 가짜 데이터 · 외부 저작물 없음 |
| 12 | ref_landscape_01.jpg | assets/photos/ref_landscape_01.jpg | Pexels 사진 ID 41238365 (https://www.pexels.com/photo/41238365/) · "mountain lake" · Pexels License(무료 상업 이용) |
| 13 | product_serum_01.jpg | assets/photos/product_serum_01.jpg | Pexels 사진 ID 35899861 (https://www.pexels.com/photo/35899861/) · "serum bottle" · Pexels License(무료 상업 이용) |
| 14 | product_bottle_02.jpg | assets/photos/product_bottle_02.jpg | Pexels 사진 ID 10221858 (https://www.pexels.com/photo/10221858/) · "face cream bottle" · Pexels License(무료 상업 이용) |
| 15 | portrait_studio_01.jpg | assets/photos/portrait_studio_01.jpg | Pexels 사진 ID 18890524 (https://www.pexels.com/photo/18890524/) · "woman portrait" · Pexels License(무료 상업 이용) |
| 16 | portrait_outdoor_02.jpg | assets/photos/portrait_outdoor_02.jpg | Pexels 사진 ID 36712860 (https://www.pexels.com/photo/36712860/) · "business man portrait" · Pexels License(무료 상업 이용) |
| 17 | design_mockup_v1.png | assets/photos/design_mockup_v1.png | 로컬 합성(HTML/Canvas 렌더, 자체 제작) · 가짜 데이터 · 외부 저작물 없음 |
| 18 | design_mockup_v3.png | assets/photos/design_mockup_v3.png | 로컬 합성(HTML/Canvas 렌더, 자체 제작) · 가짜 데이터 · 외부 저작물 없음 |
| 19 | packshot_box_03.jpg | assets/photos/packshot_box_03.jpg | Pexels 사진 ID 7309202 (https://www.pexels.com/photo/7309202/) · "cardboard boxes" · Pexels License(무료 상업 이용) |
| 20 | model_lookbook_04.jpg | assets/photos/model_lookbook_04.jpg | Pexels 사진 ID 38290948 (https://www.pexels.com/photo/38290948/) · "fashion editorial" · Pexels License(무료 상업 이용) |
| 21 | moodboard_color.png | assets/photos/moodboard_color.png | 로컬 합성(HTML/Canvas 렌더, 자체 제작) · 가짜 데이터 · 외부 저작물 없음 |
| 22 | banner_sketch_02.png | assets/photos/banner_sketch_02.png | 로컬 합성(HTML/Canvas 렌더, 자체 제작) · 가짜 데이터 · 외부 저작물 없음 |
| 23 | product_flatlay_05.jpg | assets/photos/product_flatlay_05.jpg | Pexels 사진 ID 31537369 (https://www.pexels.com/photo/31537369/) · "flatlay" · Pexels License(무료 상업 이용) |
| 24 | portrait_closeup_05.jpg | assets/photos/portrait_closeup_05.jpg | Pexels 사진 ID 8727434 (https://www.pexels.com/photo/8727434/) · "smiling face" · Pexels License(무료 상업 이용) |
| 25 | chart_sales_q4.png | assets/photos/chart_sales_q4.png | 로컬 합성(HTML/Canvas 렌더, 자체 제작) · 가짜 데이터 · 외부 저작물 없음 |
| 26 | chart_traffic_weekly.png | assets/photos/chart_traffic_weekly.png | 로컬 합성(HTML/Canvas 렌더, 자체 제작) · 가짜 데이터 · 외부 저작물 없음 |
| 27 | dashboard_kpi.png | assets/photos/dashboard_kpi.png | 로컬 합성(HTML/Canvas 렌더, 자체 제작) · 가짜 데이터 · 외부 저작물 없음 |
| 28 | dashboard_revenue.png | assets/photos/dashboard_revenue.png | 로컬 합성(HTML/Canvas 렌더, 자체 제작) · 가짜 데이터 · 외부 저작물 없음 |
| 29 | term_build_log.png | assets/photos/term_build_log.png | 로컬 합성(HTML/Canvas 렌더, 자체 제작) · 가짜 데이터 · 외부 저작물 없음 |
| 30 | code_snippet_01.png | assets/photos/code_snippet_01.png | 로컬 합성(HTML/Canvas 렌더, 자체 제작) · 가짜 데이터 · 외부 저작물 없음 |
| 31 | sheet_budget.png | assets/photos/sheet_budget.png | 로컬 합성(HTML/Canvas 렌더, 자체 제작) · 가짜 데이터 · 외부 저작물 없음 |
| 32 | chart_cohort_retention.png | assets/photos/chart_cohort_retention.png | 로컬 합성(HTML/Canvas 렌더, 자체 제작) · 가짜 데이터 · 외부 저작물 없음 |
| 33 | chart_funnel.png | assets/photos/chart_funnel.png | 로컬 합성(HTML/Canvas 렌더, 자체 제작) · 가짜 데이터 · 외부 저작물 없음 |
| 34 | screen_export_02.png | assets/photos/screen_export_02.png | 로컬 합성(HTML/Canvas 렌더, 자체 제작) · 가짜 데이터 · 외부 저작물 없음 |
| 35 | funnel_report.pdf | assets/photos/funnel_report.pdf.jpg | 로컬 합성(HTML/Canvas 렌더, 자체 제작) · 가짜 데이터 · 외부 저작물 없음 |
| 36 | auto_summary_03.png | assets/photos/auto_summary_03.png | 로컬 합성(HTML/Canvas 렌더, 자체 제작) · 가짜 데이터 · 외부 저작물 없음 |
| 37 | cover_final_01.jpg | assets/photos/cover_final_01.jpg | Pexels 사진 ID 8725071 (https://www.pexels.com/photo/8725071/) · "city skyline sunrise" · Pexels License(무료 상업 이용) |
| 38 | export_approved_02.jpg | assets/photos/export_approved_02.jpg | Pexels 사진 ID 19935029 (https://www.pexels.com/photo/19935029/) · "laptop and coffee" · Pexels License(무료 상업 이용) |
| 39 | final_cut_03.png | assets/photos/final_cut_03.png | Pexels 사진 ID 30641513 (https://www.pexels.com/photo/30641513/) · "tokyo night street" · Pexels License(무료 상업 이용) |
| 40 | publish_hero.jpg | assets/photos/publish_hero.jpg | Pexels 사진 ID 3845506 (https://www.pexels.com/photo/3845506/) · "sunrise over sea" · Pexels License(무료 상업 이용) |
| 41 | approved_thumb_05.jpg | assets/photos/approved_thumb_05.jpg | Pexels 사진 ID 34802062 (https://www.pexels.com/photo/34802062/) · "colorful abstract" · Pexels License(무료 상업 이용) |
| 42 | final_still_06.jpg | assets/photos/final_still_06.jpg | Pexels 사진 ID 34427614 (https://www.pexels.com/photo/34427614/) · "autumn forest" · Pexels License(무료 상업 이용) |
| 43 | teaser_clip_01.mp4 | assets/photos/teaser_clip_01.mp4.jpg | Pexels 사진 ID 4218027 (https://www.pexels.com/photo/4218027/) · "concert lights" · Pexels License(무료 상업 이용) |
| 44 | reel_preview_02.mp4 | assets/photos/reel_preview_02.mp4.jpg | Pexels 사진 ID 3224231 (https://www.pexels.com/photo/3224231/) · "summer beach" · Pexels License(무료 상업 이용) |
| 45 | export_final_08.png | assets/photos/export_final_08.png | Pexels 사진 ID 37804614 (https://www.pexels.com/photo/37804614/) · "macro flower" · Pexels License(무료 상업 이용) |
| 46 | final_cover_v2.jpg | assets/photos/final_cover_v2.jpg | Pexels 사진 ID 6650984 (https://www.pexels.com/photo/6650984/) · "glass building" · Pexels License(무료 상업 이용) |
| 47 | deliverable_09.pdf | assets/photos/deliverable_09.pdf.jpg | 로컬 합성(HTML/Canvas 렌더, 자체 제작) · 가짜 데이터 · 외부 저작물 없음 |
| 48 | ship_ready_10.jpg | assets/photos/ship_ready_10.jpg | Pexels 사진 ID 14020705 (https://www.pexels.com/photo/14020705/) · "container port" · Pexels License(무료 상업 이용) |
| 49 | mind_map_notes.jpg | assets/photos/mind_map_notes.jpg | Pexels 사진 ID 2381845 (https://www.pexels.com/photo/2381845/) · "mind map" · Pexels License(무료 상업 이용) |
| 50 | journal_page_12.jpg | assets/photos/journal_page_12.jpg | Pexels 사진 ID 40192395 (https://www.pexels.com/photo/40192395/) · "journal" · Pexels License(무료 상업 이용) |
| 51 | handwritten_note_03.jpg | assets/photos/handwritten_note_03.jpg | Pexels 사진 ID 5756573 (https://www.pexels.com/photo/5756573/) · "note taking" · Pexels License(무료 상업 이용) |
| 52 | old_book_scan_07.jpg | assets/photos/old_book_scan_07.jpg | Pexels 사진 ID 38430711 (https://www.pexels.com/photo/38430711/) · "old book pages" · Pexels License(무료 상업 이용) |
| 53 | open_book_ref.jpg | assets/photos/open_book_ref.jpg | Pexels 사진 ID 34260873 (https://www.pexels.com/photo/34260873/) · "open book" · Pexels License(무료 상업 이용) |
| 54 | brochure_draft_02.jpg | assets/photos/brochure_draft_02.jpg | Pexels 사진 ID 36682054 (https://www.pexels.com/photo/36682054/) · "brochure" · Pexels License(무료 상업 이용) |
| 55 | magazine_rack_ref.jpg | assets/photos/magazine_rack_ref.jpg | Pexels 사진 ID 2927585 (https://www.pexels.com/photo/2927585/) · "magazines" · Pexels License(무료 상업 이용) |
| 56 | skincare_set_03.jpg | assets/photos/skincare_set_03.jpg | Pexels 사진 ID 4735904 (https://www.pexels.com/photo/4735904/) · "skincare product" · Pexels License(무료 상업 이용) |
| 57 | gift_box_pack_04.jpg | assets/photos/gift_box_pack_04.jpg | Pexels 사진 ID 6087540 (https://www.pexels.com/photo/6087540/) · "gift box" · Pexels License(무료 상업 이용) |
| 58 | flower_macro_07.jpg | assets/photos/flower_macro_07.jpg | Pexels 사진 ID 37804611 (https://www.pexels.com/photo/37804611/) · "flower close-up" · Pexels License(무료 상업 이용) |
| 59 | fashion_shoot_08.jpg | assets/photos/fashion_shoot_08.jpg | Pexels 사진 ID 16018052 (https://www.pexels.com/photo/16018052/) · "fashion shoot" · Pexels License(무료 상업 이용) |
| 60 | outdoor_man_09.jpg | assets/photos/outdoor_man_09.jpg | Pexels 사진 ID 38997653 (https://www.pexels.com/photo/38997653/) · "man in nature" · Pexels License(무료 상업 이용) |
| 61 | perfume_still_02.jpg | assets/photos/perfume_still_02.jpg | Pexels 사진 ID 15096784 (https://www.pexels.com/photo/15096784/) · "perfume bottle" · Pexels License(무료 상업 이용) |
| 62 | team_brainstorm_01.jpg | assets/photos/team_brainstorm_01.jpg | Pexels 사진 ID 39190571 (https://www.pexels.com/photo/39190571/) · "brainstorm" · Pexels License(무료 상업 이용) |
| 63 | laptop_workspace_01.jpg | assets/photos/laptop_workspace_01.jpg | Pexels 사진 ID 265144 (https://www.pexels.com/photo/265144/) · "laptop workspace" · Pexels License(무료 상업 이용) |
| 64 | laptop_screen_cap_05.jpg | assets/photos/laptop_screen_cap_05.jpg | Pexels 사진 ID 6893890 (https://www.pexels.com/photo/6893890/) · "laptop working" · Pexels License(무료 상업 이용) |
| 65 | port_logistics_02.jpg | assets/photos/port_logistics_02.jpg | Pexels 사진 ID 27402391 (https://www.pexels.com/photo/27402391/) · "container ship" · Pexels License(무료 상업 이용) |
| 66 | tokyo_cityscape_03.jpg | assets/photos/tokyo_cityscape_03.jpg | Pexels 사진 ID 35324791 (https://www.pexels.com/photo/35324791/) · "tokyo cityscape" · Pexels License(무료 상업 이용) |
| 67 | skyline_night_06.jpg | assets/photos/skyline_night_06.jpg | Pexels 사진 ID 20208915 (https://www.pexels.com/photo/20208915/) · "city skyline night" · Pexels License(무료 상업 이용) |
| 68 | street_shot_31.jpg | assets/photos/street_shot_31.jpg | Pexels 사진 ID 20343263 (https://www.pexels.com/photo/20343263/) · "japanese street" · Pexels License(무료 상업 이용) |
| 69 | street_shot_77.jpg | assets/photos/street_shot_77.jpg | Pexels 사진 ID 39978661 (https://www.pexels.com/photo/39978661/) · "tokyo street" · Pexels License(무료 상업 이용) |
| 70 | trip_caribbean_01.jpg | assets/photos/trip_caribbean_01.jpg | Pexels 사진 ID 11944898 (https://www.pexels.com/photo/11944898/) · "caribbean beach" · Pexels License(무료 상업 이용) |
| 71 | sunrise_sea_final.jpg | assets/photos/sunrise_sea_final.jpg | Pexels 사진 ID 15536188 (https://www.pexels.com/photo/15536188/) · "sunrise sea" · Pexels License(무료 상업 이용) |
| 72 | autumn_road_final.jpg | assets/photos/autumn_road_final.jpg | Pexels 사진 ID 19036207 (https://www.pexels.com/photo/19036207/) · "autumn road" · Pexels License(무료 상업 이용) |
| 73 | mountain_lake_final.jpg | assets/photos/mountain_lake_final.jpg | Pexels 사진 ID 36103492 (https://www.pexels.com/photo/36103492/) · "mountain lake reflection" · Pexels License(무료 상업 이용) |
