// 캔버스 그림 (포스터, 게시판, 가게 정면, 땅)
'use strict';

/* ---------- 스케치 도구 (캔버스 연필) ---------- */
// ws: 굵기 배율 (하프톤을 거쳐도 남도록 잉크를 굵게)
function pencil(o, seed, ws = 1) {
    const r = rng(seed);
    const j = a => (r() - 0.5) * a;

    const pen = {
        r,
        line(x1, y1, x2, y2, { w = 2.2, passes = 2, jit = 2.2, alpha = 0.85, color = INK } = {}) {
            w *= ws;
            o.save();
            o.strokeStyle = color;
            o.lineCap = 'round';
            const dx = x2 - x1;
            const dy = y2 - y1;
            const len = Math.hypot(dx, dy) || 1;
            const ux = dx / len;
            const uy = dy / len;

            for (let p = 0; p < passes; p++) {
                o.globalAlpha = alpha * (0.55 + r() * 0.45);
                o.lineWidth = w * (0.6 + r() * 0.7);
                const over = 1 + r() * 4;
                const ax = x1 - ux * over + j(jit);
                const ay = y1 - uy * over + j(jit);
                const bx = x2 + ux * over + j(jit);
                const by = y2 + uy * over + j(jit);
                const bend = Math.min(len * 0.02, 4) + jit;
                o.beginPath();
                o.moveTo(ax, ay);
                o.quadraticCurveTo((ax + bx) / 2 - uy * j(bend * 2), (ay + by) / 2 + ux * j(bend * 2), bx, by);
                o.stroke();
            }

            o.restore();
        },
        rect(x, y, w, h, opt) {
            pen.line(x, y, x + w, y, opt);
            pen.line(x + w, y, x + w, y + h, opt);
            pen.line(x + w, y + h, x, y + h, opt);
            pen.line(x, y + h, x, y, opt);
        },
        hatch(x, y, w, h, { gap = 9, alpha = 0.45, lw = 1.2, cross = false, slope = 0.75 } = {}) {
            o.save();
            o.beginPath();
            o.rect(x, y, w, h);
            o.clip();
            const opt = { w: lw, passes: 1, jit: 1.2, alpha };

            for (let t = -h * slope; t < w; t += gap * (0.8 + r() * 0.4)) {
                pen.line(x + t, y + h, x + t + h * slope, y, opt);
            }

            if (cross) {
                for (let t = 0; t < w + h * slope; t += gap * (0.8 + r() * 0.4)) {
                    pen.line(x + t, y + h, x + t - h * slope, y, opt);
                }
            }

            o.restore();
        },
        bars(x, y, w, h, lh = 14, alpha = 0.45) {
            o.save();
            o.fillStyle = INK;
            o.globalAlpha = alpha;

            for (let yy = y; yy < y + h - 4; yy += lh) {
                const ww = yy + lh * 2 > y + h || r() < 0.15 ? w * (0.3 + r() * 0.4) : w * (0.85 + r() * 0.15);
                o.fillRect(x, yy, ww, lh * 0.32);
            }

            o.restore();
        },
    };

    return pen;
}

function fitText(o, text, font, maxW, size) {
    o.font = font(size);
    const w = o.measureText(text).width;

    if (w > maxW) {
        o.font = font(size * maxW / w);
    }
}

// 같은 색 외곽선을 두른 텍스트: 8px 하프톤을 거쳐도 남을 만큼 굵게
function bold(o, s, x, y) {
    const m = /([\d.]+)px/.exec(o.font);
    const px = m ? parseFloat(m[1]) : 20;
    o.save();
    o.lineJoin = 'round';
    o.lineWidth = px * 0.1;
    o.strokeStyle = o.fillStyle;
    o.strokeText(s, x, y);
    o.restore();
    o.fillText(s, x, y);
}

const RYE = s => `${s}px Rye, Georgia, serif`;
const HANGUL = s => `${s}px "Black Han Sans", "Nanum Myeongjo", sans-serif`; // 굵은 획이라 하프톤을 거쳐도 남는다

function canvas(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    return c;
}

/* ---------- 그림 (직접 그린 그림으로 바꿀 임시 그림) ----------
   포스터 팔레트: 각 색은 거리 셰이더의 한 톤에 정확히 떨어진다
   (P_DARK → 어두움, P_MID → 중간, P_LIGHT → 황갈색), 그래서 포스터는 먼저 단색 형태로 읽힌다.
   잉크 선은 색이 이 중 두 톤 사이에 있을 때만 나타난다 (부드러운 가장자리 음영). */
