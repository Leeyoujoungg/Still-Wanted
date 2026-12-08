// 입력 (스크롤, 키, 터치, 호버)
'use strict';

/* ---------- 입력: 스크롤 / 키 / 터치로 거리를 걷는다 ---------- */
let introShown = true;
let streetSaid = false;
let atStop = null;
let stopLock = 0;

function addScroll(dy) {
    if (busy || zoomed || !dy) {
        return;
    }

    const now = performance.now();

    if (now < stopLock) {
        return; // 여기까지 오게 한 스크롤의 나머지 관성은 무시
    }

    // 스크롤 한 번: 가게를 떠나 다시 길을 바라봄
    if (atStop) {
        cam.target = dy > 0 ? atStop.sOut : atStop.sIn;
        atStop = null;
        stopLock = now + 350;
        return;
    }

    const from = cam.target;
    const to = clamp(from + dy);
    const passed = stops.filter(st => (dy > 0 ? from < st.s && to >= st.s : from > st.s && to <= st.s));

    // 가게 앞에 도착: 가게를 마주 보고 멈춤
    if (passed.length) {
        atStop = dy > 0 ? passed[0] : passed[passed.length - 1];
        cam.target = atStop.s;
        stopLock = now + 500;
    } else {
        cam.target = to;
    }

    if (introShown && cam.target > 0.005) {
        introShown = false;
        $('intro').classList.add('out');
    }
}

addEventListener('wheel', e => {
    if (room) {
        return;
    }

    e.preventDefault();

    if (busy) {
        return;
    }

    if (zoomed) {
        if (e.deltaY > 0) {
            zoomOut();
        }

        return;
    }

    addScroll(e.deltaY * (e.deltaMode === 1 ? 0.012 : 0.00045));
}, { passive: false });

let touchY = null;

cvs.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') {
        touchY = e.clientY;
    }
});

addEventListener('pointerup', () => {
    touchY = null;
});

addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        if (closeGazettePaper() || closeComicBook()) { /* 신문을 접음 / 만화책을 돌려놓음 */ } else if (room) {
            exit();
        } else if (zoomed) {
            zoomOut();
        }

        return;
    }

    if (room || e.target.closest && e.target.closest('button, [role=button]')) {
        return;
    }

    if (zoomed) {
        if (['ArrowDown', 'PageDown', ' ', 'ArrowUp', 'PageUp'].includes(e.key)) {
            e.preventDefault();
            zoomOut();
        }

        return;
    }

    if (['ArrowDown', 'PageDown', ' '].includes(e.key)) {
        e.preventDefault();
        addScroll(0.06);
    }

    if (['ArrowUp', 'PageUp'].includes(e.key)) {
        e.preventDefault();
        addScroll(-0.06);
    }
});

/* 호버: 포인터가 포스터나 문 위에 있는 동안 계속 움직인다 (흔들림 / 삐걱임);
   포인터가 벗어나는 순간 제자리로 돌아가 멈춘다. updateHover()에서 매 프레임 다시 확인하는데,
   스크롤과 마우스 시차가 멈춰 있는 포인터 아래에서 카메라를 움직이기 때문이다. */
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const pointer = { x: 0, y: 0, inside: false, touch: false };
let hovered = null;

function pickAt(x, y) {
    ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects([...hitboxes, ...occluders], false)[0];
    return hit && hit.object.userData.item ? hit.object.userData.item : null;
}

function label(item) {
    return item.type === 'poster' ? '?' : null; // 포스터: "?" 배지 · 문: 라벨 없음 (호버하면 삐걱 열림)
}

function setHover(item) {
    if (hovered === item) {
        return;
    }

    if (hovered) {
        hovered.target = 0;
    }

    hovered = item;

    if (item) {
        item.target = item.type === 'door' ? 0.42 : 1;
    }
}

function updateHover() {
    if (!pointer.inside || pointer.touch || busy || room) {
        setHover(null);
        cvs.classList.remove('hot');
        showTip(null);
        return;
    }

    const item = pickAt(pointer.x, pointer.y);

    // 클로즈업: 포스터를 뺀 모든 곳이 돌아가는 길
    if (zoomed) {
        setHover(null);
        cvs.classList.toggle('hot', item !== zoomed);
        showTip(null);
        return;
    }

    setHover(item);
    cvs.classList.toggle('hot', !!item);
    showTip(item ? label(item) : null, pointer.x, pointer.y);
}

cvs.addEventListener('pointermove', e => {
    Object.assign(pointer, { x: e.clientX, y: e.clientY, inside: true, touch: e.pointerType === 'touch' });
    mouse.x = e.clientX / innerWidth - 0.5;
    mouse.y = e.clientY / innerHeight - 0.5;

    if (touchY !== null) {
        addScroll((touchY - e.clientY) * 0.0016);
        touchY = e.clientY;
    }
});

cvs.addEventListener('pointerleave', () => {
    pointer.inside = false;
    mouse.x = mouse.y = 0;
    updateHover();
});

cvs.addEventListener('click', e => {
    if (busy) {
        return;
    }

    const item = pickAt(e.clientX, e.clientY);

    if (zoomed) {
        if (item !== zoomed) {
            zoomOut(item && item.type === 'poster' ? item : null);
        }

        return;
    }

    if (!item) {
        return;
    }

    if (item.type === 'door') {
        enter(item);
    } else {
        zoomIn(item);
    }
});

function updateHint(force) {
    const s = cam.s;

    // 화면 안내문 없음: 자막만 말한다
    $('place').textContent = s < 0.12 ? '수배 포스터 게시판' : '서부 가게거리';

    // 게시판을 떠남: 게시판 대사는 남겨 두고, 거리 대사가 바로 나온다
    if (!streetSaid && s > 0.22) {
        streetSaid = true;
        hush();
        narrate('street');
    }

    // 신문사로 다가감: 자막으로 가리킨다
    const gz = doors.find(d => d.id === 'gazette');

    if (gz && !gazetteSaid && !visited.has('gazette') && camera.position.z < gz.z + 6.5) {
        gazetteSaid = true;
        say('왼쪽, 신문사 문이 열려 있어요. 신문부터 읽어 볼까요?', 'The Gazette is open on your left. Start with the papers.', 6000);
    }
}
