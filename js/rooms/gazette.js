// 신문사 (광고, 신문 지면, 신문사 방)
'use strict';

const controllerSVG = paint(`<svg viewBox="0 0 120 70" aria-hidden="true"><g><path d="M30 12 H90 A26 26 0 0 1 90 64 Q78 64 70 52 H50 Q42 64 30 64 A26 26 0 0 1 30 12Z" fill="url(#hatch)" stroke="#2b241c" stroke-width="3"/><path d="M22 38 H42 M32 28 V48" stroke="#2b241c" stroke-width="5"/><circle cx="84" cy="32" r="5" fill="#2b241c"/><circle cx="96" cy="44" r="5" fill="#2b241c"/></g></svg>`);

/* 게임 무드 광고 그림. p5: 빨강·검정 예고장 — 제목 뒤로 퍼지는 광선, 제목은
   오려 붙인 "협박장" 글자 (글자마다 상자·글꼴·기울기가 다름), 그리고 단순한 눈가면. */
function p5Art(ad) {
    const r = rng(505);
    const fonts = ['var(--west)', 'Georgia, serif', '"Black Han Sans", sans-serif', 'var(--mono)'];

    const word = w => [...w].map((ch, i) => {
        if (ch === ' ') {
            return '<i class="sp"></i>';
        }

        const style = ['a', 'b', 'c'][Math.floor(r() * 3)];
        return `<i class="${style}" style="font-family:${fonts[(i + Math.floor(r() * 4)) % 4]};transform:rotate(${((r() - 0.5) * 14).toFixed(1)}deg) translateY(${((r() - 0.5) * 6).toFixed(1)}px)">${ch}</i>`;
    }).join('');

    const [w1, ...rest] = (ad.en || ad.name).split(' ');

    return `<span class="p5-burst" aria-hidden="true"></span>
    <svg class="p5-mask" viewBox="0 0 120 50" aria-hidden="true"><path d="M4 14 Q30 2 60 14 Q90 2 116 14 Q114 38 86 42 Q70 44 60 30 Q50 44 34 42 Q6 38 4 14Z M24 22 Q34 16 46 24 Q36 32 24 22Z M96 22 Q86 16 74 24 Q84 32 96 22Z" fill="#111" fill-rule="evenodd"/></svg>
    <span class="p5-title" aria-hidden="true"><span>${word(w1)}</span><span>${word(rest.join(' '))}</span></span>
    <span class="p5-tag" aria-hidden="true">TAKE YOUR HEART</span>`;
}

/* rbx: 로블록스 — 전부 블록. 기울어진 정사각 블록 하나 (가운데에 네모 구멍)
   그리고 두툼한 정사각 타일로 짠 제목, 게임 속 블록처럼 약 15° 기울어짐. */
function rbxArt(ad) {
    const block = (x, y, s, a, fill) => `<g transform="translate(${x} ${y}) rotate(${a})">
    <path d="M${-s / 2} ${-s / 2}h${s}v${s}h${-s}z M${-s / 7} ${-s / 7}v${s * 2 / 7}h${s * 2 / 7}v${-s * 2 / 7}z" fill="${fill}" fill-rule="evenodd" stroke="#1d1813" stroke-width="3"/></g>`;

    const title = [...(ad.en || ad.name)].map((ch, i) => `<i style="transform:rotate(${i % 2 ? -15 : -9}deg)">${ch}</i>`).join('');

    return `<svg class="rbx-blocks" viewBox="0 0 80 80" aria-hidden="true">${block(40, 40, 50, -15, '#1d1813')}</svg>
    <span class="rbx-title" aria-hidden="true">${title}</span>`;
}