const P_DARK = '#2b241c';
const P_MID = '#a89a80';
const P_LIGHT = '#fbf6ec';

/* 모자 쓴 머리와 어깨: 단색 실루엣, 얼굴은 가림 */
function portrait(o, fx, fy, fw, fh, p) {
    const cx = fx + fw / 2;
    o.save();
    o.beginPath();
    o.rect(fx, fy, fw, fh);
    o.clip();
    o.fillStyle = P_LIGHT;
    o.fillRect(fx, fy, fw, fh);
    const g = o.createLinearGradient(0, fy + fh * 0.5, 0, fy + fh); // 틀 아래쪽으로 갈수록 어둡게
    g.addColorStop(0, 'rgba(190,176,150,0)');
    g.addColorStop(1, 'rgba(190,176,150,1)');
    o.fillStyle = g;
    o.fillRect(fx, fy, fw, fh);

    o.fillStyle = P_DARK;

    // 어깨
    o.beginPath();
    o.ellipse(cx, fy + fh * 1.06, fw * 0.46, fh * 0.34, 0, 0, 7);
    o.fill();
    o.fillRect(cx - fw * 0.065, fy + fh * 0.56, fw * 0.13, fh * 0.2); // 목

    // 머리
    o.beginPath();
    o.ellipse(cx, fy + fh * 0.47, fw * 0.15, fh * 0.185, 0, 0, 7);
    o.fill();

    for (const s of [-1, 1]) {
        o.beginPath();
        o.ellipse(cx + s * fw * 0.15, fy + fh * 0.49, fw * 0.03, fh * 0.045, 0, 0, 7);
        o.fill();
    }

    const tall = p.hat === 1;
    const crown = fh * (tall ? 0.25 : 0.2);
    const brim = fw * (tall ? 0.4 : 0.35);
    o.save();
    o.translate(cx, fy + fh * 0.31);
    o.rotate(p.hat === 2 ? -0.1 : 0);
    o.beginPath();
    o.ellipse(0, 0, brim, fh * 0.05, 0, 0, 7);
    o.fill();
    o.beginPath();
    o.moveTo(-fw * 0.17, 0);
    o.lineTo(-fw * 0.15, -crown);
    o.quadraticCurveTo(0, -crown + fh * 0.06, fw * 0.15, -crown);
    o.lineTo(fw * 0.17, 0);
    o.closePath();
    o.fill();

    // 모자 띠
    o.fillStyle = P_MID;
    o.fillRect(-fw * 0.166, -fh * 0.065, fw * 0.332, fh * 0.035);
    o.restore();

    o.fillStyle = P_MID; // 반다나
    o.beginPath();
    o.moveTo(cx - fw * 0.13, fy + fh * 0.71);
    o.lineTo(cx + fw * 0.13, fy + fh * 0.71);
    o.lineTo(cx, fy + fh * 0.87);
    o.closePath();
    o.fill();

    // 코트 깃
    o.strokeStyle = P_MID;
    o.lineWidth = fw * 0.025;
    o.beginPath();
    o.moveTo(cx - fw * 0.27, fy + fh * 0.8);
    o.lineTo(cx - fw * 0.07, fy + fh);
    o.moveTo(cx + fw * 0.27, fy + fh * 0.8);
    o.lineTo(cx + fw * 0.07, fy + fh);
    o.stroke();

    // 얼굴 부분만 찢어진 구멍 — 머리 윤곽은 남긴다
    if (p.kind === 'main') {
        const r = rng(4);
        const px = cx;
        const py = fy + fh * 0.47;
        const rw = fw * 0.105;
        const rh = fh * 0.13;
        o.beginPath();

        for (let a = 0; a < 6.28; a += 0.4) {
            const k = 0.75 + r() * 0.35;
            o.lineTo(px + Math.cos(a) * rw * k, py + Math.sin(a) * rh * k);
        }

        o.closePath();
        o.fillStyle = P_LIGHT;
        o.fill();
        o.fillStyle = P_DARK;
        o.font = RYE(fh * 0.16);
        o.textAlign = 'center';
        o.textBaseline = 'middle';
        o.fillText('?', px, py + fh * 0.012);
    } else { // 무법자 마스크
        o.fillStyle = P_MID;
        o.fillRect(cx - fw * 0.16, fy + fh * 0.42, fw * 0.32, fh * 0.065);
    }

    o.restore();
    o.strokeStyle = P_DARK;
    o.lineWidth = fw * 0.03;
    o.strokeRect(fx, fy, fw, fh);
}

