// 식당 방
'use strict';

/* ---------- 식당: 어두운 방, 조명 하나 아래의 테이블 (무드 02: 어두운 바탕, 황갈색 형태, 세로 잉크 선).
   스크롤하면 눈높이가 테이블 높이에서 올라가 테이블을 내려다보게 된다; 그러면 접시가 (홀 서빙 —
   손은 없이 접시만) 테이블 저편 어둠에서 내 쪽으로 미끄러져 나온다.
   1280 × 896 SVG 하나에 전부 담는다. 빛은 하프톤: 어두운 세로선의 고리가 점점 굵어지다가
   완전히 어두운 면으로 닫힌다. ---------- */
function buildDiner() {
    const roomEl = $('room-diner');
    const svg = $('dinerArt');
    const W = 1280;
    const H = 896;
    const CX = 640;

    // 테이블 기준 자세. LOW = 들어올 때: 눈높이, 상판은 얇게 기울어진 띠.
    // HIGH = 스크롤 후: 눈높이가 올라가 상판을 내려다봄 (스케치 2).
    // 방과 조명은 움직이지 않는다; 시점에 따라 테이블만 바뀐다.
    // top: 뒤-왼쪽, 뒤-오른쪽, 앞-오른쪽, 앞-왼쪽 · th: 앞쪽 모서리 두께
    // legs: [위-왼쪽 x, 위-오른쪽 x, 위 y, 아래-왼쪽 x, 아래-오른쪽 x]
    const LOW = {
        top: [[300, 482], [980, 482], [1140, 548], [140, 548]], th: 36,
        legs: [[320, 344, 520, 322, 346], [936, 960, 520, 938, 962], [154, 192, 584, 158, 196], [1088, 1126, 584, 1084, 1122]],
    };

    const HIGH = {
        top: [[330, 330], [950, 330], [1190, 648], [90, 648]], th: 42,
        legs: [[350, 374, 690, 352, 376], [906, 930, 690, 904, 928], [104, 156, 690, 116, 168], [1124, 1176, 690, 1112, 1164]],
    };

    const LIGHT = [CX, 500, 700, 360]; // 빛 웅덩이의 중심 x, y, 반지름 x, y (고정)

    // 접시가 출발하는 곳 (테이블 저편, 어둠 속)과 멈추는 곳 (테이블 중앙, HIGH 자세)
    const DISH_FROM = { y: 368, s: 0.45 };
    const DISH_TO = { y: 478, s: 0.86 };

    // ---- 어둠 속 술집: 벽, 뒤쪽 바, 창문. 어두운 선 사이로 일부만 살짝 보인다. ----
    function shelf(x0, x1, y, seed) {
        const r = rng(seed);
        let s = `<rect x="${x0 - 10}" y="${y}" width="${x1 - x0 + 20}" height="10" fill="${MID}" stroke="${DARK}" stroke-width="3"/>`;
        let x = x0;

        while (x < x1 - 16) {
            if (r() < 0.2) {
                s += `<path d="M${f(x)} ${y} l3 -24 h16 l3 24z" fill="${DARK}"/>`;
                x += 28;
                continue;
            }

            const w = 13 + r() * 9;
            const h = 36 + r() * 34;
            const nk = 5 + r() * 2;

            s += `<rect x="${f(x)}" y="${f(y - h * 0.64)}" width="${f(w)}" height="${f(h * 0.64)}" fill="${DARK}"/>
        <rect x="${f(x + w / 2 - nk / 2)}" y="${f(y - h)}" width="${f(nk)}" height="${f(h * 0.4)}" fill="${DARK}"/>
        <rect x="${f(x + 3)}" y="${f(y - h * 0.56)}" width="3" height="${f(h * 0.36)}" fill="${MIDL}"/>`;

            x += w + 5 + r() * 12;
        }

        return s;
    }

    const sconce = (x, y) => `<path d="M${x - 4} ${y + 24} v20 h8 v-20z M${x - 16} ${y + 24} h32" fill="${DARK}" stroke="${DARK}" stroke-width="4"/>
    <path d="M${x - 13} ${y + 22} q-2 -26 13 -34 q15 8 13 34z" fill="${MIDL}" stroke="${DARK}" stroke-width="3"/>
    <rect x="${x - 3}" y="${y - 4}" width="6" height="14" fill="${TAN}"/>`;

    const room = `
    <rect width="${W}" height="${H}" fill="${MID}"/>
    ${Array.from({ length: 28 }, (_, k) => `<rect x="${k * 48}" y="0" width="6" height="520" fill="${DARK}"/>`).join('')}
    <rect width="${W}" height="46" fill="${DARK}"/>
    <rect y="452" width="${W}" height="16" fill="${MIDL}" stroke="${DARK}" stroke-width="4"/>
    <rect y="520" width="${W}" height="${H - 520}" fill="${DARK}"/>
    <!-- 뒤쪽 바: 아치형 거울 틀, 술병 선반, 벽에 건 뿔 -->
    <path d="M24 452 V180 Q220 108 416 180 V452Z" fill="${DARK}"/>
    <path d="M44 452 V192 Q220 130 396 192 V452Z" fill="${MID}" stroke="${MIDL}" stroke-width="3"/>
    ${shelf(50, 390, 262, 11)}${shelf(50, 390, 352, 12)}${shelf(50, 390, 442, 13)}
    <g fill="${MIDL}" stroke="${DARK}" stroke-width="4"><path d="M120 92 q-46 -6 -70 -40 q34 22 72 22 z M320 92 q46 -6 70 -40 q-34 22 -72 22 z"/>
      <path d="M118 74 h204 v18 h-204z"/><path d="M200 66 h40 l-6 52 h-28z"/></g>
    <!-- 작은 액자 초상화 -->
    <rect x="806" y="150" width="70" height="88" fill="${MIDL}" stroke="${DARK}" stroke-width="8"/>
    <ellipse cx="841" cy="196" rx="18" ry="26" fill="${DARK}"/>
    <!-- 커튼 달린 창문, 바깥은 밤 -->
    <rect x="968" y="128" width="210" height="270" fill="${DARK}" stroke="${DARK}" stroke-width="12"/>
    <rect x="980" y="140" width="186" height="246" fill="url(#dnL5)"/>
    <path d="M1073 128 V398 M968 262 H1178" stroke="${DARK}" stroke-width="8"/>
    <path d="M940 112 q30 150 -4 300 h60 q-28 -150 6 -300z M1206 112 q-30 150 4 300 h-60 q28 -150 -6 -300z" fill="${MIDL}" stroke="${DARK}" stroke-width="4"/>
    <path d="M920 108 H1226" stroke="${DARK}" stroke-width="10"/>
    ${sconce(520, 270)}${sconce(1240, 300)}
    <!-- 빛이 나오는 매달린 조명 -->
    <path d="M${CX} 46 V98" stroke="${DARK}" stroke-width="4"/>
    <path d="M${CX - 32} 98 h64 l22 38 h-108z" fill="${DARK}"/>
    <rect x="${CX - 40}" y="136" width="80" height="6" fill="${TAN}"/>
    <rect width="${W}" height="${H}" fill="url(#dnL6)"/>`; // 방은 그늘 속에 둔다: 배경일 뿐이다

    // ---- 요리: 접시는 여기서 그리고, 치킨은 직접 그린 그림 (ASSETS.chicken, 640 × 377) ----
    // x, y, 회전, 크기, 좌우반전 — 줄 맞춤이 아닌 느슨한 더미: 고르지 않은 간격과 각도,
    const PIECES = [
        // 조각끼리 겹치고, 마지막 조각은 가운데에서 다른 조각들 위에 얹힘
        [-30, -60, 16, 0.86, -1], [86, -44, -9, 0.98, 1], [-124, -14, -24, 0.92, 1],
        [128, 20, 30, 0.84, -1], [-56, 32, 5, 1, -1], [24, -8, -15, 1.08, 1],
    ].slice(0, CONTENT.food.pieces);

    const CW = 172;
    const CH = CW * 377 / 640;

    const dish = `
    <path d="${ell(14, 34, 268, 112)}" fill="url(#dnL6)"/>
    <path d="${ell(0, 14, 252, 118)}" fill="${MID}" stroke="${DARK}" stroke-width="5"/>
    <path d="${ell(0, 0, 252, 118)}" fill="${TAN}" stroke="${DARK}" stroke-width="5"/>
    <path d="${ell(0, -2, 178, 80)}" fill="url(#dnL2)"/>
    <path d="${ell(0, 8, 172, 72)}" fill="${TAN}"/>
    <path d="${ell(0, -2, 178, 80)}" fill="none" stroke="${MID}" stroke-width="3"/>
    <text x="0" y="22" text-anchor="middle" font-family="Rye" font-size="66" fill="${DARK}" id="plateU" opacity="0">${CONTENT.initials[1]}</text>
    ${PIECES.map(([x, y, a, k, m]) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k * m} ${k})"><g class="chicken">
      <image href="${ASSETS.chicken}" x="${-CW / 2}" y="${f(-CH / 2)}" width="${CW}" height="${f(CH)}"/></g></g>`).join('')}
    <g class="steam" id="steam" fill="none" stroke="${TAN}" stroke-width="5" stroke-linecap="square">
      <path d="M-70 -110 q16 -24 0 -48 q-16 -24 0 -48"/><path d="M0 -124 q16 -24 0 -48 q-16 -24 0 -48"/><path d="M70 -110 q16 -24 0 -48 q-16 -24 0 -48"/>
    </g>`;

    svg.innerHTML = `
    <defs>${linePats('dnL')}</defs>
    <rect width="${W}" height="${H}" fill="${DARK}"/>
    ${room}
    <g id="dnTable" stroke-linecap="square" stroke-linejoin="miter"></g>
    <g id="dnDish" opacity="0"><g class="dish-in" id="dnDishIn">${dish}</g></g>
    <g pointer-events="none">${lightPool('dnL', LIGHT, `M-20 -20H${W + 20}V${H + 20}H-20Z`)}</g>`;

    const tableG = svg.querySelector('#dnTable');
    const dishG = svg.querySelector('#dnDish');
    const dishIn = svg.querySelector('#dnDishIn');
    const mix = (A, B, t) => A.map((v, i) => (Array.isArray(v) ? mix(v, B[i], t) : lerp(v, B[i], t)));
    const poly = pts => pts.map(q => `${f(q[0])},${f(q[1])}`).join(' ');
    const along = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

    function drawTable(c) {
        const top = mix(LOW.top, HIGH.top, c);
        const th = lerp(LOW.th, HIGH.th, c);
        const legs = mix(LOW.legs, HIGH.legs, c);
        const [bl, br, fr, fl] = top;
        const frD = [fr[0], fr[1] + th];
        const flD = [fl[0], fl[1] + th];
        let s = '';
        const ink = `stroke="${DARK}" stroke-width="6"`;

        // 뒷다리는 더 어둡게 (더 멀리 있으니까); 그다음 앞 모서리, 상판, 판자 이음새, 마지막으로 상판 외곽선
        legs.forEach(([tl, tr, ty, lb, rb], i) => {
            s += `<polygon points="${poly([[tl, ty], [tr, ty], [rb, H + 20], [lb, H + 20]])}" fill="${i < 2 ? DARK : MID}" ${ink}/>`;
        });

        const seams = [0.24, 0.47, 0.7].map(t => {
            const a = along(bl, br, t);
            const b = along(fl, fr, t);
            return `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`;
        }).join('');

        tableG.innerHTML = `${s}<polygon points="${poly([fl, fr, frD, flD])}" fill="${MID}" ${ink}/>
      <polygon points="${poly(top)}" fill="${MIDL}"/>
      <path d="${seams}" stroke="${MID}" stroke-width="4"/>
      <polygon points="${poly(top)}" fill="none" ${ink}/>`;
    }

    // ---- 스크롤 → 자세: 눈높이가 테이블 위로 올라가고, 접시가 어둠에서 내 쪽으로 미끄러져 나온다 ----
    const eo = t => 1 - Math.pow(1 - t, 3);
    let eaten = 0;
    let landed = false;
    let landSaid = false;

    scrollDriver(roomEl, p => {
        const d = clamp((p - 0.62) / 0.28);
        const e = eo(d);
        drawTable(smooth(clamp(p / 0.6)));
        dishG.setAttribute('opacity', d > 0 ? 1 : 0);
        dishG.setAttribute('transform', `translate(${CX} ${f(lerp(DISH_FROM.y, DISH_TO.y, e))}) scale(${f(lerp(DISH_FROM.s, DISH_TO.s, e))})`);

        if (e >= 0.98 === landed) {
            return; // 맨 끝이 아니어도 자리 잡은 것처럼 보이면 도착한 것으로 침
        }

        landed = !landed;
        svg.classList.toggle('landed', landed);

        if (!landed) {
            return;
        }

        dishIn.classList.remove('clink');
        void dishIn.getBBox();
        dishIn.classList.add('clink');
        sound.play('clink');

        if (!landSaid && eaten < PIECES.length) {
            landSaid = true;
            hush();
            say(`늘 먹던 ${CONTENT.food.name}${(CONTENT.food.name.charCodeAt(CONTENT.food.name.length - 1) - 0xac00) % 28 ? '이' : '가'} 나왔어요. 한 조각씩 눌러 보세요.`, 'Your usual. Go on, one piece at a time.', 4200);
        }
    }, () => {
        landed = false;
        svg.classList.remove('landed');
    });

    // ---- 먹기 ----
    const steam = svg.querySelector('#steam');

    svg.querySelectorAll('.chicken').forEach(ch => hotspot(ch, `${CONTENT.food.name} 한 조각`, e => {
        if (e.type === 'click' && e.detail > 0) {
            ch.blur(); // 마우스 클릭: 포커스를 남기지 않음
        }

        if (ch.classList.contains('gone') || !landed) {
            return;
        }

        ch.classList.add('gone');
        sound.play('eat');
        eaten++;

        // 조각은 조용히 사라지기만 한다; 빈 접시가 됐을 때만 대사가 나온다
        if (eaten === PIECES.length) {
            steam.classList.add('gone');
            svg.querySelector('#plateU').setAttribute('opacity', 1);
            sound.clue('U');
            say(`접시가 비었습니다. 바닥에 '${CONTENT.initials[1]}'라고 적혀 있네요.`, 'The plate is empty.');
            finish('diner');
        }
    }));
}
