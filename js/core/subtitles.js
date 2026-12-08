// 자막과 툴팁
'use strict';

/* ---------- UI: 자막, 단서 ---------- */
/* 자막은 하나씩 차례로 나온다: 한 줄은 최소한 읽을 수 있을 만큼(readMs) 떠 있고,
   먼저 들어온 줄은 지금 줄을 끊지 않고 대기열에서 기다린다.
   opt.tag: 같은 태그의 줄은 쌓이지 않고 서로 교체된다 (예: 치킨 개수). */
const SUB_FADE = 200; // .sub { transition: opacity .2s }와 맞춰 둘 것
const SUB_SPEED = 1.5; // 모든 자막은 각 say()에 적힌 시간보다 1.5배 짧게 떠 있다
const readMs = kr => clamp(1400 + kr.length * 85, 2200, 9000);
const subQ = [];
let subCur = null;
let subTimer = 0;
let subSwapping = false;

function subShow(line) {
    const el = $('sub');
    subCur = line;
    line.at = performance.now();
    el.textContent = line.kr; // 한국어만: 영어 줄(en)은 더 이상 표시하지 않음
    el.style.opacity = 1;
    subPlan();
}

// 지금 줄을 언제 내릴지: 유지 시간이 끝날 때, 또는 다른 줄이 기다리면 읽힌 직후
function subPlan() {
    clearTimeout(subTimer);

    if (!subCur) {
        return;
    }

    const left = subCur.at + (subQ.length ? subCur.min : subCur.hold) - performance.now();
    subTimer = setTimeout(subNext, Math.max(0, left));
}

function subNext() {
    if (subSwapping) {
        return;
    }

    subSwapping = true;
    clearTimeout(subTimer);
    $('sub').style.opacity = 0;

    setTimeout(() => {
        subSwapping = false;
        subCur = null;

        if (subQ.length) {
            subShow(subQ.shift());
        }
    }, reduce ? 0 : SUB_FADE);
}

function say(kr, en, hold = 5200, opt = {}) {
    const line = { kr, tag: opt.tag || null, min: readMs(kr) / SUB_SPEED };
    line.hold = Math.max(hold / SUB_SPEED, line.min);

    // 이미 떠 있음: 더 오래 유지만 함
    if (subCur && !subSwapping && subCur.kr === kr) {
        subCur.at = performance.now();
        subPlan();
        return;
    }

    if (subQ.some(q => q.kr === kr)) {
        return; // 이미 대기 중
    }

    // 같은 종류의 줄 (계속 바뀌는 개수): 그 자리에서 텍스트만 교체
    if (subCur && !subSwapping && line.tag && subCur.tag === line.tag) {
        $('sub').textContent = kr;
        Object.assign(subCur, line, { at: performance.now() });
        subPlan();
        return;
    }

    const same = line.tag ? subQ.findIndex(q => q.tag === line.tag) : -1;

    if (same >= 0) {
        subQ[same] = line;
    } else {
        subQ.push(line);
    }

    if (!subCur && !subSwapping) {
        subShow(subQ.shift());
    } else {
        subPlan();
    }
}

// 방을 나갈 때: 대기 중이던 줄은 버리고 지금 줄은 페이드아웃
function hush() {
    subQ.length = 0;

    if (subCur) {
        subNext();
    }
}

// 지금 보고 있는 것 / 하고 있는 것에 묶인 줄: 차례를 기다리지 않고 끼어든다,
// 그래서 이미 다른 데로 넘어간 뒤에 뒤늦게 나오는 일이 없다
function sayNow(kr, hold) {
    // 이미 떠 있음: 유지
    if (subCur && !subSwapping && subCur.kr === kr) {
        say(kr, null, hold);
        return;
    }

    hush();
    say(kr, null, hold);
}

// 호버 대사 (이스터에그): 호버할 때마다 나오지만, 떠 있거나 대기 중일 때와 막 사라진 직후에는 다시 안 나옴
function sayOnHover(el, line) {
    let last = -Infinity;

    el.addEventListener('mouseenter', () => {
        const now = performance.now();

        if (now - last < 6000) {
            return;
        }

        last = now;
        sayNow(line, readMs(line) + 600);
    });
}

function narrate(key) {
    const L = LINES[key];

    if (L) {
        say(L.kr, L.en, 6500);
    }
}

const tip = $('tip');

function showTip(text, x, y) {
    if (!text) {
        tip.hidden = true;
        return;
    }

    tip.textContent = text;
    tip.classList.toggle('q', text === '?'); // 포스터 호버: 라벨 대신 둥근 "?" 배지
    tip.hidden = false;
    tip.style.left = Math.max(12, Math.min(x + 16, innerWidth - tip.offsetWidth - 12)) + 'px';
    tip.style.top = Math.max(12, Math.min(y + 18, innerHeight - tip.offsetHeight - 12)) + 'px';
}