function drawPoster(o, W, H, p) {
    const pen = pencil(o, p.seed, 1.6);
    const ink = { w: 2.4, passes: 1, jit: 1.2, alpha: 1, color: P_DARK };
    o.fillStyle = P_LIGHT;
    o.fillRect(0, 0, W, H);
    const g = o.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.68); // 낡은 가장자리
    g.addColorStop(0, 'rgba(184,170,144,0)');
    g.addColorStop(1, 'rgba(184,170,144,1)');
    o.fillStyle = g;
    o.fillRect(0, 0, W, H);
    pen.rect(W * 0.035, W * 0.035, W * 0.93, H - W * 0.07, ink);
    pen.rect(W * 0.055, W * 0.055, W * 0.89, H - W * 0.11, Object.assign({}, ink, { w: 1 }));
    o.fillStyle = P_DARK;
    o.textAlign = 'center';
    o.textBaseline = 'alphabetic';

    if (p.kind === 'notice') {
        fitText(o, p.title, RYE, W * 0.8, W * 0.15);
        bold(o, p.title, W / 2, H * 0.17);
        pen.line(W * 0.15, H * 0.22, W * 0.85, H * 0.22, ink);
        o.save();
        o.strokeStyle = P_DARK;
        o.lineWidth = W * 0.04;

        // 말발굽
        o.beginPath();
        o.arc(W / 2, H * 0.42, W * 0.17, Math.PI * 0.85, Math.PI * 2.15, false);
        o.stroke();
        o.restore();
        pen.bars(W * 0.14, H * 0.62, W * 0.72, H * 0.26, 26, 1);
        return;
    }

    const main = p.kind === 'main';

    if (main) {
        o.font = RYE(W * 0.07);
        bold(o, 'STILL', W / 2, H * 0.085);
    }

    fitText(o, 'WANTED', RYE, W * 0.84, W * 0.21);
    bold(o, 'WANTED', W / 2, H * (main ? 0.2 : 0.17));

    const fw = W * 0.62;
    const fh = fw * 0.95;
    const fx = (W - fw) / 2;
    const fy = H * (main ? 0.25 : 0.22);
    portrait(o, fx, fy, fw, fh, p);

    o.fillStyle = P_DARK;
    o.textAlign = 'center';
    o.textBaseline = 'alphabetic';
    let y = fy + fh + W * 0.11;

    if (main) {
        fitText(o, 'NAME UNKNOWN', RYE, W * 0.72, W * 0.075);
        bold(o, 'NAME UNKNOWN', W / 2, y);
        y += W * 0.09;
        o.font = RYE(W * 0.06);
        bold(o, 'REWARD', W / 2, y);
        y += W * 0.17;
        fitText(o, CONTENT.bounty, RYE, W * 0.8, W * 0.17);
        bold(o, CONTENT.bounty, W / 2, y);
    } else {
        const tag = `REWARD ${p.reward}`;
        fitText(o, tag, RYE, W * 0.62, W * 0.075);
        bold(o, tag, W / 2, y);
        pen.bars(W * 0.16, y + W * 0.06, W * 0.68, H - y - W * 0.14, 24, 1);
    }
}

