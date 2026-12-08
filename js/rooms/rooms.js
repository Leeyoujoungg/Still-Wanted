// 방 공용 (색 변환, 방문 기록, 다음 안내)
'use strict';

/* ---------- 방 ----------
   방 그림은 옛 종이 팔레트로 그리고 paint()가 변환한다:
   밝은 색 → 황갈색 선 톤 t1…t9 (선이 굵을수록 밝음), 어두운 색 → 단색 어두움. */
const NS = 'http://www.w3.org/2000/svg';

// 형태 먼저: 모든 채우기가 단색 톤 하나가 되고, 그 위에 hatch/cross 오버레이가 잉크 선을 더한다
const TONE = {
    '#f3ecdc': TAN, '#efe6cf': TAN, '#ece3d0': TAN,
    '#e0d3b8': MIDL, '#d9cbb0': MIDL, '#d4c19c': MIDL, '#cdbd9c': MIDL,
    '#bfae8a': MID, '#7a6b55': MID, '#c9b99a': MID,
};

const isDark = c => c === '#2b241c' || c === '#3a3026';

function paint(s) {
    s = s.replace(/<text\b[^>]*>/g, t => t.replace(/fill="(#[0-9a-f]{6})"/i, (m, c) => `fill="${isDark(c.toLowerCase()) ? DARK : TAN}"`));
    s = s.replace(/fill="#f6e6bf"/gi, 'fill="url(#glow)"');

    s = s.replace(/fill="(#[0-9a-f]{6})"/gi, (m, c) => {
        c = c.toLowerCase();
        return TONE[c] ? `fill="${TONE[c]}"` : isDark(c) ? `fill="${DARK}"` : m;
    });

    return s.replace(/stroke="(#[0-9a-f]{6})"/gi, (m, c) => `stroke="${c.toLowerCase() === '#ece3d0' ? TAN : DARK}"`);
}

const visited = new Set();
let room = null;
let busy = false;
let paused = false;

/* 가게를 끝냄 (신문을 읽음 / 접시를 비움): 다음에 갈 곳을 알려 주는 대사가 나온다.
   방을 나가면 대사가 꺼지므로, 거리로 돌아오면 다시 한 번 말한다. */
const finished = new Set();
let nextPending = false;

function nextLine() {
    if (!finished.has('gazette')) {
        return '이제 신문사에 들러 볼까요? 소문은 신문에서 시작됐대요.';
    }

    if (!finished.has('diner')) {
        return '이제 단골 식당에 가 볼까요? 거리의 다른 문도 열려 있어요.';
    }

    return '이제 마지막, 서재로 가 볼까요? 모은 글자를 맞춰 볼 차례예요.';
}

function finish(id) {
    if (finished.has(id)) {
        return;
    }

    finished.add(id);
    nextPending = true;
    say(nextLine(), null, 6000);
}

function hotspot(el, label, onClick) {
    el.classList.add('hot');
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', label);
    el.addEventListener('click', onClick);

    el.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick(e);
        }
    });
}
