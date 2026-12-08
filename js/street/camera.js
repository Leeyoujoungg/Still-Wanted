// 거리를 따라가는 카메라
'use strict';

/* ---------- 거리를 따라가는 카메라 ---------- */
const BOARD_C = v3(-3.0, 2.45, 6);
const BOARD_N = v3(Math.sin(0.3), 0, Math.cos(0.3));

const KEYS = [
    { s: 0, pos: BOARD_C.clone().addScaledVector(BOARD_N, 3.4).setY(2.45), look: BOARD_C.clone() },
    { s: 0.15, pos: v3(0.9, 2.5, 13.2), look: v3(0.2, 2.0, -6) },
    { s: 1, pos: v3(0.4, 2.6, -27), look: v3(0, 4.2, -40) },
];

const cam = { s: 0, target: 0, focus: 0, focusPos: v3(), focusLook: v3() };
let facing = null; // 시선이 지금 향하고 있는 열린 가게
const tmpC = v3();
const mouse = { x: 0, y: 0 }; // mouse: 화면 중앙 기준 -0.5..0.5, 시차(패럴랙스)를 움직임

const FACE_SIGMA = 2.2;
const FACE_REACH = 4.8; // 가게 쪽으로 도는 구간의 폭 (거리 단위)

// 거리를 따라 곧장 걷기, 회전 없음
function basePose(s, pos, look) {
    let k = 0;

    while (k < KEYS.length - 2 && s > KEYS[k + 1].s) {
        k++;
    }

    const a = KEYS[k];
    const b = KEYS[k + 1];
    const t = smooth(clamp((s - a.s) / (b.s - a.s)));
    pos.lerpVectors(a.pos, b.pos, t);
    look.lerpVectors(a.look, b.look, t);
}

/* 열린 가게마다 스크롤이 한 번 멈춘다: 스크롤로 다가가면 가게를 마주 본 채 걸음이 멈추고,
   다음 스크롤 한 번에 떠난다 (시선이 다시 길을 향하는 곳까지). */
const stops = [];

function buildStops() {
    const p = v3();
    const l = v3();

    for (const d of doors) {
        if (!d.side) {
            continue;
        }

        const zc = d.z + 0.6;
        const st = { door: d, s: 0, sIn: 0, sOut: 1 };
        let best = Infinity;

        for (let s = 0.15; s <= 1; s += 0.0005) {
            basePose(s, p, l);

            if (Math.abs(p.z - zc) < best) {
                best = Math.abs(p.z - zc);
                st.s = s;
            }

            if (p.z > zc + FACE_REACH) {
                st.sIn = s; // 회전이 시작되기 직전 지점
            }

            if (p.z > zc - FACE_REACH) {
                st.sOut = Math.min(1, s + 0.0005); // 회전이 끝난 직후 지점
            }
        }

        stops.push(st);
    }

    stops.sort((a, b) => a.s - b.s);
}

function pathPose(s, pos, look) {
    basePose(s, pos, look);

    // 열린 가게를 지나갈 때 시선이 가게를 정면으로 마주 보도록 돈다 (그리고 길 건너편으로 물러서서
    // 정면 전체가 화면에 들어오게). 계속 스크롤하면 다시 길 쪽으로 돈다.
    facing = null;
    let best = 0;
    let near = null;

    // 가장 가까운 열린 가게만 시선을 끌어당긴다
    for (const d of doors) {
        if (!d.side) {
            continue;
        }

        const g = smooth(clamp(1.25 * Math.exp(-Math.pow(pos.z - (d.z + 0.6), 2) / (2 * FACE_SIGMA * FACE_SIGMA)))) * clamp((s - 0.15) * 8);

        if (g > best) {
            best = g;
            near = d;
        }
    }

    if (near && best > 0.001) {
        // 정면 전체의 가운데(아래는 문, 위는 간판)를 겨누고
        // 길 건너편까지 물러나서 둘 다 화면에 들어오게
        near.group.localToWorld(tmpC.set((412 / 1024 - 0.5) * near.S + near.dw / 2, near.S * 0.48, 0));
        pos.x = lerp(pos.x, -near.side * 3.5, best);
        pos.y = lerp(pos.y, near.S * 0.38, best);
        look.lerp(tmpC, best * 0.97);

        if (best > 0.6) {
            facing = near;
        }
    }
}

function doorPose(d, pos, look) {
    d.group.localToWorld(look.set((412 / 1024 - 0.5) * d.S + d.dw / 2, d.dh * 0.55, 0));
    tmpC.set(0, 0, 1).applyQuaternion(d.group.quaternion);
    pos.copy(look).addScaledVector(tmpC, d.S * 0.4);
    pos.y += 0.1;
}