function drawBoard(o, W, H) {
    const pen = pencil(o, 77, 1.8);
    const r = pen.r;
    o.clearRect(0, 0, W, H);

    for (const px of [110, 914]) {
        o.fillStyle = PAPER2;
        o.fillRect(px - 20, 110, 40, H - 110);
        pen.hatch(px - 20, 110, 40, H - 110, { gap: 7, alpha: 0.4 });
        pen.rect(px - 20, 110, 40, H - 110, { w: 2.6 });
    }

    // 지붕
    o.beginPath();
    o.moveTo(24, 162);
    o.lineTo(1000, 162);
    o.lineTo(956, 70);
    o.lineTo(68, 70);
    o.closePath();
    o.fillStyle = '#d6c7a7';
    o.fill();
    o.save();
    o.clip();
    pen.hatch(24, 70, 976, 92, { gap: 7, alpha: 0.35 });
    o.restore();
    pen.line(24, 162, 1000, 162, { w: 3.4 });
    pen.line(68, 70, 956, 70, { w: 2.6 });
    pen.line(24, 162, 68, 70, { w: 2.4 });
    pen.line(1000, 162, 956, 70, { w: 2.4 });
    o.fillStyle = INK;
    o.textAlign = 'center';
    o.textBaseline = 'alphabetic';
    fitText(o, "SHERIFF'S NOTICES", RYE, 720, 50);
    bold(o, "SHERIFF'S NOTICES", W / 2, 136);

    // 판자 패널 (포스터가 돋보이도록 중간 어둡기)
    o.fillStyle = '#7e6e56';
    o.fillRect(60, 176, 904, 534);
    const sg = o.createLinearGradient(0, 176, 0, 300);
    sg.addColorStop(0, 'rgba(25,20,15,.7)');
    sg.addColorStop(1, 'rgba(25,20,15,0)');
    o.fillStyle = sg;
    o.fillRect(60, 176, 904, 124);

    for (let y = 176 + 44; y < 710; y += 44 + r() * 6) {
        pen.line(60, y, 964, y + (r() - 0.5) * 4, { w: 1.4, passes: 1, alpha: 0.5 });
    }

    for (let k = 0; k < 40; k++) {
        const x = 70 + r() * 880;
        const y = 180 + r() * 520;
        pen.line(x, y, x + 14 + r() * 30, y + (r() - 0.5) * 3, { w: 1, passes: 1, alpha: 0.25 });
    }

    pen.hatch(60, 176, 904, 534, { gap: 16, alpha: 0.12 });
    pen.rect(60, 176, 904, 534, { w: 3.4 });
    pen.line(40, 724, 984, 724, { w: 6 });

    // 포스터 뒤의 오래된 종이 조각들
    [[120, 210, 120, 150, -0.08], [690, 600, 140, 90, 0.06], [420, 640, 110, 70, -0.04], [820, 220, 100, 130, 0.07]].forEach(([x, y, w, h, a], k) => {
        o.save();
        o.translate(x, y);
        o.rotate(a);
        o.fillStyle = '#e9dfc8';
        o.fillRect(0, 0, w, h);
        pencil(o, 90 + k).bars(w * 0.12, h * 0.2, w * 0.76, h * 0.68, 11, 0.35);
        pencil(o, 95 + k).rect(0, 0, w, h, { w: 1.4, alpha: 0.6 });
        o.restore();
    });

    // 풀 덤불
    for (let k = 0; k < 30; k++) {
        const x = 40 + r() * 944;
        const y = H - 4;
        pen.line(x, y, x + (r() - 0.5) * 16, y - 10 - r() * 22, { w: 1.6, passes: 1, alpha: 0.6 });
    }
}

