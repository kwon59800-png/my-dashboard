#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
fireworks.py — 파이썬으로 그리는 밤하늘 불꽃놀이 🎆

영상 생성 AI 없이, 코드만으로 18초 불꽃놀이를 직접 그립니다.
  · 0.0~3.5초   : 불꽃 1발이 꼬리를 남기며 하늘로 상승
  · 3.5초       : 섬광 + 금빛 국화형 불꽃 폭발
  · 4.2~11.4초  : 붉은·파랑·보라·민트 별 모양 불꽃 + 흰빛 위성 불꽃
  · 9.1~18.0초  : 황금빛 버드나무 불꽃이 중력에 따라 우아하게 낙하
  · 내내        : 현수교·도시 야경·강물 수면 반사

실행 방법
  pip install numpy pillow
  python fireworks.py                  → 창이 열리고 불꽃놀이가 반복 재생 (ESC 종료)
  python fireworks.py --save out.gif   → GIF 영상으로 저장
  python fireworks.py --save out.mp4   → MP4 영상으로 저장 (opencv-python 있으면)
"""
import argparse
import math
import time

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

# ---------------------------------------------------------------- 무대 크기
W, H = 540, 566          # 화면 가로·세로 (16:9.4 남짓한 세로형)
WATER_Y0, WATER_Y1 = 494, H   # 강물 수면 구간
DUR = 18.0               # 쇼 한 사이클 길이(초)
BREAK = 3.5              # 대형 국화 불꽃이 터지는 시각
CX, CY = 270.0, 257.0    # 폭발 중심 좌표
FPS = 30                 # 창 재생 목표 프레임레이트


def _c(r, g, b):
    return np.array([r, g, b], np.float32) / 255.0


# ---------------------------------------------------------------- 색 팔레트
GOLD1 = _c(255, 215, 122)   # #ffd77a
GOLD2 = _c(255, 184, 77)    # #ffb84d
CREAM = _c(255, 243, 196)   # #fff3c4
WHITE = _c(255, 255, 255)
SILVER = _c(219, 230, 255)  # #dbe6ff
EMBER = _c(242, 133, 51)    # 잿불 주황
CORE = _c(255, 249, 231)    # 별 불꽃 중심의 크림화이트

RED1, RED2 = _c(255, 77, 109), _c(255, 107, 91)       # #ff4d6d, #ff6b5b
BLUE1, BLUE2 = _c(77, 184, 255), _c(56, 228, 255)     # #4db8ff, #38e4ff
PURPLE, PURPLE_L = _c(199, 125, 255), _c(222, 168, 255)  # #c77dff
MINT, MINT_L = _c(94, 242, 184), _c(153, 251, 212)    # #5ef2b8
STAR_HUES = [(RED1, RED2), (BLUE1, BLUE2), (PURPLE, PURPLE_L), (MINT, MINT_L)]


# ---------------------------------------------------------------- 그리기 도구
def add_points(light, x, y, col, bright):
    """빛 입자 여러 개를 한 번에 더한다 (가산 합성). col: (N,3) 또는 (3,)"""
    x = np.asarray(x, np.float32)
    y = np.asarray(y, np.float32)
    b = np.broadcast_to(np.asarray(bright, np.float32), x.shape).ravel()
    x = x.ravel()
    y = y.ravel()
    col = np.asarray(col, np.float32)
    if col.ndim == 1:
        col = np.broadcast_to(col, (x.size, 3))
    else:
        col = col.reshape(-1, 3)
    ix = x.astype(np.int32)
    iy = y.astype(np.int32)
    m = (b > 0.004) & (ix >= 0) & (ix < W - 2) & (iy >= 0) & (iy < H - 1)
    if not np.any(m):
        return
    ix, iy, b, col = ix[m], iy[m], b[m], col[m]
    flat = light.reshape(-1, 3)
    idx = iy * W + ix
    # 1픽셀 점을 기본으로, 오른쪽 이웃에 옅게 (가는 입자 느낌)
    np.add.at(flat, idx, col * b[:, None])
    np.add.at(flat, idx + 1, col * (b[:, None] * 0.62))


def add_blob(light, cx, cy, sx, sy, col, strength):
    """가우시안 빛덩이 (섬광·글로우용)"""
    r = int(max(3, 3 * max(sx, sy)))
    x0, x1 = max(0, int(cx - r)), min(W, int(cx + r + 1))
    y0, y1 = max(0, int(cy - r)), min(H, int(cy + r + 1))
    if x1 <= x0 or y1 <= y0:
        return
    xs = np.arange(x0, x1, dtype=np.float32) - cx
    ys = np.arange(y0, y1, dtype=np.float32) - cy
    w = np.exp(-0.5 * (xs / sx) ** 2)[None, :] * np.exp(-0.5 * (ys / sy) ** 2)[:, None]
    light[y0:y1, x0:x1] += (w * strength)[:, :, None] * np.asarray(col, np.float32)


# ---------------------------------------------------------------- 배경 (야경)
def build_background(seed=20261220):
    """밤하늘 · 별 · 도시 스카이라인 · 현수교 · 강물 잔물결을 한 번만 그려 둔다."""
    rng = np.random.default_rng(seed)
    bg = np.zeros((H, W, 3), np.float32)

    # 1) 하늘 그라데이션
    top, bot = _c(3, 5, 10), _c(8, 12, 21)
    ys = (np.linspace(0, 1, WATER_Y0, dtype=np.float32) ** 1.15)[:, None, None]
    bg[:WATER_Y0] = top + (bot - top) * ys

    # 2) 별빛
    star = Image.new("L", (W, H), 0)
    sd = ImageDraw.Draw(star)
    for _ in range(150):
        sx, sy = rng.uniform(0, W), rng.uniform(0, 440)
        b = int(255 * rng.uniform(0.10, 0.34))
        r = 1 if rng.random() < 0.85 else 2
        sd.ellipse((sx - r, sy - r, sx + r, sy + r), fill=b)
    sarr = np.asarray(star, np.float32) / 255.0
    bg += np.stack([sarr * 0.86, sarr * 0.92, sarr * 1.0], axis=2) * 0.8

    # 3) 도시 스카이라인 + 창문 불빛 + 항공장애등
    buildings = [
        (16, 7, 462, True), (29, 7, 462, True), (50, 10, 442, True),
        (207, 13, 452, True), (366, 11, 450, True), (531, 9, 443, True),
        (431, 8, 457, True),
    ]
    x = 0
    while x < W:
        w = int(rng.integers(4, 12))
        if rng.random() < 0.72:
            buildings.append((x, min(W - 1, x + w), int(rng.integers(459, 486)), False))
        x += w + int(rng.integers(1, 7))

    lights = np.zeros((H, W, 3), np.float32)
    for (bx0, bx1, btop, bc) in buildings:
        bg[btop:WATER_Y0, bx0:bx1] = _c(5, 7, 11)
        bw = bx1 - bx0
        cols = max(1, bw // 3)
        for c in range(cols):
            wx = bx0 + 1 + int((bw - 2) * (c + 0.5) / cols)
            wy = btop + 3
            while wy < WATER_Y0 - 2:
                if rng.random() < 0.48:
                    col = [(255, 214, 140), (220, 232, 255), (130, 180, 230), (255, 165, 80)][int(rng.integers(0, 4))]
                    lights[wy, wx] += _c(*col) * rng.uniform(0.16, 0.55) * (0.55 if bc else 1.0)
                wy += 4
    for (cx_, _w, top_, bc) in buildings:
        if bc:  # 빨간 항공장애등
            add_blob(lights, cx_ + 0.0, top_ - 2.5, 2.6, 2.6, _c(255, 70, 45), 0.95)
            lights[int(top_ - 2), int(cx_)] += _c(255, 190, 150) * 1.2

    # 4) 현수교 (데크 · 주탑 · 사선 케이블 · 데크 조명)
    deck_y = 493
    xs = np.arange(W)
    pat = ((xs + 2) % 8) < 6
    for dy in range(0, 2):
        wd = 0.78 if dy == 1 else 0.40
        lights[deck_y + dy, pat] += _c(92, 128, 168) * (wd * (0.84 + 0.10 * np.sin(xs[pat] * 0.22)))[:, None]

    cab = _c(112, 148, 190)
    mast = _c(130, 166, 210)

    def dotted_line(x0, y0, x1, y1, col, bright, dash=3, gap=1, phase=0):
        n = int(math.hypot(x1 - x0, y1 - y0))
        for i in range(n):
            if (i + phase) % (dash + gap) >= dash:
                continue
            u = i / max(1, n - 1)
            xx = int(round(x0 + (x1 - x0) * u))
            yy = int(round(y0 + (y1 - y0) * u))
            if 0 <= xx < W - 1 and 0 <= yy < WATER_Y0 - 1:
                v = bright * (1.0 - 0.30 * u)
                lights[yy, xx] += col * v
                lights[yy, xx + 1] += col * v * 0.86

    for (tx, apex, span_l, span_r) in [(92, 432.0, 60, 85), (455, 440.0, 81, 75)]:
        for rdx in (-1, 1):  # 주탑 기둥
            xx = tx + rdx
            for yy in range(int(apex) + 4, deck_y + 1):
                lights[yy, xx] += mast * (0.82 * (0.86 + 0.14 * math.sin(yy * 1.8)))
                lights[yy, xx + 1] += mast * 0.42
        for yy in range(int(apex) + 6, deck_y, 5):  # 주탑 가로보
            lights[yy, tx - 1:tx + 3] += mast * 0.24
        for side, span in ((0, span_l), (1, span_r)):
            for i in range(10):  # 사선 케이블 10줄씩
                f = (i + 1) / 10.0
                ex = tx - span * f if side == 0 else tx + span * f
                sx0 = tx - 1 if side == 0 else tx + 2
                dotted_line(sx0, apex + 5 + i, ex, deck_y - 1, cab,
                            bright=0.80 - 0.22 * f + 0.06 * rng.random(), phase=(i * 3) % 6)

    dl = np.zeros((H, W, 3), np.float32)  # 데크 조명 (작은 흰 점 + 은은한 번짐)
    xx = 14.0
    while xx < W:
        ix = int(xx)
        dl[deck_y - 2:deck_y + 1, ix - 1:ix + 2] += _c(238, 245, 255) * 0.85
        xx += 21.0 + rng.uniform(-2.5, 2.5)
    lights += dl + np.asarray(
        Image.fromarray(np.clip(dl * 255, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.6)),
        np.float32) / 255.0 * 0.9

    # 배경 불빛 살짝 번지게
    g = np.asarray(Image.fromarray(np.clip(lights * 255, 0, 255).astype(np.uint8)).filter(
        ImageFilter.GaussianBlur(0.55)), np.float32) / 255.0
    bg[:WATER_Y0] += g[:WATER_Y0] * 1.05 + lights[:WATER_Y0] * 0.35
    bg = np.clip(bg, 0, 1)

    # 5) 강물 바탕 + 반짝이는 수면 잔물결 3겹
    for y in range(WATER_Y0, WATER_Y1):
        k = (y - WATER_Y0) / max(1, WATER_Y1 - WATER_Y0 - 1)
        bg[y] = _c(5, 8, 15) * (1 - k) + _c(3, 5, 10) * k

    wrows = WATER_Y1 - WATER_Y0
    wlayers = [np.zeros((wrows, W, 3), np.float32) for _ in range(3)]
    pal = [(_c(150, 178, 212), 0.46), (_c(226, 214, 190), 0.26),
           (_c(236, 178, 100), 0.14), (_c(242, 246, 252), 0.14)]
    yy = 1.0
    while yy < wrows - 1:
        row = int(yy)
        k = row / wrows
        fall = 0.95 * math.exp(-k * 1.25) + 0.18
        dens = 0.95 * math.exp(-k * 0.9) + 0.42
        x0 = rng.uniform(-15, 0)
        while x0 < W:
            seg = int(rng.integers(3, 8))
            gap = int(rng.integers(1, 5))
            if rng.random() < dens:
                layer = int(rng.integers(0, 3))
                pr, acc, col = rng.random(), 0.0, pal[0][0]
                for pc, pw in pal:
                    acc += pw
                    if pr <= acc:
                        col = pc
                        break
                b = rng.uniform(0.30, 1.05) * fall
                a0 = int(max(0, min(W - 1, x0)))
                a1 = int(max(0, min(W, x0 + seg)))
                if a1 > a0:
                    wlayers[layer][row, a0:a1] += col * b
            x0 += seg + gap
        yy += 1.9
    for i in range(3):
        wlayers[i] = wlayers[i] * 1.15

    return bg, wlayers


# ---------------------------------------------------------------- 불꽃 시뮬레이션
class Fireworks:
    """입자들의 궤적을 미리 계산해 두고, 시각 t의 빛을 그려 내는 클래스."""

    def __init__(self, seed=5150):
        rng = np.random.default_rng(seed)

        # ---- ① 대형 금빛 국화 (chrysanthemum) ----
        n = 2200
        th = rng.uniform(0, 2 * np.pi, n)
        r_inf = 203.0 * rng.random(n) ** 0.66
        k = 0.85 + rng.uniform(-0.08, 0.08, n)
        v0 = r_inf * k
        self.c_vx = (v0 * np.cos(th)).astype(np.float32)
        self.c_vy = (v0 * np.sin(th)).astype(np.float32)
        self.c_k = k.astype(np.float32)
        self.c_g = 13.5
        self.c_ph = rng.uniform(0, 6.28, n).astype(np.float32)
        self.c_b0 = (rng.uniform(0.55, 1.0, n) * (1 + 0.18 * (1 - np.clip(r_inf / 203.0, 0, 1)))).astype(np.float32)
        cols = []
        for _ in range(n):
            p = rng.random()
            cols.append(GOLD1 if p < 0.42 else GOLD2 if p < 0.66 else CREAM if p < 0.80 else WHITE if p < 0.93 else SILVER)
        self.c_col = np.array(cols, np.float32)
        self.c_jit = rng.uniform(0.0, 0.05, n).astype(np.float32)

        # ---- ② 컬러 별 모양 불꽃 (petal 5장 + 짧은 petal 5장 + 십자/X 반짝임) ----
        nt = 24
        t_a = 4.26 + np.arange(10) * 0.235
        t_b = 6.72 + np.arange(14) * ((11.44 - 6.72) / 13.0)
        tt = np.concatenate([t_a, t_b]) + rng.uniform(-0.06, 0.06, nt)
        tt[0], tt[-1] = 4.26, 11.44
        self.t_t = np.sort(tt).astype(np.float32)
        self.t_n = nt
        perm = rng.permutation(nt)
        phi = perm * 2.39996323 + 0.55 + rng.uniform(-0.16, 0.16, nt)
        rad = 34.0 + 143.0 * np.sqrt((perm + 0.45) / nt)
        self.t_x = (CX + rad * np.cos(phi)).astype(np.float32)
        self.t_y = (CY - 4 + 0.86 * rad * np.sin(phi)).astype(np.float32)
        hues = [0, 1, 2, 0, 1, 3, 0, 1, 0, 2, 1, 3, 0, 1, 0, 2, 1, 3, 0, 1, 2, 0, 1, 3]
        self.t_c1 = np.array([STAR_HUES[h][0] for h in hues], np.float32)
        self.t_c2 = np.array([STAR_HUES[h][1] for h in hues], np.float32)
        rot = -np.pi / 2 + rng.uniform(-0.34, 0.34, nt)
        ang = np.zeros((nt, 10), np.float32)
        for i in range(5):
            ang[:, i] = rot + i * 2 * np.pi / 5
            ang[:, 5 + i] = rot + (i + 0.5) * 2 * np.pi / 5
        self.t_ang = ang
        l_long = rng.uniform(58.0, 79.0, nt)
        l_sc = 1.0 + 0.13 * (1.0 - (self.t_t - self.t_t[0]) / (self.t_t[-1] - self.t_t[0]))
        self.t_L = np.zeros((nt, 10), np.float32)
        for i in range(5):
            self.t_L[:, i] = l_long * l_sc * rng.uniform(0.90, 1.10, nt)
            self.t_L[:, 5 + i] = l_long * l_sc * rng.uniform(0.42, 0.50, nt)
        self.t_k = rng.uniform(3.0, 3.9, (nt, 10)).astype(np.float32)
        self.t_life = rng.uniform(3.1, 3.75, nt).astype(np.float32)
        self.t_ph = rng.uniform(0, 6.28, (nt, 10)).astype(np.float32)
        self.te_ang = rng.uniform(0, 2 * np.pi, (nt, 18)).astype(np.float32)
        self.te_v = rng.uniform(9, 46, (nt, 18)).astype(np.float32)
        self.te_k = rng.uniform(1.05, 1.6, (nt, 18)).astype(np.float32)
        self.te_ph = rng.uniform(0, 6.28, (nt, 18)).astype(np.float32)
        self.te_b0 = rng.uniform(0.6, 1.1, (nt, 18)).astype(np.float32)
        self.te_white = (np.arange(18) % 5 == 0)

        # ---- ③ 흰빛 위성 불꽃 (작은 십자 반짝임) ----
        ns = 28
        delays = 4.80 + (np.arange(ns) + rng.uniform(-0.35, 0.35, ns)) * 0.235
        self.s_t = np.sort(np.clip(delays, 4.8, 11.3)).astype(np.float32)
        self.s_n = ns
        sp = rng.uniform(0, 2 * np.pi, ns)
        sr = 15.0 + 155.0 * np.sqrt(rng.random(ns))
        self.s_x = (CX + sr * np.cos(sp)).astype(np.float32)
        self.s_y = (CY - 5 + 0.86 * sr * np.sin(sp)).astype(np.float32)
        self.ray_ang = np.zeros((ns, 8), np.float32)
        self.ray_len = np.zeros((ns, 8), np.float32)
        for i in range(ns):
            base = rng.uniform(0, 2 * np.pi)
            self.ray_ang[i] = base + np.arange(8) * (2 * np.pi / 8) + rng.uniform(-0.1, 0.1, 8)
            self.ray_len[i] = rng.uniform(8.0, 20.0, 8)

        # ---- ④ 황금빛 버드나무 (willow) ----
        nb = 170
        tb = 9.15 + 3.35 * rng.random(nb) ** 0.80
        self.b_t = np.sort(tb).astype(np.float32)
        ba = rng.uniform(np.radians(10), np.radians(170), nb)
        n_rim = int(nb * 0.45)
        sc = np.concatenate([0.92 + 0.14 * rng.random(n_rim),
                             0.30 + 0.62 * np.sqrt(rng.random(nb - n_rim))])
        self.b_x0 = (CX + 209.0 * np.cos(ba) * sc).astype(np.float32)
        self.b_y0 = (CY - 181.0 * np.sin(ba) * sc + 4).astype(np.float32)
        self.b_vx = (np.cos(ba) * rng.uniform(-3, 3, nb)).astype(np.float32)
        self.b_vy = rng.uniform(-21, -6, nb).astype(np.float32)
        self.b_kx, self.b_ky, self.b_g, self.b_fade = 1.5, 0.85, 37.0, 3.55

        # ---- ⑤ 자유롭게 반짝이는 흰 별 (후반부) ----
        nf = 84
        n_low = int(nf * 0.72)
        fa = rng.uniform(0, 2 * np.pi, n_low)
        fr = 20 + 165 * np.sqrt(rng.random(n_low))
        fx = CX + fr * np.cos(fa)
        fy = CY + 45 + fr * 0.62 * (0.35 + 0.65 * rng.random(n_low)) + 0.25 * fr * np.sin(fa)
        fa2 = rng.uniform(0, 2 * np.pi, nf - n_low)
        fr2 = 60 + 150 * np.sqrt(rng.random(nf - n_low))
        fx2 = CX + fr2 * np.cos(fa2)
        fy2 = CY + 0.85 * fr2 * np.sin(fa2)
        self.f_x = np.concatenate([fx, fx2]).astype(np.float32)
        self.f_y = np.concatenate([fy, fy2]).astype(np.float32)
        self.f_t0 = (8.7 + 8.3 * rng.random(nf)).astype(np.float32)
        self.f_per = rng.uniform(0.75, 1.7, nf).astype(np.float32)
        self.f_b0 = rng.uniform(1.0, 1.7, nf).astype(np.float32)

        self.fl_ang = rng.uniform(0, 2 * np.pi, 36).astype(np.float32)

    # ------------------------------------------------------------ 도화선 (0~3.5초)
    def _fuse_pos(self, t):
        u = min(max(t / BREAK, 0.0), 1.0)
        y = 494.0 - (494.0 - CY) * u ** 1.9
        x = CX + 1.1 * math.sin(t * 4.1) + 0.5 * math.sin(t * 9.3 + 0.7)
        return x, y

    def _draw_fuse(self, L, t):
        if t >= BREAK:
            a = np.linspace(0.0, 0.85, 26, dtype=np.float32)
            tt = t - a
            ok = tt > 0
            a, tt = a[ok], tt[ok]
            u = np.clip(tt / BREAK, 0, 1)
            x = CX + 1.1 * np.sin(tt * 4.1) + 0.5 * np.sin(tt * 9.3 + 0.7)
            y = 494.0 - (494.0 - CY) * u ** 1.9
            b = (1 - a / 0.85) ** 1.1
            col = np.where((a / 0.85)[:, None] < 0.35, CREAM, np.where((a / 0.85)[:, None] < 0.7, GOLD1, EMBER))
            add_points(L, x, y, col, b * 0.9)
            return
        flick = 0.88 + 0.12 * math.sin(t * 43.0)
        a = np.linspace(0.0, 0.9, 44, dtype=np.float32)
        tt = t - a
        ok = tt > 0
        a, tt = a[ok], tt[ok]
        u = np.clip(tt / BREAK, 0, 1)
        x = CX + 1.1 * np.sin(tt * 4.1) + 0.5 * np.sin(tt * 9.3 + 0.7)
        y = 494.0 - (494.0 - CY) * u ** 1.9
        f = a / 0.9
        b = (1 - f) ** 1.15 * 1.25
        col = np.where(f[:, None] < 0.25, CREAM,
                       np.where(f[:, None] < 0.55, GOLD1, np.where(f[:, None] < 0.8, GOLD2, EMBER)))
        add_points(L, x, y, col, b * flick * 1.35)
        hx, hy = self._fuse_pos(t)
        add_blob(L, hx, hy, 3.0, 7.0, CREAM, 0.75 * flick)
        add_blob(L, hx, hy, 7.0, 17.0, GOLD1, 0.22 * flick)
        add_points(L, [hx], [hy], CORE, 1.8)

    # ------------------------------------------------------------ 금빛 국화
    def _draw_chrys(self, L, age):
        if age < 1.1:  # 터지는 순간의 섬광
            i_f = 3.0 * math.exp(-age / 0.06) + 0.45 * math.exp(-age / 0.17)
            sig = 8.0 + 120.0 * age
            add_blob(L, CX, CY, sig, sig, _c(255, 246, 224), i_f)
            if age < 0.40:  # 초기 별 모양 스파이크
                e = math.exp(-age / 0.075)
                Lr = 20.0 + 70.0 * (1 - math.exp(-age * 16))
                rr = np.linspace(2, Lr, 10)
                px = CX + np.cos(self.fl_ang)[:, None] * rr[None, :]
                py = CY + np.sin(self.fl_ang)[:, None] * rr[None, :]
                bb = np.ones((len(self.fl_ang), 1), np.float32) * (e * np.exp(-rr / (Lr * 0.8)))[None, :] * 1.3
                add_points(L, px, py, _c(255, 244, 216), bb)

        tau = (age - self.c_jit).astype(np.float32)
        m = tau > 0
        if not np.any(m):
            return
        tau, k = tau[m], self.c_k[m]
        vx0, vy0 = self.c_vx[m], self.c_vy[m]
        g = self.c_g
        base_b = self.c_b0[m]
        jit_ph = self.c_ph[m]
        base_col = self.c_col[m]
        for dtb, bmul in ((0.0, 1.0), (0.030, 0.85), (0.065, 0.66), (0.11, 0.46)):
            tq = tau - dtb
            ok = tq > 0.004
            if not np.any(ok):
                continue
            tq = tq[ok]
            kk = k[ok]
            e = np.exp(-kk * tq)
            dx = vx0[ok] / kk * (1 - e)
            dy = (vy0[ok] - g / kk) / kk * (1 - e) + (g / kk) * tq
            b = np.minimum(1.0, tq / 0.05) * np.exp(-np.maximum(0, tq - 2.3) / 3.3)
            b = b * base_b[ok] * 2.1 * (0.86 + 0.14 * np.sin(tq * 9.0 + jit_ph[ok])) * bmul
            fa = np.clip((tq - 2.5) / 8.0, 0, 1)[:, None] * 0.72
            col = base_col[ok] * (1 - fa) + EMBER * fa
            add_points(L, CX + dx, CY + dy, col, b)

    # ------------------------------------------------------------ 컬러 별 불꽃
    def _draw_stars(self, L, t):
        for i in range(self.t_n):
            dt = t - float(self.t_t[i])
            life = float(self.t_life[i])
            if dt < 0 or dt > life + 3.2:
                continue
            sx, sy = float(self.t_x[i]), float(self.t_y[i])
            c1, c2 = self.t_c1[i], self.t_c2[i]
            env = min(1.0, dt / 0.035)
            if dt > life - 0.75:
                env *= max(0.0, (life - dt) / 0.75)

            if dt < 0.40:  # 탄생 섬광 (크림화이트 코어)
                ii = 1.7 * math.exp(-dt / 0.05) + 0.22 * math.exp(-dt / 0.24)
                sg = 3.0 + 22.0 * dt
                add_blob(L, sx, sy, sg, sg, 0.8 * CORE + 0.2 * c1, ii)

            if 0.02 < dt < life:  # 방사형 꽃잎 궤적 + 꽃잎 끝 반짝임
                fade_a = 0.95
                na = 26
                a = np.linspace(max(0.004, dt - fade_a), dt, na, dtype=np.float32)
                a = a[a > 0.002]
                te = dt - a
                ang = self.t_ang[i][:, None]
                k = self.t_k[i][:, None]
                Lp = self.t_L[i][:, None]
                r = Lp * (1.0 - np.exp(-k * te[None, :]))
                px = sx + np.cos(ang) * r
                py = sy + np.sin(ang) * r
                u = np.clip(a / fade_a, 0.0, 1.0)
                b = np.clip(1.0 - u, 0.0, 1.0) ** 0.72 * (0.80 + 0.20 * np.sin(a * 23.0 + self.t_ph[i][:, None]))
                b = b * env * 2.6
                base = np.empty((10, 1, 3), np.float32)
                base[:5] = c1
                base[5:] = c2
                wh = np.exp(-a / 0.038)[None, :, None] * 0.28
                col = base * (1 - wh) + CORE[None, None, :] * wh
                add_points(L, px, py, col, b * 1.15)
                # 꽃잎 끝 별 반짝임
                rh = self.t_L[i] * (1.0 - np.exp(-self.t_k[i] * dt))
                hx = sx + np.cos(self.t_ang[i]) * rh
                hy = sy + np.sin(self.t_ang[i]) * rh
                hb = env * (1.35 * math.exp(-dt / 1.05) + 0.28) * (0.82 + 0.18 * np.sin(t * 17.0 + self.t_ph[i] * 3.0))
                hcol = np.empty((10, 3), np.float32)
                hcol[:5] = c1 * 0.76 + CORE * 0.24
                hcol[5:] = c2 * 0.76 + CORE * 0.24
                add_points(L, hx, hy, hcol, hb * 2.1)

            if dt < life + 0.55:  # 중심 크림화이트 십자(＋)·X자(×) 별
                tw = 0.86 + 0.14 * math.sin(dt * 16.0 + 1.3)
                tail = 1.0 if dt < life - 0.55 else max(0.0, (life + 0.55 - dt) / 1.1)
                bs = (1.5 * math.exp(-dt / 0.34) + 0.6 * math.exp(-dt / 1.45)) * tw * tail
                if bs > 0.025:
                    rad = (3.0 + 16.0 * min(1.0, dt / 0.14)) * (0.55 + 0.45 * math.exp(-dt / 1.6))
                    rr = rad * np.array([0.28, 0.45, 0.62, 0.78, 0.9, 1.0], np.float32)
                    aa = np.arange(8, dtype=np.float32) * (np.pi / 4.0) + (0.35 if i % 2 else 0.0)
                    px = sx + np.cos(aa)[:, None] * rr[None, :]
                    py = sy + np.sin(aa)[:, None] * rr[None, :]
                    w = np.array([1.0, 0.86, 0.70, 0.54, 0.38, 0.25], np.float32)
                    add_points(L, px, py, CORE, bs * w[None, :] * 1.5)
                    add_blob(L, sx, sy, 5.0 + 4.0 * dt, 5.0 + 4.0 * dt, CORE, 0.55 * bs)

            if dt > 0.0:  # 별에서 흘러나온 컬러 반짝이
                kk, v0, ang_e = self.te_k[i], self.te_v[i], self.te_ang[i]
                vx0, vy0 = np.cos(ang_e) * v0, np.sin(ang_e) * v0
                ge = 8.0
                e = np.exp(-kk * dt)
                ex = sx + vx0 / kk * (1 - e)
                ey = sy + (vy0 - ge / kk) / kk * (1 - e) + (ge / kk) * dt
                eb = 0.95 * np.exp(-dt / 2.9) * self.te_b0[i] * min(1.0, dt / 0.05)
                eb = eb * (0.55 + 0.45 * np.sin(2 * np.pi * 1.9 * t + self.te_ph[i]))
                if dt > life - 0.6:
                    eb = eb * max(0.0, (life + 0.4 - dt) / 1.0)
                ecol = np.where(self.te_white[:, None], CORE[None, :],
                                ((c2 if i % 3 != 0 else c1) * np.ones((18, 3), np.float32)))
                add_points(L, ex, ey, ecol, eb * 2.3)

    # ------------------------------------------------------------ 흰빛 위성 불꽃
    def _draw_satellites(self, L, t):
        for i in range(self.s_n):
            dt = t - float(self.s_t[i])
            if dt < 0 or dt > 5.0:
                continue
            sx, sy = float(self.s_x[i]), float(self.s_y[i])
            if dt < 0.35:
                ii = 1.5 * math.exp(-dt / 0.05) + 0.18 * math.exp(-dt / 0.22)
                sg = 2.5 + 20 * dt
                add_blob(L, sx, sy, sg, sg, CREAM, ii)
            lr = self.ray_len[i] * (1.0 - math.exp(-dt * 4.2))
            br = min(1.0, dt / 0.035) * math.exp(-dt / 1.55)
            if br > 0.02:
                rr = np.linspace(1.2, 1.0, 5, dtype=np.float32) * lr.max()
                px = sx + np.cos(self.ray_ang[i])[:, None] * rr[None, :]
                py = sy + np.sin(self.ray_ang[i])[:, None] * rr[None, :]
                m = rr[None, :] <= lr[:, None]
                fb = (1 - dt / 1.6) if dt < 1.6 else 0.0
                col = WHITE * (1 - fb) + GOLD1 * fb
                w = np.exp(-rr / (lr.max() * 0.78 + 1e-3)) * np.array([1.0, 0.9, 0.75, 0.6, 0.42], np.float32)
                add_points(L, px[m], py[m], col, (br * 1.35) * np.broadcast_to(w[None, :], px.shape)[m])
                tw = 0.7 + 0.3 * math.sin(t * 21.0 + i)
                add_points(L, [sx], [sy], CORE, 1.5 * br * tw + 0.4 * math.exp(-dt / 1.2))

    # ------------------------------------------------------------ 버드나무 낙하
    def _draw_willow(self, L, t):
        age = t - self.b_t
        m = age > 0
        if not np.any(m):
            return
        age = age[m]
        x0, y0 = self.b_x0[m], self.b_y0[m]
        vx0, vy0 = self.b_vx[m], self.b_vy[m]
        kx, ky, g, fade = self.b_kx, self.b_ky, self.b_g, self.b_fade
        nk = 30
        u = np.linspace(0.0, 1.0, nk, dtype=np.float32)[None, :]        # (1, K)
        span = np.minimum(age, fade)[:, None]                          # (N, 1)
        a = u * span                                                   # 흘러간 시간
        te = age[:, None] - a                                          # 방출 시점의 나이
        te = np.maximum(te, 0.0)
        ex = x0[:, None] + vx0[:, None] / kx * (1 - np.exp(-kx * te))
        ey = y0[:, None] + (vy0[:, None] - g / ky) / ky * (1 - np.exp(-ky * te)) + (g / ky) * te
        un = a / fade
        b = (1 - np.clip(un, 0, 1)) ** 0.78
        # 시간에 따라 흰빛 → 크림 → 금빛 → 잿불 (0~1.15 / 1.15~2.05 / 2.05~2.85 / 2.85~)
        f1 = np.clip(a / 1.15, 0, 1)[..., None]
        f2 = np.clip((a - 1.15) / 0.9, 0, 1)[..., None]
        f3 = np.clip((a - 2.05) / 0.8, 0, 1)[..., None]
        f4 = np.clip((a - 2.85) / 0.7, 0, 1)[..., None]
        col = WHITE * (1 - f1) + CREAM * f1
        col = col * (1 - f2) + GOLD1 * f2
        col = col * (1 - f3) + GOLD2 * f3
        col = col * (1 - f4) + EMBER * f4
        boost = 1.5 - 0.2 * f2 - 0.3 * f3 - 0.25 * f4
        b = b * boost[..., 0]
        add_points(L, ex, ey, col, b * 0.78)
        # 흔들리는 보조 실 한 가닥
        jx = (((np.arange(age.size)[:, None] * 7 + np.arange(nk)[None, :] * 3) % 5) - 2) * 0.45
        sm = ((np.arange(nk)[None, :] + np.arange(age.size)[:, None] * 3) % 6 == 0) & (a < 2.9)
        add_points(L, (ex + jx)[sm], (ey + 1.6)[sm], col[sm], (b * 0.28)[sm])
        # 가지 끝 밝은 점
        hx = x0 + vx0 / kx * (1 - np.exp(-kx * age))
        hy = y0 + (vy0 - g / ky) / ky * (1 - np.exp(-ky * age)) + (g / ky) * age
        hb = np.where(age < 2.2, 1.0, np.exp(-(age - 2.2) / 3.0)) * np.minimum(1.0, age / 0.05)
        add_points(L, hx, hy, CORE, hb * 0.75)
        # 가지 끝에 피는 작은 반짝임
        st = age > 0.35
        if np.any(st):
            spb = (0.5 + 0.5 * np.sin(t * 13.0 + np.arange(age.size) * 1.7)) ** 2 * np.exp(-(age - 0.35) / 6.5)
            spb = np.where(st, spb, 0) * 1.05
            px = hx + 2.2 * np.cos(np.arange(age.size) * 2.4)[: age.size]
            py = hy + 2.2 * np.sin(np.arange(age.size) * 2.4)[: age.size]
            add_points(L, px, py, CORE, spb)
            add_points(L, px - 3.0, py, CORE, spb * 0.5)
            add_points(L, px + 3.0, py, CORE, spb * 0.5)
            add_points(L, px, py - 3.0, CORE, spb * 0.5)
            add_points(L, px, py + 3.0, CORE, spb * 0.5)

    # ------------------------------------------------------------ 자유 반짝임
    def _draw_twinkles(self, L, t):
        dt = t - self.f_t0
        m = dt > 0
        if not np.any(m):
            return
        cyc = dt[m] / self.f_per[m]
        ph = cyc - np.floor(cyc)
        ok = ph < 0.72
        if not np.any(ok):
            return
        idx = np.where(m)[0][ok]
        ph, cyc = ph[ok], cyc[ok]
        spb = self.f_b0[idx] * (1 - ph / 0.72) ** 0.9
        fx, fy = self.f_x[idx], self.f_y[idx]
        add_points(L, fx, fy, CORE, spb * 1.25)
        for dx, dy in ((-2.5, 0), (2.5, 0), (0, -2.5), (0, 2.5)):
            add_points(L, fx + dx, fy + dy, CORE, spb * 0.55)
        for dx, dy in ((-1.6, -1.6), (1.6, -1.6), (-1.6, 1.6), (1.6, 1.6)):
            add_points(L, fx + dx, fy + dy, CORE, spb * 0.3)

    # ------------------------------------------------------------ 한 프레임의 빛
    def light_at(self, t):
        L = np.zeros((H, W, 3), np.float32)
        if t < BREAK + 0.02:
            self._draw_fuse(L, t)
        age = t - BREAK
        if age >= 0:
            self._draw_chrys(L, age)
            self._draw_stars(L, t)
            self._draw_satellites(L, t)
            self._draw_willow(L, t)
            self._draw_twinkles(L, t)
        return L


# ---------------------------------------------------------------- 화면 합성
class Screen:
    """배경 + 불꽃 빛 + 블룸(빛 번짐) + 수면 반사를 합쳐 최종 프레임을 만든다."""

    def __init__(self):
        self.bg, self.water_layers = build_background()
        self.show = Fireworks()

    @staticmethod
    def _blur2d(a, sigma):
        r = max(1, int(3 * sigma))
        kern = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2).astype(np.float32)
        kern /= kern.sum()
        a = np.pad(a, ((r, r), (0, 0)), mode="edge")
        a = np.apply_along_axis(lambda m: np.convolve(m, kern, mode="valid"), 0, a)
        a = np.pad(a, ((0, 0), (r, r)), mode="edge")
        a = np.apply_along_axis(lambda m: np.convolve(m, kern, mode="valid"), 1, a)
        return a

    def _bloom(self, L):
        """작은 점 빛을 주변으로 번지게 하는 블룸(가우시안) 레이어 2겹"""
        out = np.zeros_like(L)
        for scale, radius, wgt in ((4, 1.8, 0.55), (12, 3.0, 0.42)):
            hs, ws = H // scale, W // scale
            small = L[: hs * scale, : ws * scale].reshape(hs, scale, ws, scale, 3).mean(axis=(1, 3))
            for c in range(3):
                ch = Image.fromarray(np.ascontiguousarray(self._blur2d(small[:, :, c], radius)))
                ch = ch.resize((W, H), Image.BICUBIC)
                out[:, :, c] += np.asarray(ch, np.float32) * wgt
        return out

    def _reflection(self, L, t):
        """강물에 비치는 불꽃 반사: 위아래 뒤집고 가로로 번지게 + 물결 흔들림"""
        wh = WATER_Y1 - WATER_Y0
        k = np.arange(wh, dtype=np.float32)
        src = np.clip(WATER_Y0 - 4 - k * 1.75, 0, WATER_Y0 - 1).astype(np.int32)
        base = L[src]                                    # (wh, W, 3)
        blur = np.zeros_like(base)
        for dx, wgt in ((-7, 0.35), (-4, 0.6), (-2, 0.85), (0, 1.0), (2, 0.85), (4, 0.6), (7, 0.35)):
            blur += np.roll(base, dx, axis=1) * wgt
        blur /= 4.6
        # 수평 물결: 행마다 좌우로 살짝 흔들고, 반짝임 마스크를 곱한다
        out = np.zeros_like(blur)
        for r in range(wh):
            sh = int(round(1.6 * math.sin(t * 2.4 + r * 0.55) + 0.9 * math.sin(t * 3.9 + r * 1.4)))
            row = np.roll(blur[r], sh, axis=0)
            out[r] = row * (0.42 + 0.34 * (0.5 + 0.5 * math.sin(r * 0.85 + t * 5.0)))
        fall = (0.95 * np.exp(-k / wh * 1.3) + 0.15)[:, None, None]
        return out * fall * 1.5

    def frame(self, t):
        t = t % DUR
        L = self.show.light_at(t)
        # 쇼 마지막 0.7초는 서서히 어두워지며 다음 사이클로 자연스럽게 이어진다
        fade = max(0.0, min(1.0, (DUR - t) / 0.7)) if t > DUR - 0.7 else 1.0
        if fade < 1.0:
            L *= fade
        glow = self._bloom(L)
        refl = self._reflection(L + glow * 0.6, t)
        fb = self.bg.copy()
        fb[:WATER_Y0] += L[:WATER_Y0] + glow[:WATER_Y0] * 1.0
        # 수면 잔물결 3겹 반짝임
        wl = self.water_layers
        for i, sp in enumerate((1.9, 2.6, 3.3)):
            tw = 0.62 + 0.38 * np.sin(t * sp + i * 2.1)
            fb[WATER_Y0:WATER_Y1] += wl[i] * (1.05 * tw + 0.55)
        fb[WATER_Y0:WATER_Y1] += refl
        out = 1.0 - np.exp(-fb * 1.18)          # 부드럽게 밝기 압축 (필름 톤맵)
        out = np.clip(out, 0, 1)
        gray = out.mean(axis=2, keepdims=True)
        out = np.clip(gray + (out - gray) * 1.12, 0, 1)   # 색을 살짝 진하게
        return (out * 255.0 + 0.5).astype(np.uint8)


# ---------------------------------------------------------------- 실행 모드
def play_window(screen):
    """PC 창에서 실시간 재생. ESC 또는 Q로 종료, SPACE로 일시정지."""
    try:
        import tkinter as tk
        from PIL import ImageTk
    except Exception:
        print("tkinter 창을 열 수 없는 환경이에요.")
        print("→ python fireworks.py --save out.gif 로 영상 파일을 만들어 보세요!")
        return

    root = tk.Tk()
    root.title("fireworks.py — 파이썬 불꽃놀이 🎆 (ESC 종료)")
    root.configure(bg="black")
    root.resizable(False, False)
    label = tk.Label(root, bg="black", bd=0)
    label.pack()
    state = {"t": 0.0, "last": time.perf_counter(), "paused": False, "photo": None}

    def on_key(e):
        if e.keysym.lower() in ("escape", "q"):
            root.destroy()
        elif e.keysym == "space":
            state["paused"] = not state["paused"]

    def tick():
        now = time.perf_counter()
        dt = now - state["last"]
        state["last"] = now
        if not state["paused"]:
            state["t"] += min(dt, 0.1)
        img = Image.fromarray(screen.frame(state["t"]))
        photo = ImageTk.PhotoImage(img)
        label.configure(image=photo)
        state["photo"] = photo  # 참조 유지(가비지 컬렉션 방지)
        root.after(1, tick)

    root.bind("<Key>", on_key)
    root.after(0, tick)
    root.mainloop()


def save_video(screen, path, fps=12, out_w=320):
    """영상 파일로 저장. .mp4는 opencv-python이 있을 때, .gif는 Pillow만으로 저장."""
    out_h = int(round(out_w * H / W / 2) * 2)
    n = int(DUR * fps)
    frames = []
    print(f"{DUR:.0f}초 · {fps}fps · {out_w}×{out_h} → {path}  (약 {n}프레임, 잠시만요...)")
    for i in range(n):
        arr = screen.frame(i / fps)
        im = Image.fromarray(arr).resize((out_w, out_h), Image.LANCZOS)
        frames.append(im)
        if i % 15 == 0:
            print(f"  {i + 1}/{n} 프레임")
    if path.lower().endswith(".mp4"):
        try:
            import cv2
        except Exception:
            print("MP4 저장에는 opencv-python이 필요해요:  pip install opencv-python")
            print("→ 또는 python fireworks.py --save out.gif 로 GIF를 저장하세요.")
            return
        vw = cv2.VideoWriter(path, cv2.VideoWriter_fourcc(*"mp4v"), fps, (out_w, out_h))
        for im in frames:
            vw.write(cv2.cvtColor(np.asarray(im), cv2.COLOR_RGB2BGR))
        vw.release()
    else:
        frames[0].save(path, save_all=True, append_images=frames[1:], duration=int(1000 / fps),
                       loop=0, optimize=True)
    print("저장 완료:", path)


def main():
    ap = argparse.ArgumentParser(description="파이썬으로 그리는 밤하늘 불꽃놀이")
    ap.add_argument("--save", metavar="파일경로", help="영상으로 저장 (예: out.gif 또는 out.mp4)")
    ap.add_argument("--fps", type=int, default=12, help="저장 영상의 초당 프레임 수 (기본 12)")
    ap.add_argument("--width", type=int, default=320, help="저장 영상의 가로 크기 (기본 320)")
    args = ap.parse_args()

    print("[fireworks] 불꽃놀이 준비 중...")
    screen = Screen()
    if args.save:
        save_video(screen, args.save, fps=args.fps, out_w=args.width)
    else:
        print("창이 열리면 불꽃놀이가 반복 재생돼요. ESC를 누르면 종료합니다.")
        play_window(screen)


if __name__ == "__main__":
    main()