function buildGazette() {
    const ads = CONTENT.games.slice().sort((a, b) => b.love - a.love);

    ads.forEach((ad, k) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ad' + (k === 0 ? ' big' : '') + (ad.theme ? ` ad-${ad.theme}` : '');

        // 게임 정보는 모두 광고 안에 찍혀 있다; 클릭은 확대만 한다 (buildGazetteRoom)
        const art = ad.theme === 'p5' ? p5Art(ad) : ad.theme === 'rbx' ? rbxArt(ad) : (k < 2 ? controllerSVG : '');

        b.innerHTML = `<span class="no">No.${k + 1}</span>${art}<span class="name kr"></span>
      ${ad.hours ? `<span class="hours">${ad.hours} HOURS PLAYED</span>` : ''}
      <span class="note kr"></span>`;

        b.querySelector('.name').textContent = ad.name;
        b.querySelector('.note').textContent = ad.note;
        b.setAttribute('aria-label', `광고 No.${k + 1} ${ad.name} 크게 보기`);
        $(`adSlot${k + 1}`).appendChild(b);
    });

    sayOnHover($('eggJ'), "갈고리 모양 글자 조각… 'J'일까?");
    $('eggJ').addEventListener('mouseenter', () => sound.clue('J'));
    buildGazetteRoom();
}

/* ---------- 신문사 방: 식당과 같은 분위기 (어두운 바탕, 황갈색 형태, 세로 잉크 선, 조명 하나).
   스크롤하면 눈높이가 책상 높이에서 올라가 편집장 책상을 내려다보게 된다; 그 위의 접힌
   신문을 클릭할 수 있게 되고, 지면(#gzOpen)이 두 롤 사이에서 옆으로 펼쳐져 평평한 페이지가 된다. ---------- */
let closeGazettePaper = () => false; // 아래에서 설정; 무언가를 닫았으면 true 반환 (Esc / 나가기에서 사용)