/* 가게 정면. 출입구 위치는 x 412–612, y 624–1024 (ASSETS 참고) */
function drawFacade(o, W, H, f) {
    const pen = pencil(o, f.seed * 13 + 1, 2.2);
    const r = pen.r;
    o.clearRect(0, 0, W, H);

    // 한글 이름 가게는 간판을 더 높게 해서 한글이 깔끔하게 보일 만큼 크게
    const bodyTop = f.tall ? 250 : 330;
    const frontTop = Math.max(24, bodyTop - (f.kr ? 260 : 190));
    const L = 40;
    const R = W - 40;
    const fl = 110;
    const fr = W - 110;

    const shape = () => {
        o.beginPath();
        o.moveTo(L, H);
        o.lineTo(L, bodyTop);
        o.lineTo(fl, bodyTop);
        o.lineTo(fl, frontTop);
        o.lineTo(fr, frontTop);
        o.lineTo(fr, bodyTop);
        o.lineTo(R, bodyTop);
        o.lineTo(R, H);
        o.closePath();
    };

    shape();
    o.fillStyle = f.tone || '#bcab8a';
    o.fill();
    o.save();
    shape();
    o.clip();

    for (let x = L + 30; x < R; x += 32 + r() * 10) {
        pen.line(x, frontTop, x + (r() - 0.5) * 4, H, { w: 1.1, passes: 1, alpha: 0.32, jit: 1.5 });
    }

    for (let k = 0; k < 30; k++) {
        const x = L + r() * (R - L);
        const y = frontTop + r() * (H - frontTop);
        pen.line(x, y, x + (r() - 0.5) * 5, y + 8 + r() * 14, { w: 1, passes: 1, alpha: 0.28 });
    }

    pen.hatch(R - 130, frontTop, 130, H - frontTop, { gap: 11, alpha: 0.2 });
    o.restore();

    [[L, H, L, bodyTop], [L, bodyTop, fl, bodyTop], [fl, bodyTop, fl, frontTop], [fl, frontTop, fr, frontTop],
    [fr, frontTop, fr, bodyTop], [fr, bodyTop, R, bodyTop], [R, bodyTop, R, H]].forEach(s => pen.line(...s, { w: 3.2 }));

    pen.line(fl - 14, frontTop + 14, fr + 14, frontTop + 14, { w: 5 });
    pen.line(fl - 6, frontTop + 28, fr + 6, frontTop + 28, { w: 2 });

    // 간판
    const sx = fl + 50;
    const sw = fr - fl - 100;
    const sy = frontTop + 46;
    const sh = bodyTop - frontTop - 70;

    // 단색 밝은 판 + 단색 어두운 글자: 둘 다 셰이더의 한 톤에 떨어지므로 글자에 줄무늬가 안 생김
    o.fillStyle = P_LIGHT;
    o.fillRect(sx, sy, sw, sh);
    pen.rect(sx, sy, sw, sh, { w: 3, alpha: 1, passes: 1 });
    pen.rect(sx + 9, sy + 9, sw - 18, sh - 18, { w: 1.4, alpha: 1, passes: 1 });
    o.fillStyle = P_DARK;
    o.textAlign = 'center';
    o.textBaseline = 'middle';

    if (f.kr) {
        fitText(o, f.sign, RYE, sw - 80, sh * 0.36);
        bold(o, f.sign, W / 2, sy + sh * 0.3);
        pen.line(sx + sw * 0.3, sy + sh * 0.53, sx + sw * 0.7, sy + sh * 0.53, { w: 1.6, alpha: 1, passes: 1, color: P_DARK });
        fitText(o, f.kr, HANGUL, sw - 120, sh * 0.36);
        o.fillText(f.kr, W / 2, sy + sh * 0.76);
    } else {
        fitText(o, f.sign, RYE, sw - 80, sh * 0.6);
        bold(o, f.sign, W / 2, sy + sh * 0.53);
    }

    // 차양 + 기둥
    const aw = bodyTop + (H - bodyTop) * 0.36;
    o.beginPath();
    o.moveTo(L - 20, aw + 26);
    o.lineTo(R + 20, aw + 26);
    o.lineTo(R - 10, aw - 34);
    o.lineTo(L + 10, aw - 34);
    o.closePath();
    o.fillStyle = '#d6c7a7';
    o.fill();
    o.save();
    o.clip();
    pen.hatch(L - 20, aw - 34, R - L + 40, 60, { gap: 7, alpha: 0.45 });
    o.restore();
    pen.line(L - 20, aw + 26, R + 20, aw + 26, { w: 3 });
    pen.line(L + 10, aw - 34, R - 10, aw - 34, { w: 2.4 });
    pen.line(L - 20, aw + 26, L + 10, aw - 34, { w: 2 });
    pen.line(R + 20, aw + 26, R - 10, aw - 34, { w: 2 });

    for (const px of [L + 22, R - 22]) {
        o.fillStyle = PAPER2;
        o.fillRect(px - 11, aw + 26, 22, H - aw - 26);
        pen.hatch(px - 11, aw + 26, 22, H - aw - 26, { gap: 6, alpha: 0.4 });
        pen.rect(px - 11, aw + 26, 22, H - aw - 26, { w: 2.2 });
    }

    // 현관 지붕 아래 짙은 그림자, 땅 쪽으로 갈수록 옅어짐
    const porch = o.createLinearGradient(0, aw + 26, 0, H);
    porch.addColorStop(0, 'rgba(25,20,15,.78)');
    porch.addColorStop(1, 'rgba(25,20,15,.45)');
    o.fillStyle = porch;
    o.fillRect(L, aw + 26, R - L, H - aw - 26);

    const win = (x, y, w, h, kind) => {
        o.fillStyle = '#3e352a';
        o.fillRect(x, y, w, h);
        pen.hatch(x, y, w, h, { gap: 5, alpha: 0.5, cross: true });

        if (kind === 'books') {
            for (let bx = x + 8; bx < x + w - 14; bx += 14 + r() * 8) {
                const bh = h * (0.25 + r() * 0.12);
                o.fillStyle = r() < 0.5 ? '#efe6cf' : '#bfae8a';
                o.fillRect(bx, y + h - 6 - bh, 11, bh);
                pen.rect(bx, y + h - 6 - bh, 11, bh, { w: 1.2, passes: 1 });
            }
        } else if (kind === 'food') {
            o.fillStyle = '#efe6cf';
            o.beginPath();
            o.ellipse(x + w * 0.5, y + h * 0.78, w * 0.3, h * 0.07, 0, 0, 7);
            o.fill();
        } else {
            o.fillStyle = 'rgba(239,230,207,.85)';
            o.beginPath();
            o.moveTo(x, y);
            o.lineTo(x + w * 0.4, y);
            o.lineTo(x, y + h * 0.8);
            o.closePath();
            o.fill();
            o.beginPath();
            o.moveTo(x + w, y);
            o.lineTo(x + w * 0.6, y);
            o.lineTo(x + w, y + h * 0.8);
            o.closePath();
            o.fill();
        }

        pen.rect(x - 8, y - 8, w + 16, h + 16, { w: 3 });
        pen.rect(x, y, w, h, { w: 1.8 });
        pen.line(x + w / 2, y, x + w / 2, y + h, { w: 2.4 });
        pen.line(x, y + h / 2, x + w, y + h / 2, { w: 2.4 });
        pen.line(x - 18, y + h + 14, x + w + 18, y + h + 14, { w: 4 });
    };

    if (f.tall) {
        [196, 456, 716].forEach(x => win(x, bodyTop + 50, 112, aw - bodyTop - 110, f.win));
    }

    const wy = aw + 80;
    const wh = H - wy - 150;
    win(120, wy, 230, wh, f.win);
    win(W - 350, wy, 230, wh, f.win);

    // 출입구
    const dx = 412;
    const dw = 200;
    const dy = H - 400;

    if (f.enter) {
        o.fillStyle = '#3a3026';
        o.fillRect(dx, dy, dw, 400);
        const g = o.createRadialGradient(dx + dw / 2, H - 110, 10, dx + dw / 2, H - 110, 260);
        g.addColorStop(0, 'rgba(232,196,128,.9)');
        g.addColorStop(1, 'rgba(232,196,128,0)');
        o.fillStyle = g;
        o.fillRect(dx, dy, dw, 400);
        pen.hatch(dx, dy, dw, 400, { gap: 6, alpha: 0.35 });
    } else {
        o.fillStyle = '#d9c9a6';
        o.fillRect(dx, dy, dw, 400);
        pen.rect(dx + 22, dy + 26, dw - 44, 150, { w: 2 });
        pen.rect(dx + 22, dy + 200, dw - 44, 170, { w: 2 });
        pen.hatch(dx, dy, dw, 400, { gap: 10, alpha: 0.2 });
        o.save();
        o.translate(dx + dw / 2, dy + 130);
        o.rotate(-0.12);
        o.fillStyle = '#f2ead8';
        o.fillRect(-70, -22, 140, 44);
        pencil(o, f.seed).rect(-70, -22, 140, 44, { w: 2 });
        o.fillStyle = INK;
        o.font = RYE(24);
        o.textBaseline = 'middle';
        bold(o, 'CLOSED', 0, 2);
        o.restore();
    }

    pen.rect(dx - 14, dy - 14, dw + 28, 414, { w: 3.4 });
    pen.line(dx - 44, H - 8, dx + dw + 44, H - 8, { w: 4 });
    pen.line(L - 20, H - 3, R + 20, H - 3, { w: 4 });
}

