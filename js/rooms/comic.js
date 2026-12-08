// 낡은 만화책
'use strict';

/* ---------- 책장에서 꺼낸 낡은 만화책: 눈앞의 실제 책.
   면 순서 (읽는 순서): 표지 · 속표지 · 사진 찍은 페이지들 · 마지막 페이지 (첫 이니셜).
   각 장은 두 면(앞 / 뒤)을 갖고 책등에 붙어 있다. 인쇄된 만화처럼
   오른쪽에서 왼쪽으로 읽는다: 안 읽은 장은 "왼쪽"에 있고, 페이지를 넘기면 왼쪽 장이 오른쪽으로 넘어간다.
   닫혀 있을 땐 표지만 가운데에 있다; 펼치면 책이 옆으로 밀려 양면 펼침이 가운데에 온다. ---------- */
let closeComicBook = () => false; // 아래에서 설정; 무언가를 닫았으면 true 반환 (Esc / 나가기에서 사용)
let openComicBook = () => { };

function buildComicBook() {
    const openEl = $('cbOpen');
    const book = $('cbook');
    const { title, pages, cover } = CONTENT.comic;
    const page = (inner, cls = 'cb-paper') => `<div class="cb-face ${cls}">${inner}</div>`;

    const faces = [
        page(`<img alt="${title} 1권 표지" draggable="false">`, 'cb-cover'),
        page(`<div class="cb-titlepage"><b class="kr">${title}</b><span class="mono">1</span></div>`),
        ...pages.map((src, k) => page(`<img src="${src}" alt="${title} ${k + 1}쪽" draggable="false">`)),
        page(`<div class="cb-last"><b class="cb-sign">${CONTENT.initials[0]}</b></div>`),
    ];

    if (faces.length % 2) {
        faces.push(page('')); // 모든 장에는 뒷면이 필요
    }

    let html = '<div class="cb-board" aria-hidden="true"></div>';

    for (let k = 0; k < faces.length; k += 2) {
        html += `<div class="cb-leaf"><div class="cb-side front">${faces[k]}</div><div class="cb-side back">${faces[k + 1]}</div></div>`;
    }

    book.innerHTML = html;
    const els = [...book.querySelectorAll('.cb-leaf')];

    // 표지 사진을 사이트 룩으로 다시 그림 (거리보다 밝은 범위: 사진이 대부분 중간 톤이라서)
    const src = new Image();

    src.onload = () => {
        book.querySelector('.cb-cover img').src = moodify(src, 600, 900, 10, 0.16, 0.72);
    };

    src.src = cover;

    let turned = 0;
    let settle = 0; // turned: 오른쪽으로 넘어간 장의 수

    // 왼쪽 더미: 다음에 읽을 장이 맨 위 · 오른쪽 더미: 마지막으로 넘긴 장이 맨 위
    function layout() {
        els.forEach((el, k) => {
            el.classList.toggle('over', k < turned);
            el.style.zIndex = k < turned ? 10 + k : 10 + els.length - k;
        });

        book.classList.toggle('closed', turned === 0);
        book.classList.toggle('done', turned === els.length);
    }

    function turn(d) {
        const k = d > 0 ? turned : turned - 1;

        if (k < 0 || k >= els.length) {
            return;
        }

        turned += d;
        sound.play('page');
        layout();
        els[k].style.zIndex = 100; // 넘어가는 동안 양쪽 더미보다 위에
        clearTimeout(settle);
        settle = setTimeout(layout, reduce ? 0 : 900);

        if (turned === els.length) {
            setTimeout(() => {
                sound.clue('Y');
                sayNow(`책 맨 뒤에 '${CONTENT.initials[0]}'라고 적혀 있어요.`, 4200);
            }, reduce ? 0 : 700);
        }
    }

    // 닫힘: 아무 데나 클릭하면 표지가 열림 · 그다음 왼쪽 절반은 다음 장으로 (끝에서는 책을 덮음), 오른쪽 절반은 이전 장으로
    book.addEventListener('click', e => {
        const r = book.getBoundingClientRect();

        if (turned && e.clientX >= r.left + r.width / 2) {
            turn(-1);
        } else if (turned < els.length) {
            turn(1);
        } else {
            closeBook();
        }
    });

    let closeTimer = 0;

    function openBook() {
        if (!openEl.hidden) {
            return;
        }

        clearTimeout(closeTimer);
        turned = 0;
        layout();
        openEl.hidden = false;
        void openEl.offsetWidth; // 닫힌 상태에서 시작해야 transition이 실행된다
        openEl.classList.add('open');
        $('cbClose').focus({ preventScroll: true });
        sayNow('표지를 눌러 펼쳐 보세요. 왼쪽 쪽을 누르면 넘어갑니다.', 3600);
    }

    function closeBook(instant) {
        if (openEl.hidden) {
            return false;
        }

        openEl.classList.remove('open');
        clearTimeout(closeTimer);

        if (!instant) {
            sound.play('bookClose');
        }

        const done = () => {
            openEl.hidden = true;
            turned = 0;
            layout();
        };

        if (instant || reduce) {
            done();
        } else {
            closeTimer = setTimeout(done, 600);
        }

        $('wornBook').focus({ preventScroll: true });
        return true;
    }

    openComicBook = openBook;
    closeComicBook = closeBook;
    $('cbClose').addEventListener('click', () => closeBook());

    // 책 바깥 클릭
    openEl.addEventListener('click', e => {
        if (e.target === openEl) {
            closeBook();
        }
    });

    // RTL(오른쪽→왼쪽): ← 다음 장, → 이전 장
    openEl.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft' && turned < els.length) {
            turn(1);
        }

        if (e.key === 'ArrowRight') {
            turn(-1);
        }
    });
}
