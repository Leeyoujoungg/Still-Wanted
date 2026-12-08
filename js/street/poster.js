// 포스터 클로즈업
'use strict';

/* ---------- 포스터 클로즈업: 카메라가 포스터로 다가간다; 다른 곳을 클릭하면 물러난다 ---------- */
let zoomed = null;
let gazetteSaid = false;

function posterPose(it, pos, look) {
    boardGroup.localToWorld(look.set(it.p.x, it.p.y, it.z0));
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const dist = Math.max((it.h / 0.74) / 2 / half, (it.p.w / 0.86) / 2 / (half * camera.aspect));
    pos.copy(look).addScaledVector(BOARD_N, dist);
    look.y -= it.h * 0.05; // 포스터를 조금 높게 두어 자막에 가리지 않게
}

async function zoomIn(it) {
    if (busy || zoomed) {
        return;
    }

    busy = true;
    setHover(null);
    zoomed = it;
    hush(); // 떠 있던 (또는 대기 중이던) 대사는 게시판 것이지 이 포스터 것이 아니므로
    posterPose(it, cam.focusPos, cam.focusLook);

    await tween(950, e => {
        cam.focus = e;
    });

    busy = false;

    // 포스터 대사는 포스터에 다가가 있는 동안 계속 떠 있고, 물러나면 사라진다
    if (zoomed === it) {
        say(it.p.rumor, null, 600000);
    }

    updateHint(true);
}

async function zoomOut(next) {
    if (!zoomed || busy) {
        return;
    }

    busy = true;
    hush(); // 포스터 대사는 포스터와 함께 사라진다

    await tween(800, e => {
        cam.focus = 1 - e;
    });

    zoomed = null;
    busy = false;
    updateHint(true);

    if (next) {
        zoomIn(next); // 다른 포스터를 클릭함: 바로 그쪽으로 이동
    }
}