function drawDoor(o, W, H) {
    const pen = pencil(o, 5);
    o.fillStyle = '#dccdaa';
    o.fillRect(0, 0, W, H);

    for (let x = 32; x < W; x += 32) {
        pen.line(x, 0, x, H, { w: 1, passes: 1, alpha: 0.3 });
    }

    pen.rect(24, 30, W - 48, H * 0.38, { w: 2.4 });
    pen.rect(24, H * 0.48, W - 48, H * 0.44, { w: 2.4 });
    pen.hatch(24, H * 0.48, W - 48, H * 0.44, { gap: 10, alpha: 0.18 });
    o.fillStyle = INK;
    o.beginPath();
    o.arc(W - 40, H * 0.47, 9, 0, 7);
    o.fill();
    pen.rect(3, 3, W - 6, H - 6, { w: 4 });
}

function drawGround(o, W, H) {
    const pen = pencil(o, 31);
    const r = pen.r;

    // 흙길: 가운데는 밝고 나무 보도 쪽으로 어둡게
    const g = o.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0.2, '#5a4f40');
    g.addColorStop(0.5, '#a39377');
    g.addColorStop(0.8, '#5a4f40');
    o.fillStyle = g;
    o.fillRect(0, 0, W, H);

    // 가게 앞 나무 보도 (현관 그림자 안)
    for (const [u0, u1] of [[0.215, 0.3], [0.7, 0.785]]) {
        o.fillStyle = '#4a4034';
        o.fillRect(W * u0, 0, W * (u1 - u0), H);

        for (let y = 0; y < H; y += 20) {
            pen.line(W * u0, y, W * u1, y, { w: 1.2, passes: 1, alpha: 0.45, jit: 1 });
        }

        pen.line(W * u0, 0, W * u0, H, { w: 2.4, passes: 1 });
        pen.line(W * u1, 0, W * u1, H, { w: 2.4, passes: 1 });
    }

    // 바퀴 자국
    for (const u of [0.4, 0.45, 0.55, 0.6]) {
        o.save();
        o.strokeStyle = INK;
        o.globalAlpha = 0.35;
        o.lineWidth = 2;
        o.beginPath();
        o.moveTo(W * u, 0);

        for (let y = 0; y <= H; y += 32) {
            o.lineTo(W * u + Math.sin(y / 70 + u * 9) * 4, y);
        }

        o.stroke();
        o.restore();
    }

    for (let k = 0; k < 140; k++) {
        const x = W * (0.31 + r() * 0.38);
        const y = r() * H;
        pen.line(x, y, x + 3 + r() * 8, y + (r() - 0.5) * 2, { w: 1, passes: 1, alpha: 0.3 });
    }
}

