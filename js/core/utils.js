// 공용 도우미 함수
'use strict';

/* ---------- 도우미 함수 ---------- */
const $ = id => document.getElementById(id);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const INK = '#2b241c';
const PAPER2 = '#e0d3b8';

// 최종 룩 (무드 02): 어두운 갈색 바탕, 황갈색 잉크 선
const DARK = '#1d1813';
const MID = '#6e5c43';
const MIDL = '#9c8662';
const TAN = '#c4ab80';
const SKY = '#cbbd9e';
const HT = { lo: 0.2, hi: 0.95 }; // 어두움 → 중간 → 황갈색에 대응시키는 밝기 범위
const INK_LINES = { from: 0.45, to: 0.97 }; // 한 톤 단계 안에서: "from"보다 낮으면 단색 면, 높으면 잉크 선이 굵어진다
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const smooth = t => t * t * (3 - 2 * t);
const sleep = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));

/* 세 개의 어두운 방이 함께 쓰는 것 (SVG 문자열) */
const f = v => v.toFixed(1);
const ell = (cx, cy, rx, ry) => `M${f(cx - rx)} ${f(cy)}a${f(rx)} ${f(ry)} 0 1 0 ${f(rx * 2)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-rx * 2)} 0Z`;

// 선 패턴 <id>1 … <id>7: 간격의 1/8 … 7/8 너비인 어두운 세로선 (8/8이면 완전히 어두운 면)
const linePats = (id, pitch = 8) => Array.from({ length: 7 }, (_, i) => `<pattern id="${id}${i + 1}" width="${pitch}" height="${pitch}" patternUnits="userSpaceOnUse">
  <rect width="${(i + 1) * pitch / 8}" height="${pitch}" fill="${DARK}" shape-rendering="crispEdges"/></pattern>`).join('');

// 빛 웅덩이: 타원 둘레로 점점 굵어지는 어두운 선의 고리, 그 바깥 `outer`(path)까지는 완전히 어둡게
const RINGS = [0.6, 0.69, 0.77, 0.84, 0.9, 0.96, 1.02, 1.08];

const lightPool = (id, [cx, cy, rx, ry], outer) => RINGS.map((a, i) => {
    const b = RINGS[i + 1];
    return `<path d="${b ? ell(cx, cy, rx * b, ry * b) : outer}${ell(cx, cy, rx * a, ry * a)}" fill-rule="evenodd" fill="${b ? `url(#${id}${i + 1})` : DARK}"/>`;
}).join('');

// 방 안 스크롤 → 부드럽게 만든 진행도 0..1 → pose(p), 값이 바뀔 때만 다시 그림; 방을 닫으면 reset()
function scrollDriver(roomEl, pose, reset = () => { }) {
    let target = 0;
    let cur = -1;
    let shown = -1;
    let last = performance.now();

    roomEl.addEventListener('scroll', () => {
        const max = roomEl.scrollHeight - roomEl.clientHeight;
        target = max > 0 ? clamp(roomEl.scrollTop / max) : 0;
    }, { passive: true });

    (function tick(now) {
        requestAnimationFrame(tick);
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;

        if (roomEl.hidden) {
            if (cur >= 0) {
                cur = shown = -1;
                target = 0;
                reset();
            }

            return;
        }

        cur = cur < 0 ? target : cur + (target - cur) * (reduce ? 1 : Math.min(1, dt * 6));
        const q = Math.round(cur * 1e4);

        if (q !== shown) {
            shown = q;
            pose(cur);
        }
    })(last);

    return {
        redraw: () => {
            shown = -1;
        }
    };
}

function rng(seed) {
    let s = seed >>> 0;

    return () => {
        s = (s + 0x6D2B79F5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function tween(ms, fn) {
    if (reduce) {
        ms = 1;
    }

    return new Promise(done => {
        const t0 = performance.now();

        (function step(now) {
            const t = clamp((now - t0) / ms);
            fn(ease(t), t);

            if (t < 1) {
                requestAnimationFrame(step);
            } else {
                done();
            }
        })(t0);
    });
}
