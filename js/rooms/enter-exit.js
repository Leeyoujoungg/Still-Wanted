// 방 들어가기 / 나가기, 다시 시작
'use strict';

$('restart').addEventListener('click', () => location.reload());

/* 들어가기 / 나가기 */
const ROOM_EL = { gazette: $('room-gazette'), diner: $('room-diner'), study: $('room-study') };

async function enter(d) {
    if (busy) {
        return;
    }

    busy = true;
    setHover(null);
    doorPose(d, cam.focusPos, cam.focusLook);
    d.target = 1.3;
    sound.play('door');

    await tween(1000, e => {
        cam.focus = e;
    });

    $('fade').classList.add('on');
    await sleep(460);
    room = d;
    const el = ROOM_EL[d.id];
    el.hidden = false;
    el.scrollTop = 0;
    $('place').textContent = SHOP_NAME[d.id];
    paused = true;
    const first = !visited.has(d.id);
    visited.add(d.id);
    document.body.classList.add('in-room');
    $('fade').classList.remove('on');
    hush(); // 아직 떠 있거나 대기 중인 거리 대사가 방 대사를 뒤로 밀어낼 수 있으므로

    if (first) {
        narrate(d.id);
    }

    if (d.id === 'study') {
        const ready = visited.has('gazette') && visited.has('diner');
        el.classList.toggle('locked', !ready);

        if (!first) {
            say('스크롤하면 방 안을 둘러볼 수 있어요.', null, 3600);
        }
    }
}

async function exit() {
    if (!room || !busy) {
        return;
    }

    $('fade').classList.add('on');
    await sleep(460);
    ROOM_EL[room.id].hidden = true;
    hush(); // 방에서 대기 중이던 대사는 거리에 어울리지 않으므로
    closeGazettePaper(true);
    closeComicBook(true);
    document.body.classList.remove('in-room');
    paused = false;
    const d = room;
    room = null;
    $('fade').classList.remove('on');
    d.target = 0;

    await tween(900, e => {
        cam.focus = 1 - e;
    });

    busy = false;
    updateHint(true);

    // 거리로 돌아옴: 다음에 갈 곳
    if (nextPending) {
        nextPending = false;
        say(nextLine(), null, 6000);
    }
}

document.querySelectorAll('.room .exit').forEach(b => b.addEventListener('click', exit));