function buildGazetteRoom() {
    const roomEl = $('room-gazette');
    const svg = $('gazetteArt');
    const openEl = $('gzOpen');
    const W = 1280;
    const H = 896;
    const CX = 640;
    const lerpP = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
    const mix = (A, B, t) => A.map((v, i) => (Array.isArray(v) ? mix(v, B[i], t) : lerp(v, B[i], t)));
    const poly = pts => pts.map(q => `${f(q[0])},${f(q[1])}`).join(' ');

    // 사각형 [뒤-왼쪽, 뒤-오른쪽, 앞-오른쪽, 앞-왼쪽] 안의 한 점 (u 가로, v 뒤→앞)
    const inQuad = (Q, u, v) => lerpP(lerpP(Q[0], Q[1], u), lerpP(Q[3], Q[2], u), v);
    const sub = (Q, u0, u1, v0, v1) => [inQuad(Q, u0, v0), inQuad(Q, u1, v0), inQuad(Q, u1, v1), inQuad(Q, u0, v1)];

    // 책상 기준 자세: LOW = 들어올 때 (눈높이, 상판은 얇은 띠), HIGH = 스크롤 후 (내려다봄)
    const LOW = { top: [[330, 498], [950, 498], [1090, 556], [190, 556]] };
    const HIGH = { top: [[360, 322], [920, 322], [1150, 640], [130, 640]] };
    const LIGHT = [CX, 500, 660, 350];

    // ---- 어둠 속 인쇄소: 인쇄기, 활자 상자, 줄에 걸어 말리는 종이, 창문 ----
    const typeCase = (x, y) => {
        let s = `<rect x="${x}" y="${y}" width="230" height="250" fill="${DARK}"/>`;

        for (let r = 0; r < 6; r++) {
            for (let c = 0; c < 3; c++) {
                const dx = x + 12 + c * 72;
                const dy = y + 12 + r * 39;

                s += `<rect x="${dx}" y="${dy}" width="62" height="30" fill="${MIDL}" stroke="${DARK}" stroke-width="3"/>
        <rect x="${dx + 25}" y="${dy + 12}" width="12" height="5" fill="${DARK}"/>`;
            }
        }

        return s;
    };

    const drying = [[700, 120, 74, 96], [790, 124, 64, 88], [870, 118, 78, 100]].map(([x, y, w, h], k) =>
        `<g transform="rotate(${k % 2 ? 2 : -2} ${x + w / 2} ${y})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${MIDL}" stroke="${DARK}" stroke-width="3"/>
      <rect x="${x + 8}" y="${y + 10}" width="${w - 16}" height="10" fill="${DARK}"/>
      ${[30, 42, 54, 66, 78].map(yy => `<rect x="${x + 8}" y="${y + yy}" width="${(w - 20) * (yy % 24 ? 1 : 0.6)}" height="4" fill="${MID}"/>`).join('')}
      <path d="M${x + w / 2 - 4} ${y - 6} v12 M${x + w / 2 + 4} ${y - 6} v12" stroke="${DARK}" stroke-width="3"/></g>`).join('');

    const room = `
    <rect width="${W}" height="${H}" fill="${MID}"/>
    ${Array.from({ length: 28 }, (_, k) => `<rect x="${k * 48}" y="0" width="6" height="520" fill="${DARK}"/>`).join('')}
    <rect width="${W}" height="46" fill="${DARK}"/>
    <rect y="452" width="${W}" height="16" fill="${MIDL}" stroke="${DARK}" stroke-width="4"/>
    <rect y="520" width="${W}" height="${H - 520}" fill="${DARK}"/>
    <!-- 수동 인쇄기: 틀, 압판, 큰 바퀴 -->
    <g fill="${DARK}" stroke="${DARK}" stroke-width="4">
      <path d="M60 520 V170 h40 v40 h140 v-40 h40 V520 h-40 V300 h-140 V520z"/>
      <rect x="90" y="300" width="160" height="26" fill="${MIDL}"/>
      <rect x="120" y="210" width="100" height="70" fill="${MIDL}"/>
      <rect x="40" y="380" width="260" height="30"/>
    </g>
    <circle cx="350" cy="300" r="78" fill="none" stroke="${DARK}" stroke-width="12"/>
    <path d="M350 222 V378 M272 300 H428 M295 245 L405 355 M405 245 L295 355" stroke="${DARK}" stroke-width="6"/>
    <circle cx="350" cy="300" r="14" fill="${MIDL}" stroke="${DARK}" stroke-width="4"/>
    <!-- 줄에 집게로 걸어 말리는 종이 -->
    <path d="M660 112 Q800 130 980 110" fill="none" stroke="${DARK}" stroke-width="3"/>
    ${drying}
    <!-- 활자 상자 장 -->
    ${typeCase(1010, 200)}
    <!-- 창문, 바깥은 밤 -->
    <rect x="490" y="150" width="150" height="200" fill="${DARK}" stroke="${DARK}" stroke-width="12"/>
    <rect x="500" y="160" width="130" height="180" fill="url(#gzL5)"/>
    <path d="M565 150 V350 M490 250 H640" stroke="${DARK}" stroke-width="8"/>
    <!-- 빛이 나오는 매달린 조명 -->
    <path d="M${CX} 46 V98" stroke="${DARK}" stroke-width="4"/>
    <path d="M${CX - 32} 98 h64 l22 38 h-108z" fill="${DARK}"/>
    <rect x="${CX - 40}" y="136" width="80" height="6" fill="${TAN}"/>
    <rect width="${W}" height="${H}" fill="url(#gzL6)"/>`; // 방은 그늘 속에 둔다: 배경일 뿐이다

    svg.innerHTML = `
    <defs>${linePats('gzL')}</defs>
    <rect width="${W}" height="${H}" fill="${DARK}"/>
    ${room}
    <g id="gzDesk" stroke-linecap="square" stroke-linejoin="miter"></g>
    <g class="gz-paper" id="gzPaper"></g>
    <g pointer-events="none">${lightPool('gzL', LIGHT, `M-20 -20H${W + 20}V${H + 20}H-20Z`)}</g>`;

    const deskG = svg.querySelector('#gzDesk');
    const paperG = svg.querySelector('#gzPaper');

    function drawDesk(c) {
        const top = mix(LOW.top, HIGH.top, c);
        const [, , fr, fl] = top;
        const ink = `stroke="${DARK}" stroke-width="6"`;
        const lip = lerp(22, 30, c); // 책상 상판 앞쪽 모서리 두께
        const fla = [fl[0], fl[1] + lip];
        const fra = [fr[0], fr[1] + lip];

        // 바닥까지 내려오는 앞판, 서랍 두 개
        const panel = [fla, fra, [fr[0] - 20, H + 20], [fl[0] + 20, H + 20]];
        const dw = fr[0] - fl[0];
        const dy = fla[1] + 26;
        const dh = lerp(70, 90, c);

        const drawer = (u0, u1) => `<rect x="${f(fl[0] + dw * u0)}" y="${f(dy)}" width="${f(dw * (u1 - u0))}" height="${f(dh)}" fill="${MIDL}" ${ink}/>
      <rect x="${f(fl[0] + dw * (u0 + u1) / 2 - 18)}" y="${f(dy + dh / 2 - 5)}" width="36" height="10" fill="${DARK}"/>`;

        const seams = [0.3, 0.62].map(t => {
            const a = inQuad(top, 0, t);
            const b = inQuad(top, 1, t);
            return `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`;
        }).join('');

        // 상판 위의 잉크병 + 깃펜, 그리고 대충 쌓인 오래된 종이 더미
        const s = lerp(0.55, 1, c);
        const iw = inQuad(top, 0.84, 0.5);
        const st = sub(top, 0.06, 0.24, 0.3, 0.78);

        deskG.innerHTML = `
      <polygon points="${poly(panel)}" fill="${MID}" ${ink}/>
      ${drawer(0.08, 0.44)}${drawer(0.56, 0.92)}
      <polygon points="${poly([fl, fr, fra, fla])}" fill="${MID}" ${ink}/>
      <polygon points="${poly(top)}" fill="${MIDL}"/>
      <path d="${seams}" stroke="${MID}" stroke-width="4"/>
      <polygon points="${poly(top)}" fill="none" ${ink}/>
      <polygon points="${poly(st.map(([x, y]) => [x + 6, y + 6]))}" fill="${MID}" stroke="${DARK}" stroke-width="3"/>
      <polygon points="${poly(st)}" fill="${TAN}" stroke="${DARK}" stroke-width="3"/>
      <g transform="translate(${f(iw[0])} ${f(iw[1])}) scale(${f(s)})">
        <path d="M-22 0 h44 v-30 q0 -10 -12 -10 h-20 q-12 0 -12 10z" fill="${DARK}"/>
        <rect x="-10" y="-48" width="20" height="10" fill="${DARK}"/>
        <path d="M4 -44 L58 -128 q10 4 2 22 L10 -40z" fill="${TAN}" stroke="${DARK}" stroke-width="3"/>
      </g>`;

        // 빛 속의 접힌 신문, 살짝 돌아가 있음
        const P = sub(top, 0.33, 0.67, 0.2, 0.82).map(([x, y], i) => [x + [6, -4, 8, -6][i], y]);
        const line = (u0, u1, v0, v1, fill) => `<polygon points="${poly(sub(P, u0, u1, v0, v1))}" fill="${fill}"/>`;
        let cols = '';

        [[0.08, 0.46], [0.54, 0.92]].forEach(([u0, u1], c2) => {
            // 글줄; 세 줄마다 문단 끝처럼 짧게 끝남
            for (let k = 0; k < 8; k++) {
                const v = 0.36 + k * 0.075;

                if (c2 === 1 && v < 0.64) {
                    continue; // 오른쪽 단 위: 사진 칸
                }

                cols += line(u0, u1 - (k % 3 === 2 ? 0.14 : 0), v, v + 0.03, MID);
            }
        });

        // 두 단 사이 중앙선: 두 번째 어두운 띠에서 시작 (제호를 가로지르지 않음)
        const fold0 = inQuad(P, 0.5, 0.28);
        const fold1 = inQuad(P, 0.5, 0.95);

        paperG.innerHTML = `
      <polygon points="${poly(P.map(([x, y]) => [x + 10, y + 10]))}" fill="${DARK}" opacity=".55"/>
      <polygon points="${poly(P)}" fill="${TAN}" stroke="${DARK}" stroke-width="5"/>
      ${line(0.08, 0.92, 0.07, 0.2, DARK)}
      ${line(0.08, 0.92, 0.25, 0.28, DARK)}
      ${cols}
      ${line(0.54, 0.92, 0.36, 0.62, `url(#gzL3)`)}
      <path d="M${f(fold0[0])} ${f(fold0[1])}L${f(fold1[0])} ${f(fold1[1])}" stroke="${MIDL}" stroke-width="4"/>`;
    }

    // ---- 스크롤 → 자세: 책상이 시야로 올라온다; 다 올라오면 신문을 펼칠 수 있다 ----
    let landed = false;
    let landSaid = false;

    scrollDriver(roomEl, p => {
        drawDesk(smooth(clamp(p / 0.85)));

        if (p >= 0.84 === landed) {
            return;
        }

        landed = !landed;
        svg.classList.toggle('landed', landed);

        // 지금 할 일 안내가 입장 대사보다 우선: 뒤에서 기다리지 않고 바로 보여 준다
        if (landed && !landSaid) {
            landSaid = true;
            hush();
            say('책상 위에 오늘 자 신문이 접혀 있어요. 눌러서 펼쳐 보세요.', null, 4200);
        }
    }, () => {
        landed = false;
        svg.classList.remove('landed');
    });

    // ---- 신문 펼치기 / 접기 ----
    let closeTimer = 0;

    function openPaper() {
        if (!landed || !openEl.hidden) {
            return;
        }

        clearTimeout(closeTimer);
        openEl.hidden = false;
        openEl.scrollTop = 0;
        void openEl.offsetWidth; // 말린 상태에서 시작해야 transition이 실행된다
        openEl.classList.add('open');
        sound.play('paper');
        $('gzClose').focus({ preventScroll: true });
    }

    // ---- 광고: 수배 포스터처럼, 클릭하면 시선이 그쪽으로 다가간다 — 페이지 전체가 확대되어
    // 그 광고가 화면 가운데를 채운다. 아무 데나 클릭(또는 Esc)하면 다시 물러난다. ----
    const sheet = openEl.querySelector('.gz-sheet');
    let focused = null;

    function zoomTo(ad) {
        sheet.style.transform = ''; // 정지 상태의 페이지를 측정
        const sr = sheet.getBoundingClientRect();
        const r = ad.getBoundingClientRect();
        const s = Math.min(2.6, innerWidth * 0.86 / r.width, innerHeight * 0.8 / r.height);
        const ax = r.left + r.width / 2 - sr.left;
        const ay = r.top + r.height / 2 - sr.top; // 페이지 안에서 광고의 중심
        return `translate(${f(innerWidth / 2 - sr.left - s * ax)}px, ${f(innerHeight / 2 - sr.top - s * ay)}px) scale(${s.toFixed(3)})`;
    }

    function focusAd(ad) {
        focused = ad;
        openEl.classList.add('ad-zoom');
        sheet.style.transition = 'none';
        const t = zoomTo(ad);
        void sheet.offsetWidth;
        sheet.style.transition = '';
        sheet.style.transform = t;
    }

    function unfocusAd() {
        if (!focused) {
            return false;
        }

        focused = null;
        sheet.style.transform = '';

        setTimeout(() => {
            if (!focused) {
                openEl.classList.remove('ad-zoom');
            }
        }, reduce ? 0 : 900);

        return true;
    }

    sheet.querySelectorAll('.ad').forEach(ad => ad.addEventListener('click', () => focusAd(ad)));

    // 확대된 동안에는 다음 클릭이 어디든 물러나기만 한다
    openEl.addEventListener('click', e => {
        if (focused) {
            e.stopPropagation();
            unfocusAd();
        }
    }, true);

    addEventListener('resize', () => {
        if (focused) {
            sheet.style.transition = 'none';
            sheet.style.transform = zoomTo(focused);
            void sheet.offsetWidth;
            sheet.style.transition = '';
        }
    });

    function closePaper(instant) {
        if (openEl.hidden) {
            return false;
        }

        if (unfocusAd() && !instant) {
            return true; // Esc: 먼저 확대된 광고에서 물러남
        }

        if (instant) {
            openEl.classList.remove('ad-zoom');
            sheet.style.transform = '';
        }

        openEl.classList.remove('open');
        clearTimeout(closeTimer);

        if (instant) {
            openEl.hidden = true;
        } else {
            closeTimer = setTimeout(() => {
                openEl.hidden = true;
            }, reduce ? 0 : 1100);
        }

        if (!instant) {
            finish('gazette'); // 신문을 읽고 접음: 다음 가게로
        }

        return true;
    }

    closeGazettePaper = closePaper;

    hotspot(paperG, '신문 펼치기', e => {
        if (e.type === 'click' && e.detail > 0) {
            paperG.blur();
        }

        openPaper();
    });

    $('gzClose').addEventListener('click', () => closePaper());

    // 페이지 바깥 클릭
    openEl.addEventListener('click', e => {
        if (e.target === openEl) {
            closePaper();
        }
    });
}
