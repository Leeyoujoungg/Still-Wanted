// 루프와 시작
'use strict';

/* ---------- 루프 ---------- */
function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.fov = innerWidth < innerHeight ? 68 : 52;
    camera.updateProjectionMatrix();
    const w = Math.round(innerWidth * dpr);
    const h = Math.round(innerHeight * dpr);
    rt.setSize(w, h);
    post.uniforms.uRes.value.set(w, h);
    post.uniforms.uPitch.value = Math.round((innerWidth < 640 ? 6 : 8) * dpr);
}

addEventListener('resize', resize);

const pos = v3();
const look = v3();
const side = v3();

// 패널 위쪽(3.82)과 메인 포스터 위쪽(3.25) 사이 어두운 띠의 게시판 높이 (로컬 단위)
const INTRO_Y = 3.53;
let introGone = false;

$('intro').addEventListener('transitionend', () => {
    if ($('intro').classList.contains('out')) {
        introGone = true;
    }
});

let last = performance.now();

function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (paused) {
        return;
    }

    cam.s += (cam.target - cam.s) * (reduce ? 1 : Math.min(1, dt * 5));

    if (Math.abs(cam.target - cam.s) < 1e-4) {
        cam.s = cam.target;
    }

    pathPose(cam.s, pos, look);
    side.copy(look).sub(pos).cross(camera.up).normalize();
    pos.addScaledVector(side, mouse.x * 0.35 * (1 - cam.focus));
    look.addScaledVector(side, mouse.x * 0.5 * (1 - cam.focus));
    look.y -= mouse.y * 0.5 * (1 - cam.focus);

    if (cam.focus > 0) {
        pos.lerp(cam.focusPos, cam.focus);
        look.lerp(cam.focusLook, cam.focus);
    }

    camera.position.copy(pos);
    camera.lookAt(look);
    camera.updateMatrixWorld();

    // 오프닝 타이틀을 메인 포스터 위 어두운 띠에 유지
    if (!introGone) {
        boardGroup.localToWorld(tmpC.set(0, INTRO_Y, 0.05)).project(camera);
        $('intro').style.top = ((1 - tmpC.y) / 2 * innerHeight).toFixed(1) + 'px';
    }

    updateHover();

    if (!busy) {
        updateHint();
    }

    const t = now / 1000;

    // 호버된 문은 살짝 열린 채 계속 삐걱이며 앞뒤로 움직인다
    for (const d of doors) {
        const want = d.target + (d === hovered ? 0.07 * Math.sin(t * 2.6) : 0);
        d.open += (want - d.open) * Math.min(1, dt * 7);
        d.hinge.rotation.y = d.open;
    }

    // 호버: 평평한 종이가 게시판에서 들리고 위쪽 핀을 축으로 뻣뻣하게 흔들린다
    for (const it of posters) {
        it.amp += (it.target - it.amp) * Math.min(1, dt * 6);

        if (it.amp < 0.001 && it.target === 0) {
            it.amp = 0;
        }

        const a = it.amp;
        it.pivot.position.z = it.z0 + a * 0.07;
        it.pivot.rotation.x = -a * (0.15 + 0.05 * Math.sin(t * 1.7 + it.p.seed));
        it.pivot.rotation.z = it.p.rot + a * 0.045 * Math.sin(t * 2.2 + it.p.seed);
        it.shadow.material.opacity = 0.16 + a * 0.14;
    }

    // 디버그: 하프톤 적용 전의 장면 보기
    if (window.__raw) {
        renderer.render(scene, camera);
        return;
    }

    renderer.setRenderTarget(rt);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
}

/* ---------- 시작 ---------- */
const fontsReady = document.fonts
    ? Promise.race([
        Promise.all([document.fonts.load('40px Rye'), document.fonts.load('800 40px "Nanum Myeongjo"', '가나다신문사식당서재'), document.fonts.load('14px "IBM Plex Mono"'), document.fonts.load('40px "Black Han Sans"', '신문사식당서재')]),
        new Promise(r => setTimeout(r, 2500)),
    ])
    : Promise.resolve();

fontsReady.catch(() => { }).then(() => {
    buildWorld();
    buildStops();
    buildGazette();
    buildDiner();
    buildStudyRoom();
    buildComicBook();
    resize();
    requestAnimationFrame(frame);
    $('loading').classList.add('out');
    updateHint(true);
    setTimeout(() => narrate('intro'), 900);

    setTimeout(() => {
        introShown = false;
        $('intro').classList.add('out');
    }, 2600);

    if (/[?&]debug/.test(location.search)) {
        window.__still = { cam, camera, doors, stops, enter, exit, visited, scene, posters, renderer, rt, post };
    }
});
