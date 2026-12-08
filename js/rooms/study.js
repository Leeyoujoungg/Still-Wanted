// 서재 방 (이스터에그, 퍼즐, 창문)
'use strict';

/* ---------- 서재: 둘러보는 어두운 방 하나 (무드 02, 신문사·식당과 같음).
   방 전체는 3600 × 896의 넓은 그림 하나이고, 세 구역으로 나뉘며 구역마다 조명이 있다:
     A  0–1200     독서 코너 (코트 걸이, 안락의자, 사이드 테이블)
     B  1200–2400  만화책 책장 (낡은 책 + 이스터에그)
     C  2400–3600  글자 퍼즐이 놓인 책상, 그 위의 창문
   스크롤하면 시선이 방을 가로질러 돈다: 그림이 옆으로 이동하고(#studyPan), 앞쪽의 기둥 두 개는
   (#studyFront) 조금 더 빨리 이동해서 방에 깊이감이 생긴다. 구역마다 잠시 멈춰 있다. ---------- */
const puzzle = { order: [2, 0, 1], pick: -1, solved: false };
let studyGoDesk = () => { }; // 아래에서 설정: 시선을 책상 쪽으로 돌림 (피날레에서 사용)

function buildStudyRoom() {
    const roomEl = $('room-study');
    const svg = $('studyArt');
    const front = $('studyFront');
    const pan = $('studyPan');
    const winEl = $('win');
    const W = 3600;
    const H = 896;
    const BAY = [600, 1800, 3000]; // 각 구역의 중심 x (그리고 그 조명 빛 웅덩이의 중심)
    const FLOOR = 620; // 벽과 바닥이 만나는 곳
    const ink = (w = 5) => `stroke="${DARK}" stroke-width="${w}"`;

    // ---- 그리기 도우미: 연필 느낌 나뭇결, 선 음영, 드리운 그림자 ----
    const R = rng(7);

    // 떨리는 나뭇결 획 하나
    const wav = (x0, y0, len, amp, vertical) => {
        let d = `M${f(x0)} ${f(y0)}`;
        const n = Math.max(2, Math.round(len / 36));

        for (let i = 1; i <= n; i++) {
            const t = i / n;
            const o = (R() - 0.5) * amp * 2;
            d += vertical ? ` L${f(x0 + o)} ${f(y0 + len * t)}` : ` L${f(x0 + len * t)} ${f(y0 + o)}`;
        }

        return d;
    };

    // 상자 안의 가로 나뭇결
    const grain = (x, y, w, h, gap = 10, col = MID, sw = 2) => {
        let d = '';

        for (let yy = y + gap * 0.7; yy < y + h - 3; yy += gap * (0.7 + R() * 0.6)) {
            const s = x + R() * w * 0.25;
            const e = x + w - R() * w * 0.25;
            d += wav(s, yy, e - s, 1.4, false) + ' ';
        }

        return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${sw}"/>`;
    };

    // 세로 나뭇결 (벽 판자, 기둥)
    const grainV = (x, y, w, h, n = 2, col = MID, sw = 2) => {
        let d = '';

        for (let i = 0; i < n; i++) {
            const xx = x + 8 + R() * (w - 16);
            const s = y + R() * h * 0.2;
            d += wav(xx, s, h * (0.6 + R() * 0.35), 1.3, true) + ' ';
        }

        return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${sw}"/>`;
    };

    const lines = (x, y, w, h, n) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="url(#stL${n})"/>`; // 음영
    const shadow = (cx, cy, rx, ry, n = 6) => `<path d="${ell(cx, cy, rx, ry)}" fill="url(#stL${n})"/>`; // 드리운 그림자
    const nail = (x, y, c = DARK) => `<circle cx="${f(x)}" cy="${f(y)}" r="2.6" fill="${c}"/>`;

    const pull = (x, y) => `<path d="M${x - 12} ${y} q12 14 24 0" fill="none" stroke="${TAN}" stroke-width="4"/><path d="M${x - 12} ${y} q12 14 24 0" fill="none" ${ink(1.5)}/>
    <circle cx="${x - 12}" cy="${y}" r="4" fill="${TAN}" ${ink(1.5)}/><circle cx="${x + 12}" cy="${y}" r="4" fill="${TAN}" ${ink(1.5)}/>`;

    // 매달린 조명: 사슬, 천장 받침, 테두리가 빛나는 주름 갓
    const lamp = cx => `
    <path d="M${cx - 22} 46 h44 v8 h-44z" fill="${MID}" ${ink(3)}/>
    ${Array.from({ length: 6 }, (_, i) => `<ellipse cx="${cx}" cy="${60 + i * 7}" rx="${i % 2 ? 2 : 4}" ry="4" fill="none" ${ink(2.5)}/>`).join('')}
    <path d="M${cx - 10} 98 h20 l4 8 h-28z" fill="${DARK}"/>
    <path d="M${cx - 34} 106 h68 l30 36 h-128z" fill="${DARK}"/>
    <path d="M${cx - 20} 108 l-14 32 M${cx} 108 v32 M${cx + 20} 108 l14 32" stroke="${MID}" stroke-width="3"/>
    <path d="${ell(cx, 142, 64, 7)}" fill="${TAN}" ${ink(3)}/>
    <path d="M${cx - 12} 148 q12 14 24 0z" fill="${TAN}"/>`;

    // ---- 방 뼈대: 못 박힌 판자벽, 천장 몰딩, 징두리 판벽, 걸레받이, 마룻바닥 ----
    let planks = '';
    let px = 0;

    while (px < W) {
        const pw = 42 + R() * 26;

        planks += `<rect x="${f(px)}" y="46" width="5" height="${440 - 46}" fill="${DARK}"/>
      ${grainV(px + 5, 66, pw - 5, 360, 2, DARK, 1.6)}${nail(px + pw / 2, 78)}${nail(px + pw / 2, 420)}
      ${R() < 0.12 ? `<path d="${ell(px + pw / 2, 200 + R() * 160, 6, 3)}" fill="none" ${ink(2)}/>` : ''}`;

        px += pw;
    }

    let panels = '';

    for (let x = 12; x < W - 100; x += 180) {
        panels += `<rect x="${x}" y="474" width="156" height="104" fill="${MIDL}" ${ink(3)}/>
      <rect x="${x + 14}" y="488" width="128" height="76" fill="${MID}" ${ink(2)}/>
      <path d="M${x + 14} 564 V488 H${x + 142}" fill="none" stroke="${TAN}" stroke-width="2"/>
      ${lines(x + 14, 552, 128, 12, 3)}`;
    }

    let floor = `<rect y="${FLOOR}" width="${W}" height="${H - FLOOR}" fill="${DARK}"/>`;
    const FROWS = [620, 642, 668, 700, 740, 790, 850, 920];

    for (let i = 1; i < FROWS.length; i++) {
        const y0 = FROWS[i - 1];
        const y1 = FROWS[i];
        const bl = 160 + i * 70;
        floor += `<path d="M0 ${y1} H${W}" stroke="${MID}" stroke-width="2"/>`;

        for (let x = (i % 2) * bl / 2 + R() * 60; x < W; x += bl * (0.8 + R() * 0.5)) {
            floor += `<path d="M${f(x)} ${y0} V${y1}" stroke="${MID}" stroke-width="2"/>`;
        }

        if (y1 - y0 > 28) {
            floor += grain(0, y0, W, y1 - y0, 16, MID, 1.2);
        }
    }

    const shell = `
    <rect width="${W}" height="${H}" fill="${MID}"/>
    ${planks}
    <rect width="${W}" height="46" fill="${DARK}"/>
    <rect y="46" width="${W}" height="16" fill="${MIDL}" ${ink(3)}/>
    ${Array.from({ length: Math.ceil(W / 24) }, (_, k) => `<rect x="${k * 24 + 6}" y="62" width="12" height="8" fill="${DARK}"/>`).join('')}
    ${lines(0, 70, W, 18, 2)}
    <rect y="440" width="${W}" height="16" fill="${MIDL}" ${ink(3)}/><path d="M0 446 H${W}" stroke="${TAN}" stroke-width="2"/>
    ${lines(0, 456, W, 12, 4)}
    <rect y="456" width="${W}" height="134" fill="${MID}"/>
    ${panels}
    <rect y="590" width="${W}" height="30" fill="${MIDL}" ${ink(3)}/><path d="M0 596 H${W}" stroke="${TAN}" stroke-width="2"/>${lines(0, 606, W, 14, 3)}
    ${floor}
    ${lines(0, FLOOR, W, 18, 6)}
    ${[1200, 2400].map(x => `<rect x="${x - 26}" y="0" width="52" height="${FLOOR}" fill="${DARK}"/>`).join('')}`;

    // ---- 구역 A: 독서 코너 — 러그, 윙백 의자, 석유등 놓인 사이드 테이블, 코트 걸이, 액자 속 만화, 벽시계 ----
    const r = rng(94);

    const rug = (() => {
        const P = [[380, 690], [820, 690], [910, 806], [290, 806]];
        const mid = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
        const q = (u, v) => mid(mid(P[0], P[1], u), mid(P[3], P[2], u), v);
        const quad = (u0, u1, v0, v1) => [q(u0, v0), q(u1, v0), q(u1, v1), q(u0, v1)].map(p => p.map(f).join(',')).join(' ');

        let s = `<polygon points="${quad(0, 1, 0, 1)}" fill="${MIDL}" ${ink(4)}/>
      <polygon points="${quad(0.03, 0.97, 0.1, 0.9)}" fill="${MID}" ${ink(2)}/>
      <polygon points="${quad(0.06, 0.94, 0.2, 0.8)}" fill="${MIDL}"/>`;

        // 가운데로 내려가는 계단식 마름모, 위아래 지그재그 띠 (나바호 스타일 직물)
        [0.3, 0.5, 0.7].forEach((u, k) => {
            const c = q(u, 0.5);
            const a = q(u - 0.09, 0.5);
            const b = q(u + 0.09, 0.5);
            const t = q(u, 0.24);
            const bt = q(u, 0.76);
            s += `<polygon points="${[t, b, bt, a].map(p => p.map(f).join(',')).join(' ')}" fill="${k === 1 ? TAN : DARK}" ${ink(2)}/>`;
            s += `<polygon points="${[q(u, 0.36), q(u + 0.045, 0.5), q(u, 0.64), q(u - 0.045, 0.5)].map(p => p.map(f).join(',')).join(' ')}" fill="${k === 1 ? DARK : TAN}"/>`;
            void c;
        });

        for (let i = 0; i < 16; i++) {
            const u0 = 0.06 + i * 0.055;
            s += `<polygon points="${[q(u0, 0.13), q(u0 + 0.0275, 0.18), q(u0 + 0.055, 0.13)].map(p => p.map(f).join(',')).join(' ')}" fill="${TAN}"/>`;
            s += `<polygon points="${[q(u0, 0.87), q(u0 + 0.0275, 0.82), q(u0 + 0.055, 0.87)].map(p => p.map(f).join(',')).join(' ')}" fill="${TAN}"/>`;
        }

        // 짧은 쪽 끝의 술 장식
        for (let v = 0.06; v < 1; v += 0.06) {
            const a = q(0, v);
            const b = q(1, v);
            s += `<path d="M${f(a[0])} ${f(a[1])} l-14 2 M${f(b[0])} ${f(b[1])} l14 2" ${ink(2)}/>`;
        }

        return s;
    })();

    const chair = `
    ${shadow(560, 708, 210, 20, 6)}
    <!-- 윙백 의자: 단추 박음 등받이, 날개, 징 박힌 둥근 팔걸이, 방석, 스커트, 깎은 다리 -->
    <path d="M440 600 V360 Q440 302 484 296 Q560 270 636 296 Q680 302 680 360 V600Z" fill="${MIDL}" ${ink(6)}/>
    ${[330, 380, 430, 480].map((y, j) => [0, 1, 2, 3].map(i => {
        const x = 476 + i * 56 + (j % 2 ? 28 : 0);
        return x < 664 ? `<path d="M${x - 14} ${y - 22} L${x} ${y} L${x + 14} ${y - 22}" fill="none" stroke="${MID}" stroke-width="2"/><circle cx="${x}" cy="${y}" r="5" fill="${DARK}"/>` : '';
    }).join('')).join('')}
    <path d="M440 360 Q398 368 400 440 L408 526 H440Z" fill="${MID}" ${ink(5)}/>${lines(400, 380, 40, 146, 3)}
    <path d="M680 360 Q722 368 720 440 L712 526 H680Z" fill="${MIDL}" ${ink(5)}/>
    <rect x="452" y="528" width="216" height="52" fill="${TAN}" ${ink(5)}/><path d="M460 554 H660" stroke="${MIDL}" stroke-width="3"/>
    <path d="M394 624 V516 Q394 484 428 484 Q462 484 462 516 V624Z" fill="${MID}" ${ink(6)}/>${lines(394, 500, 68, 124, 3)}
    <path d="${ell(428, 506, 26, 20)}" fill="${MIDL}" ${ink(4)}/><path d="M428 506 m-10 0 a10 8 0 1 1 10 8" fill="none" ${ink(2.5)}/>
    <path d="M658 624 V516 Q658 484 692 484 Q726 484 726 516 V624Z" fill="${MIDL}" ${ink(6)}/>
    <path d="${ell(692, 506, 26, 20)}" fill="${TAN}" ${ink(4)}/><path d="M692 506 m-10 0 a10 8 0 1 1 10 8" fill="none" ${ink(2.5)}/>
    ${[540, 560, 580, 600].map(y => nail(400, y, TAN) + nail(720, y, TAN)).join('')}
    <rect x="388" y="600" width="344" height="50" fill="${MID}" ${ink(6)}/>
    ${Array.from({ length: 15 }, (_, i) => nail(404 + i * 22, 612, TAN)).join('')}
    <path d="M392 650 h336" stroke="${DARK}" stroke-width="4"/>
    ${[414, 706].map(x => `<path d="M${x - 9} 650 h18 l-3 12 q8 8 0 16 l-4 22 h-4 l-4 -22 q-8 -8 0 -16z" fill="${MIDL}" ${ink(3)}/>`).join('')}`;

    const sideTable = `
    ${shadow(880, 706, 90, 12, 6)}
    <path d="M874 570 h12 l4 28 q12 16 0 30 l-4 50 h-12 l-4 -50 q-12 -14 0 -30z" fill="${MIDL}" ${ink(3)}/>
    <path d="M880 676 q-30 4 -52 26 M880 676 q30 4 52 26 M880 676 v28" fill="none" ${ink(6)}/>
    <path d="${ell(880, 568, 94, 22)}" fill="${MID}" ${ink(4)}/>
    <path d="${ell(880, 556, 94, 22)}" fill="${MIDL}" ${ink(4)}/>${grain(800, 540, 160, 30, 9, MID, 1.6)}
    <!-- 만화책 더미, 페이지 단면이 보임 -->
    <rect x="812" y="530" width="86" height="16" fill="${TAN}" ${ink(2.5)}/><path d="M816 535 h74 M816 540 h74" stroke="${MIDL}" stroke-width="1.5"/>
    <rect x="818" y="514" width="80" height="16" fill="${MID}" ${ink(2.5)}/><path d="M822 519 h68 M822 524 h68" stroke="${MIDL}" stroke-width="1.5"/>
    <g transform="rotate(-5 856 506)"><rect x="808" y="498" width="88" height="16" fill="${TAN}" ${ink(2.5)}/><rect x="808" y="498" width="12" height="16" fill="${DARK}"/></g>
    <!-- 석유등: 받침, 유리 기름통, 목, 긴 유리 굴뚝, 불꽃 -->
    <path d="${ell(930, 544, 22, 6)}" fill="${MID}" ${ink(2.5)}/>
    <path d="M916 542 q-6 -26 14 -34 q20 8 14 34z" fill="${MIDL}" ${ink(2.5)}/>
    <rect x="922" y="500" width="16" height="8" fill="${DARK}"/>
    <path d="M924 500 q-8 -14 0 -26 q-4 -12 0 -24 h12 q4 12 0 24 q8 12 0 26z" fill="${TAN}" ${ink(2.5)}/>
    <path d="M930 488 q-5 -8 0 -16 q5 8 0 16z" fill="${DARK}"/>`;

    const coatStand = `
    ${shadow(200, 704, 70, 9, 6)}
    <path d="M196 140 h8 v548 h-8z" fill="${MIDL}" ${ink(3)}/>
    ${[200, 330, 470, 620].map(y => `<path d="${ell(200, y, 9, 5)}" fill="${MID}" ${ink(2.5)}/>`).join('')}
    <circle cx="200" cy="132" r="12" fill="${MIDL}" ${ink(3)}/>
    <path d="M200 690 q-30 2 -54 16 M200 690 q30 2 54 16 M200 690 v18" fill="none" ${ink(7)}/>
    <path d="M200 162 q-30 -2 -34 -22 M200 162 q30 -2 34 -22" fill="none" ${ink(5)}/>
    <!-- 왼쪽 고리의 카우보이 모자 -->
    <path d="M118 142 q48 -14 96 0 q-6 10 -48 12 q-42 -2 -48 -12z" fill="${MID}" ${ink(3)}/>
    <path d="M140 140 q-2 -30 10 -40 q16 8 32 0 q12 10 10 40z" fill="${MIDL}" ${ink(3)}/>
    <path d="M166 104 v12" stroke="${MID}" stroke-width="3"/><rect x="140" y="128" width="52" height="8" fill="${DARK}"/>
    <!-- 오른쪽 고리의 긴 더스터 코트: 옷깃, 라펠, 주름, 단추 -->
    <path d="M222 150 q36 10 40 60 l14 230 q4 70 -4 130 h-86 q-10 -60 -4 -130 l10 -230 q4 -50 30 -60z" fill="${MIDL}" ${ink(4)}/>
    ${lines(240, 210, 34, 360, 2)}
    <path d="M212 168 l18 60 l16 -60 M230 228 v320 M206 300 q-4 120 -6 250 M256 300 q6 120 8 250 M244 420 q4 80 2 150" fill="none" stroke="${MID}" stroke-width="3"/>
    <path d="M212 168 l18 60 l16 -60" fill="none" ${ink(3)}/>
    ${[260, 310, 360].map(y => `<circle cx="236" cy="${y}" r="4" fill="${DARK}"/>`).join('')}`;

    // 액자 속 만화 페이지: 못에 철사로 걸린 비스듬한 테 액자
    const comicFrame = (() => {
        let s = `<path d="M810 136 L716 172 M810 136 L904 172" ${ink(2)}/>${nail(810, 136)}
      <rect x="696" y="166" width="228" height="178" fill="${DARK}"/>
      <rect x="704" y="174" width="212" height="162" fill="${MID}" ${ink(2)}/><path d="M704 336 V174 H916" fill="none" stroke="${MIDL}" stroke-width="3"/>
      <rect x="716" y="186" width="188" height="138" fill="${TAN}" ${ink(2)}/>`;

        [[722, 192, 86, 58], [814, 192, 84, 58], [722, 256, 56, 62], [784, 256, 114, 62]].forEach(([x, y, w, h], k) => {
            s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${k === 3 ? 'url(#stL3)' : MIDL}" ${ink(2.5)}/>`;
        });

        return s + `<path d="${ell(752, 222, 12, 14)}" fill="${DARK}"/><path d="M836 208 h44 v18 h-44z" fill="${TAN}" ${ink(1.5)}/>`;
    })();

    const clock = `
    <!-- 추시계: 위 장식, 문자판, 추가 보이는 유리문, 아래 장식 -->
    <path d="M996 150 q44 -40 88 0z" fill="${MIDL}" ${ink(3)}/>
    <rect x="992" y="150" width="96" height="236" fill="${MID}" ${ink(4)}/>${grainV(992, 150, 96, 236, 2, DARK, 1.4)}
    <circle cx="1040" cy="200" r="34" fill="${TAN}" ${ink(4)}/>
    ${Array.from({ length: 12 }, (_, i) => {
        const a = i * Math.PI / 6;
        return `<path d="M${f(1040 + Math.sin(a) * 28)} ${f(200 - Math.cos(a) * 28)} L${f(1040 + Math.sin(a) * 24)} ${f(200 - Math.cos(a) * 24)}" ${ink(2)}/>`;
    }).join('')}
    <path d="M1040 200 L1040 178 M1040 200 L1056 208" ${ink(3)}/><circle cx="1040" cy="200" r="3" fill="${DARK}"/>
    <rect x="1006" y="246" width="68" height="124" fill="${DARK}"/>${lines(1006, 246, 68, 124, 2)}
    <path d="M1040 250 V332" stroke="${TAN}" stroke-width="2"/><circle cx="1040" cy="342" r="13" fill="${TAN}" ${ink(2)}/>
    <path d="M1026 386 h28 l-14 22z" fill="${MIDL}" ${ink(3)}/>`;

    const bayA = `${rug}${coatStand}${comicFrame}${clock}${chair}${sideTable}`;

    // ---- 구역 B: 만화책 책장 — 위 장식 처마, 홈 파인 기둥, 받침대; 온갖 종류의 책; 서재 사다리 ----
    const SX0 = 1460;
    const SX1 = 2140;
    const ST = 160;
    const ROWS = [290, 420, 550, 680];
    const tones = [TAN, MIDL, MID, TAN, MIDL];

    // 세워 둔 책 한 권: 책등 띠, 라벨, 제목 표시
    const book = (x, sy, bw, bh, k) => {
        const fill = tones[k % tones.length];
        const hatch = k % 4 === 1 ? `<rect x="${f(x)}" y="${f(sy - bh)}" width="${f(bw)}" height="${f(bh)}" fill="url(#stL${2 + (k % 3)})"/>` : '';
        const contra = fill === MID ? TAN : DARK;
        const ly = sy - bh * (0.62 + (k % 3) * 0.05);

        return `<rect x="${f(x)}" y="${f(sy - bh)}" width="${f(bw)}" height="${f(bh)}" fill="${fill}" ${ink(2.5)}/>${hatch}
      <path d="M${f(x)} ${f(sy - bh + 8)} h${f(bw)} M${f(x)} ${f(sy - bh + 13)} h${f(bw)} M${f(x)} ${f(sy - 9)} h${f(bw)} M${f(x)} ${f(sy - 14)} h${f(bw)}" stroke="${contra}" stroke-width="1.6"/>
      ${bw > 22 && k % 2 ? `<rect x="${f(x + 4)}" y="${f(ly)}" width="${f(bw - 8)}" height="16" fill="${contra}"/><path d="M${f(x + 8)} ${f(ly + 8)} h${f(bw - 16)}" stroke="${fill}" stroke-width="2"/>`
                : `<path d="M${f(x + bw / 2)} ${f(ly)} v${f(bh * 0.28)}" stroke="${contra}" stroke-width="2" stroke-dasharray="6 4"/>`}`;
    };

    let books = '';
    let worn = '';
    let egg = '';

    ROWS.forEach((sy, row) => {
        let x = SX0 + 30;
        let k = row * 7;

        while (x < SX1 - 56) {
            if (row === 1 && !worn && x > 1760) {
                worn = `<g class="worn" id="wornBook"><g>
          <rect x="${f(x)}" y="${sy - 112}" width="42" height="112" fill="${TAN}" ${ink(3)}/>
          <path d="M${f(x)} ${sy - 100} h42 M${f(x)} ${sy - 95} h42 M${f(x)} ${sy - 17} h42 M${f(x)} ${sy - 12} h42" ${ink(2)}/>
          <path d="M${f(x + 3)} ${sy - 112} q4 6 0 14 M${f(x + 39)} ${sy - 90} q-5 8 0 16 M${f(x + 6)} ${sy - 40} q5 6 0 12" fill="none" stroke="${MID}" stroke-width="2"/>
          <rect x="${f(x + 8)}" y="${sy - 74}" width="26" height="30" fill="${MIDL}" ${ink(2)}/></g></g>`;

                x += 46;
                continue;
            }

            if (row === 2 && !egg && x > 1930) {
                egg = `<g class="egg"><g>
          <rect x="${f(x + 4)}" y="${sy - 64}" width="26" height="40" fill="${TAN}" ${ink(2)}/>
          <path d="M${f(x + 9)} ${sy - 57} h16 M${f(x + 9)} ${sy - 51} h11" stroke="${DARK}" stroke-width="2"/>
          <path d="M${f(x + 8)} ${sy - 30} l18 0 l-4 -14z" fill="${MIDL}" ${ink(2)}/><circle cx="${f(x + 17)}" cy="${sy - 35}" r="1.8" fill="${DARK}"/></g>
          <!-- 비밀 레시피 쪽지 (치즈 조각 그림), 기울어지는 책 뒤에 숨어 있음 -->
          <g class="egg-book" id="eggRecipe"><rect class="hit" x="${f(x - 6)}" y="${sy - 116}" width="46" height="116" fill="transparent"/><g><rect x="${f(x)}" y="${sy - 110}" width="34" height="110" fill="${MID}" ${ink(3)}/>
          <path d="M${f(x)} ${sy - 98} h34 M${f(x)} ${sy - 93} h34 M${f(x)} ${sy - 16} h34 M${f(x)} ${sy - 11} h34" stroke="${TAN}" stroke-width="2"/>
          <rect x="${f(x + 6)}" y="${sy - 70}" width="22" height="18" fill="${TAN}"/></g></g></g>`;

                x += 38;
                continue;
            }

            const roll = r();

            // 눕혀 쌓은 낮은 책 더미
            if (roll < 0.07 && x < SX1 - 150) {
                const n = 2 + Math.floor(r() * 3);
                let y = sy;

                for (let i = 0; i < n; i++) {
                    const w = 64 + r() * 24;
                    const h = 14 + r() * 6;
                    const xx = x + (r() - 0.5) * 8;

                    books += `<rect x="${f(xx)}" y="${f(y - h)}" width="${f(w)}" height="${f(h)}" fill="${tones[(k + i) % 5]}" ${ink(2.5)}/>
            <path d="M${f(xx + 6)} ${f(y - h / 2)} h${f(w - 12)}" stroke="${MID}" stroke-width="1.5"/>`;

                    y -= h;
                }

                x += 96;
                k++;
                continue;
            }

            // 책 사이의 작은 선인장 화분
            if (roll < 0.1 && x < SX1 - 100) {
                books += `<path d="M${f(x + 6)} ${sy} l-4 -26 h40 l-4 26z" fill="${MIDL}" ${ink(2.5)}/><rect x="${f(x)}" y="${sy - 32}" width="44" height="8" fill="${MID}" ${ink(2)}/>
          <path d="M${f(x + 16)} ${sy - 32} v-46 q0 -8 6 -8 q6 0 6 8 v46z M${f(x + 16)} ${sy - 58} h-8 v-14 q0 -6 4 -6 q4 0 4 6z M${f(x + 28)} ${sy - 50} h8 v-12 q0 -6 -4 -6 q-4 0 -4 6z" fill="${MID}" ${ink(2.5)}/>`;

                x += 50;
                k++;
                continue;
            }

            const bw = 16 + r() * 22;
            const bh = 72 + r() * 36;

            // 기울어진 책
            if (r() < 0.06) {
                books += `<g transform="rotate(-11 ${f(x + bw)} ${sy})">${book(x, sy, bw, bh, k)}</g>`;
                x += bw + 16;
            } else {
                books += book(x, sy, bw, bh, k);
                x += bw + 1.5;
            }

            k++;
        }
    });

    const ladder = (() => {
        const A = [1318, 744];
        const B = [1400, 186];
        const C = [1384, 744];
        const D = [1464, 186];

        let s = `${lines(1300, 744, 130, 12, 5)}
      <polygon points="${A[0] - 6},${A[1]} ${A[0] + 6},${A[1]} ${B[0] + 6},${B[1]} ${B[0] - 6},${B[1]}" fill="${MIDL}" ${ink(3)}/>
      <polygon points="${C[0] - 6},${C[1]} ${C[0] + 6},${C[1]} ${D[0] + 6},${D[1]} ${D[0] - 6},${D[1]}" fill="${MIDL}" ${ink(3)}/>`;

        for (let t = 0.1; t < 0.97; t += 0.12) {
            const a = [lerp(A[0], B[0], t), lerp(A[1], B[1], t)];
            const b = [lerp(C[0], D[0], t), lerp(C[1], D[1], t)];
            s += `<rect x="${f(a[0] + 4)}" y="${f(a[1] - 5)}" width="${f(b[0] - a[0] - 8)}" height="9" fill="${TAN}" ${ink(2.5)}/>`;
        }

        return s;
    })();

    const bayB = `
    <path d="M${SX0 - 16} 736 L${SX1 + 16} 736 L${SX1 + 60} 760 L${SX0 - 50} 760Z" fill="url(#stL6)"/>
    <!-- 책장: 톱니 장식 처마, 홈 파인 옆 기둥, 뒤판, 아래에 그림자 진 선반, 받침대 + 다리 -->
    <rect x="${SX0 - 34}" y="${ST - 46}" width="${SX1 - SX0 + 68}" height="12" fill="${MID}" ${ink(4)}/>
    <rect x="${SX0 - 26}" y="${ST - 34}" width="${SX1 - SX0 + 52}" height="22" fill="${MIDL}" ${ink(4)}/>
    ${Array.from({ length: Math.floor((SX1 - SX0 + 40) / 22) }, (_, i) => `<rect x="${SX0 - 16 + i * 22}" y="${ST - 28}" width="10" height="10" fill="${DARK}"/>`).join('')}
    <rect x="${SX0 - 14}" y="${ST - 12}" width="${SX1 - SX0 + 28}" height="12" fill="${MID}" ${ink(3)}/>
    <rect x="${SX0 + 24}" y="${ST}" width="${SX1 - SX0 - 48}" height="${ROWS[3] - ST}" fill="${MID}"/>
    ${Array.from({ length: 11 }, (_, i) => `<path d="M${SX0 + 24 + i * 58} ${ST} V${ROWS[3]}" stroke="${DARK}" stroke-width="3"/>`).join('')}
    ${lines(SX0 + 24, ST, SX1 - SX0 - 48, ROWS[3] - ST, 3)}
    ${[ST, ...ROWS.slice(0, 3).map(y => y + 16)].map(y => lines(SX0 + 24, y, SX1 - SX0 - 48, 20, 6)).join('')}
    ${[SX0 + 24, SX1 - 48].map(x => lines(x, ST, 24, ROWS[3] - ST, 5)).join('')}
    ${ROWS.map(y => `<rect x="${SX0}" y="${y}" width="${SX1 - SX0}" height="16" fill="${MIDL}" ${ink(3)}/>${grain(SX0, y, SX1 - SX0, 16, 6, MID, 1.4)}<path d="M${SX0} ${y + 2} H${SX1}" stroke="${TAN}" stroke-width="2"/>`).join('')}
    ${[SX0, SX1 - 24].map(x => `<rect x="${x}" y="${ST}" width="24" height="${ROWS[3] + 16 - ST}" fill="${MIDL}" ${ink(4)}/>
      <path d="M${x + 8} ${ST + 10} V${ROWS[3] + 6} M${x + 16} ${ST + 10} V${ROWS[3] + 6}" stroke="${MID}" stroke-width="2.5"/>`).join('')}
    <rect x="${SX0 - 10}" y="${ROWS[3] + 16}" width="${SX1 - SX0 + 20}" height="26" fill="${MID}" ${ink(4)}/><path d="M${SX0 - 10} ${ROWS[3] + 22} H${SX1 + 10}" stroke="${MIDL}" stroke-width="2"/>
    ${[SX0, SX1 - 30].map(x => `<rect x="${x}" y="${ROWS[3] + 42}" width="30" height="14" fill="${MIDL}" ${ink(3)}/>`).join('')}
    ${books}${worn}${egg}
    ${ladder}
    <!-- 이스터에그: 위에 모자, 구석에 거미, 걸레받이 옆에 쥐 -->
    <g transform="translate(1340 68)"><g class="egg egg-hat" id="eggHat"><rect class="hit" x="630" y="0" width="140" height="64" fill="transparent"/><g>
      <path d="M640 46 q60 -14 120 0 q-8 12 -60 13 q-52 -1 -60 -13z" fill="${DARK}"/><path d="M672 46 L676 14 Q700 24 724 14 L728 46Z" fill="${DARK}"/>
      <path d="M676 38 h48" stroke="${MID}" stroke-width="5"/></g></g></g>
    <g transform="translate(1294 110)"><g class="egg egg-spider" id="eggSpider">
      <rect class="hit" x="190" y="20" width="72" height="160" fill="transparent"/>
      <path d="M190 70 l36 30 M262 70 l-36 30 M226 66 v34" stroke="${TAN}" stroke-width="1" opacity=".7"/>
      <path class="thread" d="M226 66 V150" stroke="${TAN}" stroke-width="1.5"/>
      <g class="sp"><circle cx="226" cy="156" r="9" fill="${DARK}"/><circle cx="226" cy="145" r="5" fill="${DARK}"/><path d="M214 150 l-10 -8 M214 158 l-12 2 M214 164 l-9 9 M238 150 l10 -8 M238 158 l12 2 M238 164 l9 9" stroke="${DARK}" stroke-width="2"/></g>
    </g></g>
    <g transform="translate(1110 -70)"><g class="egg egg-mouse" id="eggMouse">
      <path d="M1150 690 V650 Q1150 628 1172 628 Q1194 628 1194 650 V690Z" fill="${DARK}"/>
      <g class="m"><ellipse cx="1150" cy="680" rx="20" ry="11" fill="${MIDL}" ${ink(2)}/><circle cx="1136" cy="670" r="6" fill="${MIDL}" ${ink(2)}/><circle cx="1132" cy="679" r="2" fill="${DARK}"/><path d="M1170 682 q20 4 24 -8" fill="none" ${ink(2)}/></g>
      <rect class="hit" x="1100" y="620" width="124" height="74" fill="transparent"/>
    </g></g>`;

    // ---- 구역 C: 창문 아래 책상 (창문 자체는 이 자리에 겹쳐 놓은 HTML #win) ----
    const WIN = { x: 2880, y: 70, w: 240 }; // 높이는 3 : 4 비율로 정해진다 (.study-pan .wall-window와 맞춰 둘 것)
    const WB = WIN.y + WIN.w * 4 / 3; // 창문 아래쪽

    // 봉에 걸려 묶어 둔 커튼; dir -1 = 왼쪽, 1 = 오른쪽
    const curtain = (x, dir) => {
        const o = x;
        const t = o + dir * 70;

        return `<path d="M${o} 40 L${t} 40 Q${t + dir * 6} 200 ${o + dir * 30} 300 Q${t + dir * 10} 380 ${t} ${WB + 60} L${o} ${WB + 60} Q${o - dir * 4} 380 ${o + dir * 16} 300 Q${o - dir * 8} 200 ${o} 40Z" fill="${MIDL}" ${ink(4)}/>
      <path d="M${o + dir * 22} 48 Q${o + dir * 30} 180 ${o + dir * 26} 296 M${o + dir * 46} 48 Q${o + dir * 50} 180 ${o + dir * 34} 296 M${o + dir * 26} 310 Q${o + dir * 30} 400 ${o + dir * 22} ${WB + 56} M${o + dir * 46} 310 Q${o + dir * 54} 400 ${o + dir * 52} ${WB + 56}" fill="none" stroke="${MID}" stroke-width="3"/>
      <path d="M${o + dir * 8} 292 q${dir * 22} 14 ${dir * 44} 0" fill="none" stroke="${TAN}" stroke-width="5"/>`;
    };

    const map = `<g transform="rotate(-2 3320 240)">
      <path d="M3226 150 l40 4 l30 -4 l40 3 l50 -3 l30 4 l-2 40 l4 50 l-3 40 l2 34 l-44 2 l-40 -3 l-50 3 l-36 -2 l-20 2 l2 -40 l-4 -46 l3 -44z" fill="${TAN}" ${ink(3)}/>
      <path d="M3240 300 q40 -40 80 -20 t90 -60" fill="none" stroke="${MID}" stroke-width="4"/>
      <path d="M3250 200 l14 -22 l14 22 M3274 206 l12 -18 l12 18 M3360 186 l16 -24 l16 24" fill="${MIDL}" ${ink(2)}/>
      <path d="M3262 260 q30 -30 60 -10 q30 20 60 -30" fill="none" ${ink(2.5)} stroke-dasharray="7 6"/>
      <path d="M3376 214 l12 12 M3388 214 l-12 12" ${ink(4)}/>
      ${nail(3232, 158)}${nail(3414, 158)}</g>`;

    const wallShelf = `<g transform="translate(-50 0)">
    <rect x="2560" y="276" width="230" height="14" fill="${MIDL}" ${ink(3)}/>${lines(2560, 290, 230, 10, 5)}
    <path d="M2580 290 v30 l26 -30z M2770 290 v30 l-26 -30z" fill="${MID}" ${ink(2.5)}/>
    <path d="M2584 276 v-46 q0 -8 8 -8 h20 q8 0 8 8 v46z" fill="${MIDL}" ${ink(2.5)}/><rect x="2588" y="240" width="28" height="18" fill="${TAN}" ${ink(1.5)}/><rect x="2590" y="216" width="24" height="8" fill="${DARK}"/>
    <path d="M2634 276 v-34 q0 -8 8 -8 h16 q8 0 8 8 v34z" fill="${MID}" ${ink(2.5)}/><rect x="2638" y="250" width="24" height="14" fill="${TAN}" ${ink(1.5)}/>
    <rect x="2684" y="214" width="18" height="62" fill="${TAN}" ${ink(2.5)}/><rect x="2702" y="222" width="16" height="54" fill="${MID}" ${ink(2.5)}/>
    <g transform="rotate(14 2738 276)"><rect x="2722" y="216" width="16" height="60" fill="${MIDL}" ${ink(2.5)}/></g></g>`;

    // 놋쇠 손잡이 서랍 세 개, 판넬 옆면, 받침대
    const pedestal = (x0) => {
        let s = `<rect x="${x0}" y="600" width="320" height="160" fill="${MID}" ${ink(5)}/>`;

        [604, 656, 708].forEach(y => {
            s += `<rect x="${x0 + 14}" y="${y + 6}" width="292" height="40" fill="${MIDL}" ${ink(3)}/>
        <path d="M${x0 + 14} ${y + 46} V${y + 6} H${x0 + 306}" fill="none" stroke="${TAN}" stroke-width="2"/>${pull(x0 + 160, y + 22)}`;
        });

        return s + `<rect x="${x0 - 6}" y="760" width="332" height="16" fill="${MIDL}" ${ink(4)}/>`;
    };

    const bayC = `
    <!-- 커튼 봉, 모서리 장식이 있는 창틀, 받침대 위 창턱 -->
    ${curtain(2840, -1)}${curtain(3160, 1)}
    <rect x="${WIN.x - 30}" y="${WIN.y - 24}" width="${WIN.w + 60}" height="${WB - WIN.y + 48}" fill="${MIDL}" ${ink(4)}/>
    ${grainV(WIN.x - 30, WIN.y - 24, 30, WB - WIN.y + 48, 1, MID, 1.6)}${grainV(WIN.x + WIN.w, WIN.y - 24, 30, WB - WIN.y + 48, 1, MID, 1.6)}
    ${[[WIN.x - 30, WIN.y - 24], [WIN.x + WIN.w, WIN.y - 24]].map(([x, y]) => `<rect x="${x}" y="${y}" width="30" height="24" fill="${MID}" ${ink(3)}/><circle cx="${x + 15}" cy="${y + 12}" r="6" fill="none" ${ink(2)}/>`).join('')}
    <rect x="${WIN.x - 6}" y="${WIN.y - 6}" width="${WIN.w + 12}" height="${WB - WIN.y + 12}" fill="${DARK}"/>
    <rect x="${WIN.x - 46}" y="${WB + 18}" width="${WIN.w + 92}" height="16" fill="${MIDL}" ${ink(4)}/><path d="M${WIN.x - 46} ${WB + 22} h${WIN.w + 92}" stroke="${TAN}" stroke-width="2"/>
    ${[WIN.x - 20, WIN.x + WIN.w + 4].map(x => `<path d="M${x} ${WB + 34} h16 v10 q0 14 -16 14z" fill="${MID}" ${ink(2.5)}/>`).join('')}
    <path d="M2760 40 H3240" ${ink(6)}/><circle cx="2760" cy="40" r="8" fill="${MID}" ${ink(3)}/><circle cx="3240" cy="40" r="8" fill="${MID}" ${ink(3)}/>
    ${map}${wallShelf}
    <!-- 책상: 서랍장 두 개, 그늘진 다리 공간, 가운데 서랍이 있는 앞판, 두꺼운 몰딩 상판 -->
    <path d="M2560 776 L3440 776 L3500 800 L2500 800Z" fill="url(#stL6)"/>
    ${pedestal(2584)}${pedestal(3096)}
    <rect x="2904" y="600" width="192" height="176" fill="${DARK}"/>${lines(2904, 600, 192, 176, 6)}
    <rect x="2560" y="560" width="880" height="40" fill="${MID}" ${ink(6)}/>
    <path d="M2560 566 H3440" stroke="${TAN}" stroke-width="2"/>
    <rect x="2930" y="566" width="140" height="28" fill="${MIDL}" ${ink(3)}/><path d="M2996 574 h8 v6 l-4 8 l-4 -8z" fill="${DARK}"/>
    <polygon points="2640,500 3360,500 3440,560 2560,560" fill="${MIDL}" ${ink(6)}/>
    ${[0.2, 0.36, 0.52, 0.7, 0.86].map(t => {
        const y = lerp(500, 560, t);
        const x0 = lerp(2640, 2560, t);
        const x1 = lerp(3360, 3440, t);
        return `<path d="${wav(x0 + 30 + R() * 80, y, x1 - x0 - 140 - R() * 80, 1.2, false)}" fill="none" stroke="${MID}" stroke-width="2"/>`;
    }).join('')}
    <polygon points="2640,500 3360,500 3440,560 2560,560" fill="none" ${ink(6)}/>
    <!-- 석유등, 깃펜 꽂힌 잉크병, 펼쳐진 장부 -->
    ${shadow(2706, 520, 34, 6, 5)}
    <path d="${ell(2700, 516, 28, 7)}" fill="${MID}" ${ink(2.5)}/>
    <path d="M2682 514 q-8 -34 18 -44 q26 10 18 44z" fill="${MIDL}" ${ink(2.5)}/><path d="M2690 492 q10 -8 20 0" fill="none" stroke="${TAN}" stroke-width="2"/>
    <rect x="2690" y="462" width="20" height="10" fill="${DARK}"/>
    <path d="M2692 462 q-10 -18 0 -34 q-5 -16 0 -32 h16 q5 16 0 32 q10 16 0 34z" fill="${TAN}" ${ink(2.5)}/>
    <path d="M2700 446 q-6 -10 0 -20 q6 10 0 20z" fill="${DARK}"/>
    <path d="M2766 520 h30 v-24 q0 -8 -8 -8 h-14 q-8 0 -8 8z" fill="${DARK}"/><rect x="2774" y="482" width="14" height="8" fill="${MID}"/>
    <path d="M2782 488 L2836 404 q12 2 6 22 L2788 490z" fill="${TAN}" ${ink(2.5)}/><path d="M2800 466 l14 -4 M2808 452 l14 -4 M2816 438 l14 -4" stroke="${MID}" stroke-width="2"/>
    <g transform="rotate(-3 3290 520)">
      <polygon points="3214,512 3290,506 3290,540 3206,546" fill="${TAN}" ${ink(2.5)}/><polygon points="3290,506 3366,512 3374,546 3290,540" fill="${TAN}" ${ink(2.5)}/>
      ${[516, 522, 528, 534].map(y => `<path d="M3222 ${y} l60 -4 M3298 ${y - 4} l60 4" stroke="${MID}" stroke-width="1.6"/>`).join('')}
      <path d="M3290 506 v34" ${ink(3)}/></g>
    <g id="tileLayer"></g>`;

    // ---- 빛: 구역마다 빛 웅덩이가 있다; 점점 굵어지는 어두운 선의 고리, 구역 안으로 잘림 ----
    const LIGHT = [[BAY[0], 470, 540, 390], [BAY[1], 440, 545, 420], [BAY[2], 470, 540, 400]];
    const shade = LIGHT.map((l, b) => `<g clip-path="url(#stClip${b})">${lightPool('stL', l, `M${b * 1200 - 20} -20h1240V${H + 20}h-1240Z`)}</g>`).join('');
    const clips = [0, 1, 2].map(b => `<clipPath id="stClip${b}"><rect x="${b * 1200}" y="-20" width="1200" height="${H + 40}"/></clipPath>`).join('');

    svg.innerHTML = `
    <defs>${linePats('stL')}${clips}</defs>
    ${shell}
    ${bayA}${bayB}${bayC}
    ${lamp(BAY[0])}${lamp(BAY[1])}
    <g pointer-events="none">${shade}</g>`;

    // ---- 창밖 풍경 (피날레에서만 보임): 같은 세 톤으로 그린 사막의 석양.
    //      위로 갈수록 어두워지는 선 하늘, 구름 띠에 가린 낮은 해, 두 줄의 메사, 지평선까지
    //      뻗은 길, 사와로 선인장, 그리고 긴 그림자를 드리우고 길 위에 선 사람(#person). ----
    // 수배 포스터와 같은 방식으로 그린다: 캔버스에 밝기만으로 (부드러운 그라데이션, 연필 획,
    // 낡은 가장자리), 그다음 moodify()가 세 톤 + 잉크 선으로 바꾼다 — 선은 음영에서 나오므로,
    // 고정된 줄무늬 패턴이 아니라 포스터처럼 굵기가 달라진다.
    // 레이어 두 장: 땅, 그리고 사람 (위에 오려 얹은 것이라 나타났다가 걸어갈 수 있다).
    const VW = 240;
    const VH = 320;
    const VK = 4; // 창문으로 다가가도 선명하도록 4배로 그림
    const VPITCH = 16; // 960 × 1280 캔버스에서의 잉크 선 간격 (확대하면 거리의 8px와 비슷)

    // 밝기 l의 따뜻한 회색 (0 어두움 … 1 밝음): l 값에 따라 moodify에서 단색 톤이 될지 잉크 선이 될지 정해진다
    const L = (l, a = 1) => {
        const v = clamp(l) * 255;
        return `rgba(${Math.min(255, v * 1.05) | 0},${v | 0},${v * 0.88 | 0},${a})`;
    };

    const grad = (o, y0, y1, stops) => {
        const g = o.createLinearGradient(0, y0, 0, y1);
        stops.forEach(([t, l]) => g.addColorStop(t, L(l)));
        return g;
    };

    const shape = (o, pts, fill) => {
        o.beginPath();
        pts.forEach(([x, y], i) => (i ? o.lineTo(x, y) : o.moveTo(x, y)));
        o.closePath();
        o.fillStyle = fill;
        o.fill();
    };

    const viewCanvas = draw => canvas(VW * VK, VH * VK, o => {
        o.scale(VK, VK);
        draw(o);
    });

    const land = viewCanvas(o => {
        const pen = pencil(o, 41, 0.42);
        const thin = { passes: 2, jit: 0.7, alpha: 1, color: L(0.1) };

        // 하늘: 위는 어둡고, 지평선 위 노을 쪽으로 밝아짐
        o.fillStyle = grad(o, 0, 214, [[0, 0.38], [0.3, 0.56], [0.62, 0.74], [0.86, 0.86], [1, 0.92]]);
        o.fillRect(0, 0, VW, 214);

        // 낮게 뜬 해: 단색 밝은 원반과 그 둘레의 부드러운 후광 (후광은 가는 선의 고리가 됨)
        const halo = o.createRadialGradient(120, 176, 40, 120, 176, 70);
        halo.addColorStop(0, L(0.93));
        halo.addColorStop(1, L(0.93, 0));
        o.fillStyle = halo;
        o.fillRect(0, 100, VW, 120);
        o.fillStyle = L(1);
        o.beginPath();
        o.arc(120, 176, 40, 0, 7);
        o.fill();
        o.save();
        o.strokeStyle = L(0.5);
        o.lineWidth = 2.4;
        o.beginPath();
        o.arc(120, 176, 40, 0, 7);
        o.stroke();
        o.restore();

        // 해를 가로지르는 구름 띠, 포스터의 괘선처럼 잉크로
        [[62, 108, 150], [126, 186, 150], [84, 114, 162], [136, 176, 162], [48, 100, 188], [150, 194, 186]]
            .forEach(([x0, x1, y]) => pen.line(x0, y, x1, y, { w: 7.5, passes: 2, jit: 0.8, alpha: 1, color: L(0.1) }));

        // 새
        [[44, 70, 6], [62, 58, 5], [190, 92, 6]].forEach(([x, y, s]) => {
            pen.line(x, y, x + s, y - s * 0.8, thin);
            pen.line(x + s, y - s * 0.8, x + s * 2, y, thin);
        });

        // 먼 산줄기: 꼭대기가 평평한 메사, 뒤에서 빛을 받음 — 위로 갈수록 밝고 (아지랑이), 그늘진 면은 더 어둡게
        shape(o, [[0, 214], [10, 214], [16, 196], [52, 196], [58, 214], [96, 214], [100, 204], [118, 204], [122, 214], [168, 214], [176, 190], [218, 190], [226, 214], [VW, 214], [VW, 238], [0, 238]],
            grad(o, 188, 238, [[0, 0.8], [1, 0.66]]));

        shape(o, [[16, 196], [52, 196], [58, 214], [34, 214]], grad(o, 196, 214, [[0, 0.62], [1, 0.54]]));
        shape(o, [[176, 190], [218, 190], [226, 214], [198, 214]], grad(o, 190, 214, [[0, 0.62], [1, 0.54]]));

        // 가까운 산줄기: 지층이 보이는 뷰트
        shape(o, [[0, 230], [30, 230], [38, 212], [74, 212], [84, 232], [150, 232], [158, 220], [182, 220], [190, 236], [VW, 236], [VW, 262], [0, 262]],
            grad(o, 212, 262, [[0, 0.6], [1, 0.46]]));

        shape(o, [[38, 212], [74, 212], [84, 232], [58, 232]], grad(o, 212, 232, [[0, 0.44], [1, 0.36]]));
        [[40, 72, 218], [44, 78, 224], [160, 184, 226], [6, 28, 240], [196, 232, 244]].forEach(([x0, x1, y]) => pen.line(x0, y, x1, y, { w: 2, passes: 1, jit: 0.5, alpha: 1, color: L(0.12) }));

        // 사막 바닥: 내 쪽으로 올수록 어두워짐
        o.fillStyle = grad(o, 248, VH, [[0, 0.62], [0.35, 0.5], [1, 0.38]]);
        o.fillRect(0, 248, VW, VH - 248);

        // 지평선까지 뻗은 길, 해와 만나는 곳은 밝게
        shape(o, [[116, 248], [124, 248], [178, VH], [62, VH]], grad(o, 248, VH, [[0, 0.98], [0.5, 0.86], [1, 0.76]]));
        pen.line(116, 249, 62, VH, { w: 1.8, passes: 2, jit: 0.6, alpha: 0.9, color: L(0.3) });
        pen.line(124, 249, 178, VH, { w: 1.8, passes: 2, jit: 0.6, alpha: 0.9, color: L(0.3) });
        pen.line(118, 258, 104, VH, { w: 1.4, passes: 1, jit: 0.6, alpha: 0.7, color: L(0.55) });
        pen.line(122, 258, 140, VH, { w: 1.4, passes: 1, jit: 0.6, alpha: 0.7, color: L(0.55) });

        // 땅 해칭, 아래 가장자리 쪽일수록 진하게
        pen.hatch(0, 286, 62, 34, { gap: 4, alpha: 0.4, lw: 1.3, slope: 0.4 });
        pen.hatch(178, 280, 62, 40, { gap: 4, alpha: 0.4, lw: 1.3, slope: -0.4 });

        // 덤불
        [[20, 272], [200, 266], [34, 300], [214, 304], [88, 262], [160, 270]].forEach(([x, y]) => {
            o.fillStyle = L(0.12);
            o.beginPath();
            o.moveTo(x - 8, y);
            o.quadraticCurveTo(x - 4, y - 10, x, y - 2);
            o.quadraticCurveTo(x + 4, y - 10, x + 8, y);
            o.closePath();
            o.fill();
        });

        // 사와로 선인장: 단색 잉크, 해를 향한 쪽에 얇은 빛 테두리
        const saguaro = (x, y, s, flip) => {
            o.save();
            o.translate(x, y);
            o.scale(s * flip, s);
            o.fillStyle = L(0.1);

            const arm = (pts) => {
                o.beginPath();
                pts.forEach(([px, py], i) => (i ? o.lineTo(px, py) : o.moveTo(px, py)));
                o.closePath();
                o.fill();
            };

            o.beginPath();
            o.moveTo(-7, 0);
            o.lineTo(-7, -78);
            o.quadraticCurveTo(-7, -87, 0, -87);
            o.quadraticCurveTo(7, -87, 7, -78);
            o.lineTo(7, 0);
            o.closePath();
            o.fill();
            arm([[-7, -34], [-19, -34], [-25, -40], [-25, -62], [-20, -68], [-15, -62], [-15, -46], [-7, -46]]);
            arm([[7, -46], [17, -46], [23, -52], [23, -66], [18, -72], [13, -66], [13, -56], [7, -56]]);
            o.strokeStyle = L(0.6);
            o.lineWidth = 1.6;
            o.lineCap = 'round';
            o.beginPath();
            o.moveTo(5, -4);
            o.lineTo(5, -78);
            o.moveTo(21, -52);
            o.lineTo(21, -65);
            o.stroke();
            o.restore();
        };

        saguaro(30, 300, 0.95, -1);
        saguaro(212, 284, 0.7, 1);

        // 포스터처럼 낡은 가장자리: 모서리가 그늘로 가라앉음 (더 굵은 선이 됨)
        const age = o.createRadialGradient(VW / 2, VH * 0.55, VH * 0.34, VW / 2, VH * 0.55, VH * 0.78);
        age.addColorStop(0, L(0.3, 0));
        age.addColorStop(1, L(0.3, 0.55));
        o.fillStyle = age;
        o.fillRect(0, 0, VW, VH);
    });

    const figure = viewCanvas(o => {
        const pen = pencil(o, 77, 0.42);

        // 내 쪽으로 드리운 긴 그림자, 점점 옅어짐
        shape(o, [[110, 287], [130, 287], [152, VH], [94, VH]], grad(o, 287, VH, [[0, 0.32], [1, 0.48]]));
        o.fillStyle = L(0.1);

        // 다리
        shape(o, [[107, 289], [110, 258], [114, 258], [116, 289]], L(0.1));
        shape(o, [[126, 289], [123, 258], [119, 258], [117, 289]], L(0.1));

        // 더스터 코트
        o.beginPath();
        o.moveTo(120, 206);
        o.quadraticCurveTo(104, 208, 100, 226);
        o.lineTo(93, 274);
        o.quadraticCurveTo(106, 280, 120, 280);
        o.quadraticCurveTo(134, 280, 147, 274);
        o.lineTo(140, 226);
        o.quadraticCurveTo(136, 208, 120, 206);
        o.fill();

        // 머리 + 모자: 포스터 초상화와 같은 구성 (챙, 둥근 크라운, 중간 톤 띠)
        o.beginPath();
        o.ellipse(120, 198, 8, 9, 0, 0, 7);
        o.fill();
        o.beginPath();
        o.ellipse(120, 192, 19, 3.6, 0, 0, 7);
        o.fill();
        o.beginPath();
        o.moveTo(110.5, 192);
        o.lineTo(112, 178);
        o.quadraticCurveTo(120, 182, 128, 178);
        o.lineTo(129.5, 192);
        o.closePath();
        o.fill();
        o.fillStyle = L(0.62);
        o.fillRect(110.8, 187.4, 18.4, 2.4);

        // 반다나 + 코트와 이음새를 따라 역광 테두리 (해가 뒤에 있으므로)
        shape(o, [[113, 207], [127, 207], [120, 216]], L(0.62));
        const rim = { w: 1.5, passes: 1, jit: 0.4, alpha: 1, color: L(0.66) };
        pen.line(120, 216, 120, 276, rim);
        pen.line(108, 226, 102, 270, rim);
        pen.line(132, 226, 138, 270, rim);
        pen.line(100.5, 227, 94, 272, { ...rim, color: L(0.8) });
        pen.line(139.5, 227, 146, 272, { ...rim, color: L(0.8) });
    });

    const outsideEl = winEl.querySelector('.outside');
    const viewImg = (src, cls, id) => Object.assign(document.createElement('img'), { src, className: cls, alt: '', draggable: false, ...(id ? { id } : {}) });

    outsideEl.replaceChildren(
        viewImg(moodify(land, VW * VK, VH * VK, VPITCH), 'win-view'),
        viewImg(moodify(figure, VW * VK, VH * VK, VPITCH, HT.lo, HT.hi, true), 'win-view person', 'person'));

    // 퍼즐 타일은 그늘보다 위에 두어 잘 보이게
    const tileLayer = svg.querySelector('#tileLayer');
    svg.appendChild(tileLayer);

    // 전경: 구역 사이의 어두운 기둥 두 개, 방보다 조금 빨리 이동
    front.innerHTML = [1200, 2400].map(x => `<rect x="${x - 70}" y="0" width="140" height="${H}" fill="${DARK}"/>
    <rect x="${x - 70}" y="0" width="12" height="${H}" fill="${MID}"/>`).join('');

    // ---- 이스터에그 + 낡은 책 (이전과 같은 동작) ----
    const wornEl = $('wornBook');

    hotspot(wornEl, '닳은 책', () => {
        showTip(null);
        openComicBook();
    });

    // 책등에 제목 없음: 호버하면 수배 포스터와 같은 "?"만 보인다
    wornEl.addEventListener('pointermove', e => showTip('?', e.clientX, e.clientY));
    wornEl.addEventListener('pointerleave', () => showTip(null));
    const eggLine = { eggRecipe: '책 뒤에 쪽지가 숨어 있어요. "비밀 레시피 — 뭐든 모짜렐라 치즈를 올리면 된다."', eggHat: '누군가 모자를 두고 갔네요. 아직 따뜻합니다.', eggSpider: '…거미도 이 집 단골인가 봐요.', eggMouse: '찍찍. 생쥐가 지켜보고 있었어요.' };

    Object.entries(eggLine).forEach(([id, line]) => {
        const el = $(id);
        sayOnHover(el, line); // 처음만이 아니라 호버할 때마다 (예전엔 다른 줄에 가려진 대사가 영영 사라졌음)

        // 낡은 책과 같은 호버: 커서 옆에 "?"만
        el.addEventListener('pointermove', e => showTip('?', e.clientX, e.clientY));
        el.addEventListener('pointerleave', () => showTip(null));
    });

    // ---- 책상 위 퍼즐 타일 ----
    const TX = 2870;
    const TY = 500; // 첫 칸의 중심; 칸 간격은 130

    const tiles = CONTENT.initials.map((letter, i) => {
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', 'tile');

        g.innerHTML = `<rect x="-46" y="-40" width="104" height="96" fill="${DARK}" opacity=".6"/>
      <rect class="face" x="-52" y="-48" width="104" height="96" fill="${TAN}" ${ink(4)}/>
      <rect x="-42" y="-38" width="84" height="76" fill="none" ${ink(2)}/>
      <text x="0" y="22" text-anchor="middle" font-family="Rye" font-size="62" fill="${DARK}">${letter}</text>`;

        tileLayer.appendChild(g);
        hotspot(g, `글자 조각 ${letter}`, () => pickTile(i));
        return g;
    });

    const layout = () => tiles.forEach((t, i) => {
        const slot = puzzle.order.indexOf(i);
        const up = puzzle.pick === slot;
        t.style.transform = `translate(${TX + slot * 130}px, ${up ? TY - 24 : TY}px)`;
        t.classList.toggle('picked', up);
    });

    layout();

    function pickTile(i) {
        if (puzzle.solved || roomEl.classList.contains('locked')) {
            return;
        }

        const slot = puzzle.order.indexOf(i);

        if (puzzle.pick < 0 || puzzle.pick === slot) {
            puzzle.pick = puzzle.pick === slot ? -1 : slot;
            sound.play('tilePick');
            layout();
            return;
        }

        const a = puzzle.pick;
        puzzle.pick = -1;
        [puzzle.order[a], puzzle.order[slot]] = [puzzle.order[slot], puzzle.order[a]];
        sound.play('tileSwap');
        layout();

        if (puzzle.order.join('') === '012') {
            setTimeout(() => sound.play('solve'), 250);
            setTimeout(finale, 600);
        }
    }

    // 창문이 열림 → 시선이 창문으로 다가간다: 화면 위 창문 위치를 기준으로 확대하고 (시선은
    // 책상 쪽을 향한 상태) 가운데로 옮겨서, 창문이 화면 높이 대부분을 채울 때까지
    const zoomEl = $('studyZoom');

    function zoomToWindow() {
        const { s, vw, oy } = size;
        const WIN_C = { x: WIN.x + WIN.w / 2, y: WIN.y + WIN.w * 4 / 3 / 2, h: WIN.w * 4 / 3 };
        const off = clamp(BAY[2] - vw / 2, 0, W - vw); // 책상 구역을 보는 시점, 스크롤 자세와 동일
        const cx = (WIN_C.x - off) * s;
        const cy = WIN_C.y * s + oy; // 화면 위 창문 중심
        const k = clamp(innerHeight * 0.72 / (WIN_C.h * s), 1.2, 4); // 창문이 최종적으로 화면 높이의 약 72%가 됨
        const tx = innerWidth / 2 - cx * k;
        const ty = innerHeight / 2 - cy * k;
        zoomEl.style.transform = `translate(${f(tx)}px, ${f(ty)}px) scale(${k.toFixed(3)})`;
    }

    function finale() {
        puzzle.solved = true;
        svg.classList.add('tiles-solved');

        tiles.forEach((t, k) => setTimeout(() => {
            t.style.transition = 'transform .9s, opacity .9s';
            t.style.opacity = 0;
            t.style.transform += ' translateY(30px)';
        }, k * 120));

        studyGoDesk();

        setTimeout(() => {
            winEl.classList.add('open');
            sound.play('window');
            zoomToWindow();
        }, 500);

        setTimeout(() => {
            $('person').classList.add('in');
            sound.fadeBgm(0, 2.5); // 사람이 나타나면 음악이 조용히 사라진다
            sayNow(LINES.end.kr, 6500);
        }, 1900);

        setTimeout(() => $('person').classList.add('away'), 4600);

        setTimeout(() => {
            $('end').hidden = false;
            sound.fadeBgm(1, 3); // 엔딩: 다시 음악이 돌아온다
            $('restart').focus();
        }, 9600);
    }

    // ---- 스크롤 → 진행도 (부드럽게) → 시선이 향하는 곳 ----
    // 구역마다 스크롤 일정 구간 동안 멈춰 있고, 그 사이에서는 시선이 부드럽게 돈다
    const KEYS = [[0, 0], [0.12, 0], [0.42, 1], [0.58, 1], [0.88, 2], [1, 2]]; // [진행도, 구역]

    const bayAt = p => {
        const i = Math.max(1, KEYS.findIndex(([k]) => p <= k));
        const [p0, b0] = KEYS[i - 1];
        const [p1, b1] = KEYS[i];
        return lerp(b0, b1, smooth(clamp((p - p0) / (p1 - p0))));
    };

    let here = -1;
    let size = { s: 1, vw: 1, oy: 0 };
    const said = new Set(); // 이번 방문에서 이미 나온 대사

    // 이번 방문에서 책장 / 책상을 처음 마주할 때
    function arrive(bay) {
        const locked = roomEl.classList.contains('locked');
        const key = bay === 2 && locked ? 'early' : bay;

        if (bay === 0 || said.has(key)) {
            return;
        }

        said.add(key);

        if (bay === 1) {
            sayNow('유난히 닳은 책 한 권이 보여요. 눌러서 꺼내 보세요.', 4200);
        } else {
            sayNow(locked ? '퍼즐을 맞추기엔 아직 이른 것 같아요… 다른 가게부터 둘러보세요.' : '책상 위에 글자 조각이 놓여 있어요. 두 개를 차례로 누르면 자리가 바뀝니다.', 4800);
        }
    }

    const driver = scrollDriver(roomEl, p => {
        const b = bayAt(p);
        const off = clamp(lerp(BAY[0], BAY[2], b / 2) - size.vw / 2, 0, W - size.vw); // 시야의 왼쪽 끝, 그림 단위
        pan.style.transform = `translate3d(${f(-off * size.s)}px, ${f(size.oy)}px, 0)`;
        front.style.transform = `translate3d(${f((0.175 * (W - size.vw) - 1.35 * off) * size.s)}px, ${f(size.oy)}px, 0)`;
        const at = Math.abs(b - Math.round(b)) < 0.04 ? Math.round(b) : -1;

        if (at !== here && (here = at) >= 0) {
            arrive(at);
        }
        // 방을 나감: 창문에서 물러남
    }, () => {
        here = -1;
        said.clear();
        zoomEl.style.transform = '';
    });

    // 높이를 채움 (아주 넓은 화면에서는 너비를 채움)
    function measure() {
        const s = Math.max(innerHeight / H, innerWidth / W);

        for (const el of [pan, front]) {
            Object.assign(el.style, { width: `${f(W * s)}px`, height: `${f(H * s)}px` });
        }

        size = { s, vw: innerWidth / s, oy: (innerHeight - H * s) / 2 };
        driver.redraw();
    }

    measure();
    addEventListener('resize', measure);
    studyGoDesk = () => roomEl.scrollTo({ top: roomEl.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
}
