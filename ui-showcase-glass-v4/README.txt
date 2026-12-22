ui-showcase-glass-v4.1 (Glassy Navigation Tabs V4) - 인터랙티브 HTML
v4.1 변경: Bar 4(하단 샴페인 프로스트 탭바)만 스프링 팝업(리프트·스케일 바운스·하이라이트 알약·실키 도트)으로 교체. 나머지는 v4 그대로.

실행: 이 폴더에서 `python3 -m http.server 8000` 후 http://127.0.0.1:8000/index.html 을 연다.
      (file:// 로 열면 브라우저가 이미지·폰트 로딩을 막을 수 있어 로컬 서버를 권장)
동작: 열면 14.4초 자동 시연(커서가 4단 탭바를 차례로 13번 클릭)이 재생되고, 끝나면 자유 모드가 된다.
      재생 중이든 끝난 뒤든 탭 아이콘(4단 x 5개)을 마우스/터치로 직접 누르면 해당 탭으로 스프링 이동한다.
      R 키 또는 우측 상단 "다시 재생" 버튼으로 자동 시연을 다시 본다.
반응형: 9:16 캔버스를 창 크기에 맞춰 비율 유지로 축소/확대한다(모바일·데스크톱).
영상 캡처용: index.html?shoot=1 (인터랙션 끄고 window.__seek(t) 결정론 렌더).
출처: assets/CREDITS.md (배경 Pexels 41491654 Pexels License, 폰트 Pretendard / JetBrains Mono = SIL OFL, 아이콘 Feather 계열 직접 드로잉, 소리는 영상 전용 자체 합성).