/* 가게 정면들을 한 줄로 이어 주는 평범한 판자벽 (2048 × 320 ≈ 36.5 × 5.7 단위) */
function drawStreetWall(o, W, H) {
    const pen = pencil(o, 21, 1.6);
    const r = pen.r;
    o.fillStyle = '#a8977a';
    o.fillRect(0, 0, W, H);

    for (let x = 14; x < W; x += 14 + r() * 4) {
        pen.line(x, 0, x + (r() - 0.5) * 2, H, { w: 1, passes: 1, alpha: 0.35, jit: 1 });
    }

    const g = o.createLinearGradient(0, H * 0.45, 0, H); // 현관 그림자처럼 땅 쪽으로 어둡게
    g.addColorStop(0, 'rgba(25,20,15,0)');
    g.addColorStop(1, 'rgba(25,20,15,.75)');
    o.fillStyle = g;
    o.fillRect(0, 0, W, H);

    // 지붕선
    o.fillStyle = INK;
    o.fillRect(0, 0, W, 10);
    o.fillRect(0, H - 6, W, 6); // 아래 턱
}

function drawRidge(o, W, H) {
    const pen = pencil(o, 12);
    const r = pen.r;
    o.clearRect(0, 0, W, H);
    let x = 0;
    let y = H * 0.6;
    const pts = [[0, y]];

    while (x < W) {
        x += 60 + r() * 140;
        y = H * (0.25 + r() * 0.5);
        pts.push([x, y]);
    }

    o.beginPath();
    o.moveTo(0, H);
    pts.forEach(([px, py]) => o.lineTo(px, py));
    o.lineTo(W, H);
    o.closePath();
    o.fillStyle = 'rgba(120,104,82,.9)';
    o.fill();
    o.save();
    o.clip();
    pen.hatch(0, 0, W, H, { gap: 9, alpha: 0.25 });
    o.restore();

    for (let k = 1; k < pts.length; k++) {
        pen.line(...pts[k - 1], ...pts[k], { w: 2.2 });
    }
}
