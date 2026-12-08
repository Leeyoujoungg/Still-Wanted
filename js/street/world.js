// 3D 월드 (장면, 셰이더, 게시판, 거리)
'use strict';

/* ---------- 3D 월드 ---------- */
if (!window.THREE) {
    $('loading').textContent = '3D 라이브러리를 불러오지 못했어요. 새로고침해 주세요.';
    throw new Error('three.js not loaded'); // 여기서 멈춤 (원래는 return)
}

const cvs = $('stage');
let renderer;

try {
    renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: true });
} catch (e) {
    $('loading').textContent = '이 브라우저에서는 3D 화면을 표시할 수 없어요.';
    throw e; // 여기서 멈춤 (원래는 return)
}

renderer.setClearColor(SKY);
const scene = new THREE.Scene();

// 위로 갈수록 어둡고, 지평선은 밝게
scene.background = new THREE.CanvasTexture(canvas(4, 256, (o, W, H) => {
    const g = o.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#6f6250');
    g.addColorStop(0.55, '#b3a283');
    g.addColorStop(1, SKY);
    o.fillStyle = g;
    o.fillRect(0, 0, W, H);
}));

scene.fog = new THREE.Fog(SKY, 14, 44);
const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 140);

/* 무드 02, 두 개의 레이어:
   1. 형태 — 모든 픽셀이 세 단색 톤(어두움 / 중간 / 황갈색) 중 하나로 맞춰져서, 물체가
      가장자리가 또렷한 채워진 형태로 보인다.
   2. 잉크 선 — 밝기가 두 톤 사이에 있는 곳(음영, 그림자,
      그라데이션)에만 다음 톤의 각진 세로선이 PITCH px마다 하나씩 나타나고,
      그 굵기는 그 톤에 얼마나 가까워졌는지를 따른다. 평평한 면은 단색 그대로. */
const rt = new THREE.WebGLRenderTarget(2, 2);

const post = new THREE.ShaderMaterial({
    uniforms: {
        tScene: { value: rt.texture }, uRes: { value: new THREE.Vector2(2, 2) }, uPitch: { value: 8 },
        uC0: { value: new THREE.Color(DARK) }, uC1: { value: new THREE.Color(MID) }, uC2: { value: new THREE.Color(TAN) },
    },
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
    uniform sampler2D tScene; uniform vec2 uRes; uniform float uPitch; uniform vec3 uC0, uC1, uC2;
    float tone(vec2 p){
      float l = dot(texture2D(tScene, p / uRes).rgb, vec3(0.299, 0.587, 0.114));
      return clamp((l - ${HT.lo.toFixed(2)}) / ${(HT.hi - HT.lo).toFixed(2)}, 0.0, 1.0) * 1.999; // 0..2 = 어두움..중간..황갈색
    }
    void main(){
      vec2 px = gl_FragCoord.xy;
      float b = tone(px); // 이 픽셀: 어느 단색 톤인지 (형태)
      float band = floor(b);
      vec3 lo = band < 0.5 ? uC0 : uC1;
      vec3 hi = band < 0.5 ? uC1 : uC2;
      // 잉크 선: PITCH마다 한 열, 굵기는 열 중앙에서 샘플링 (각진 블록)
      float col = floor(px.x / uPitch);
      vec2 c = vec2((col + 0.5) * uPitch, (floor(px.y / (uPitch * 0.5)) + 0.5) * uPitch * 0.5);
      float bc = tone(c);
      float f = floor(bc) == band ? fract(bc) : fract(b);
      float cov = smoothstep(${INK_LINES.from.toFixed(2)}, ${INK_LINES.to.toFixed(2)}, f);
      float w = floor(uPitch * cov + 0.5);
      float on = step(0.5, w) * step(abs(px.x - (col + 0.5) * uPitch), w * 0.5);
      gl_FragColor = vec4(mix(lo, hi, on), 1.0);
    }`,
    depthTest: false, depthWrite: false,
});

const postScene = new THREE.Scene();
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const maxAniso = renderer.capabilities.getMaxAnisotropy();

function texture(c, assetPath) {
    let t;

    if (assetPath) {
        t = new THREE.TextureLoader().load(assetPath);
    } else {
        t = new THREE.CanvasTexture(c);
    }

    t.anisotropy = maxAniso;
    return t;
}

function flatMat(map, extra) {
    return new THREE.MeshBasicMaterial(Object.assign({ map, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide }, extra));
}

const inkLine = new THREE.LineBasicMaterial({ color: INK });

function outlined(geo, color) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color }));
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), inkLine));
    return m;
}

// 호버/클릭 대상은 고정된 투명 판이다 (포스터 / 문마다 하나). 눈에 보이는 포스터와
// 문짝은 호버 시 움직이므로, 그것을 직접 판정하면 호버가 켜졌다 꺼졌다 깜빡인다.
const hitMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });

function hitbox(parent, item, w, h, x, y, z, rotZ = 0) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), hitMat);
    m.visible = false; // 그려지지는 않지만 레이캐스터에는 걸림
    m.position.set(x, y, z);
    m.rotation.z = rotZ;
    m.userData.item = item;
    parent.add(m);
    hitboxes.push(m);
}

const hitboxes = []; // 호버/클릭할 수 있는 것들
const occluders = []; // 포인터를 가로막는 것들
const posters = [];
const doors = [];
let boardGroup = null;
const SHOP_SIZE = 8.4; // 거리 옆 가게 정면의 너비 = 높이
const SHOP_NAME = { gazette: '신문사', diner: '식당', study: '서재' };

function buildWorld() {
    // 땅
    const gt = texture(canvas(512, 512, drawGround));
    gt.wrapS = gt.wrapT = THREE.RepeatWrapping;
    gt.repeat.set(1, 6);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(16, 64), new THREE.MeshBasicMaterial({ map: gt }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -12);
    scene.add(ground);
    const far = new THREE.Mesh(new THREE.PlaneGeometry(120, 60), new THREE.MeshBasicMaterial({ color: '#4f4538' }));
    far.rotation.x = -Math.PI / 2;
    far.position.set(0, -0.01, -10);
    scene.add(far);

    // 산
    const ridge = new THREE.Mesh(new THREE.PlaneGeometry(110, 12),
        new THREE.MeshBasicMaterial({ map: texture(canvas(2048, 256, drawRidge)), transparent: true, fog: false, depthWrite: false }));

    ridge.position.set(0, 4, -58);
    scene.add(ridge);

    // 게시판, 거리 쪽으로 비스듬히
    const board = new THREE.Group();
    board.position.set(-3.0, 0, 6);
    board.rotation.y = 0.3;
    scene.add(board);
    const bw = 5.4;
    const bh = 4.75;
    const boardMesh = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), flatMat(texture(canvas(1024, 900, drawBoard), ASSETS.board)));
    boardMesh.position.y = bh / 2;
    board.add(boardMesh);
    occluders.push(boardMesh);

    const P = [
        // rumor: 클릭(클로즈업) 후 나오는 자막 — 이 포스터가 무엇에 관한 것인지 · reward: 포스터에 찍히는 현상금
        { kind: 'main', x: 0, y: 2.45, w: 1.16, rot: 0.01, seed: 52, rumor: '죄목 불명 — 이름도 얼굴도 아는 사람이 없다. 얼굴 부분은 누군가 찢어 갔다.' },
        { kind: 'rumor', no: 1, hat: 1, x: -1.72, y: 2.9, w: 0.76, rot: 0.06, seed: 53, reward: '$200', rumor: '소도둑 잭 — 한밤중에 목장의 소 열두 마리를 몰고 달아났다.' },
        { kind: 'rumor', no: 2, hat: 2, x: 1.7, y: 2.85, w: 0.78, rot: -0.05, seed: 54, reward: '$500', rumor: '은행 강도 빌 — 대낮에 은행 금고를 털어 금화 자루를 들고 사라졌다.' },
        { kind: 'rumor', no: 3, x: 1.5, y: 1.55, w: 0.62, rot: 0.08, seed: 55, reward: '$80', rumor: '마차 도둑 맥 — 우편 마차를 세우고 편지 자루를 통째로 훔쳐 갔다.' },
        { kind: 'notice', title: 'LOST HORSE', x: -1.5, y: 1.52, w: 0.62, rot: -0.07, seed: 56, rumor: '잃어버린 말을 찾습니다 — 이름은 “내일”. 늘 늦게 온다고 함.' },
    ];

    boardGroup = board;

    P.forEach((p, k) => {
        const h = p.w * 1.38;
        const c = canvas(630, 870, (o, W, H) => drawPoster(o, W, H, p));

        // 위쪽 가장자리에 핀으로 고정: 호버하면 종이가 한 덩어리로 뻣뻣하게 기울며 흔들린다 (휘지 않음)
        const pivot = new THREE.Group();
        pivot.position.set(p.x - Math.sin(p.rot) * h / 2, p.y + Math.cos(p.rot) * h / 2, 0.03 + k * 0.004);
        pivot.rotation.z = p.rot;
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(p.w, h), flatMat(texture(c, p.kind === 'main' ? ASSETS.posterMain : null)));
        mesh.position.y = -h / 2;
        pivot.add(mesh);
        const shadow = new THREE.Mesh(new THREE.PlaneGeometry(p.w, h), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.16, depthWrite: false }));
        shadow.position.set(p.x + 0.05, p.y - 0.07, 0.02 + k * 0.004);
        shadow.rotation.z = p.rot;
        board.add(shadow, pivot);
        const item = { type: 'poster', p, pivot, shadow, z0: pivot.position.z, h, amp: 0, target: 0 };
        posters.push(item);
        hitbox(board, item, p.w, h, p.x, p.y, item.z0 + 0.001, p.rot);
    });

    // 가게: side -1 = 왼쪽, +1 = 오른쪽. 정면끼리 맞붙어(SHOP_SIZE 간격) 있어서 양쪽이 각각 하나의
    // 이어진 건물 줄이 된다; 남는 곳은 뒤쪽 거리 벽이 채운다.
    const SHOPS = [
        { side: -1, z: -1, sign: 'GENERAL STORE', seed: 1 },
        { side: -1, z: -1 - SHOP_SIZE, sign: 'GAZETTE', kr: '신문사', id: 'gazette', seed: 2, tone: '#d2c19e', asset: ASSETS.facadeGazette },
        { side: -1, z: -1 - SHOP_SIZE * 2, sign: 'SALOON', seed: 3, tone: '#a8977a' },
        { side: -1, z: -1 - SHOP_SIZE * 3, sign: 'HOTEL', seed: 4 },
        { side: 1, z: -5.2, sign: 'BANK', seed: 5, tone: '#a8977a' },
        { side: 1, z: -5.2 - SHOP_SIZE, sign: 'SHERIFF', seed: 7 },
        { side: 1, z: -5.2 - SHOP_SIZE * 2, sign: 'FOOD', kr: '식당', id: 'diner', seed: 6, win: 'food', tone: '#d2c19e', asset: ASSETS.facadeDiner },
        { side: 0, z: -40, sign: 'LIBRARY', kr: '서재', id: 'study', seed: 9, tall: true, win: 'books', size: 10.5, tone: '#d2c19e', asset: ASSETS.facadeLibrary },
    ];

    const doorTex = texture(canvas(256, 512, drawDoor), ASSETS.door);

    SHOPS.forEach(f => {
        const S = f.size || SHOP_SIZE;
        const g = new THREE.Group();
        g.position.set(f.side * 4.6, 0, f.z);
        g.rotation.y = f.side < 0 ? Math.PI / 2 : f.side > 0 ? -Math.PI / 2 : 0;
        scene.add(g);
        const fc = canvas(1024, 1024, (o, W, H) => drawFacade(o, W, H, Object.assign({ enter: !!f.id }, f)));
        const facade = new THREE.Mesh(new THREE.PlaneGeometry(S, S), flatMat(texture(fc, f.asset)));
        facade.position.y = S / 2;
        g.add(facade);
        occluders.push(facade);

        if (!f.id) {
            return;
        }

        const dw = 200 / 1024 * S;
        const dh = 400 / 1024 * S;
        const hinge = new THREE.Group();
        hinge.position.set((412 / 1024 - 0.5) * S, 0, 0.05);
        g.add(hinge);
        const leaf = new THREE.Mesh(new THREE.PlaneGeometry(dw, dh), flatMat(doorTex));
        leaf.position.set(dw / 2, dh / 2, 0);
        hinge.add(leaf);
        const item = { type: 'door', id: f.id, group: g, hinge, dw, dh, S, open: 0, target: 0, z: f.z, side: f.side };
        doors.push(item);
        hitbox(g, item, dw, dh, hinge.position.x + dw / 2, dh / 2, 0.06);
    });

    // 거리 벽: 가게 줄마다 뒤에 이어지는 판자벽 하나, 가게 지붕선 높이까지,
    // 그래서 정면 사이나 옆으로 하늘이 비치지 않는다
    // (가게가 있는 구간에만 — 마지막 가게를 지나면 서재로 가는 길은 열려 있다)
    const wallH = (1 - 330 / 1024) * SHOP_SIZE;
    const wallTex = texture(canvas(2048, 320, drawStreetWall));

    for (const side of [-1, 1]) {
        const row = SHOPS.filter(f => f.side === side).map(f => f.z);
        const wallZ0 = Math.max(...row) + SHOP_SIZE / 2;
        const wallZ1 = Math.min(...row) - SHOP_SIZE / 2;
        const wallLen = wallZ0 - wallZ1;
        const wall = new THREE.Mesh(new THREE.PlaneGeometry(wallLen, wallH), new THREE.MeshBasicMaterial({ map: wallTex, side: THREE.DoubleSide }));
        wall.position.set(side * 4.75, wallH / 2, (wallZ0 + wallZ1) / 2);
        wall.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
        scene.add(wall);
        occluders.push(wall);
    }

    // 소품: 통, 여물통, 전신주 + 전선
    [[-3.7, -5.4], [3.8, -9.9], [-3.9, -15.2], [3.6, -19.6], [-3.6, -25]].forEach(([x, z], k) => {
        const b = outlined(new THREE.CylinderGeometry(0.34, 0.3, 0.82, 14), k % 2 ? '#8c7a5e' : '#76664e');
        b.position.set(x, 0.41, z);
        scene.add(b);
    });

    const trough = outlined(new THREE.BoxGeometry(0.5, 0.45, 1.7), '#76664e');
    trough.position.set(3.7, 0.23, 0.6);
    scene.add(trough);
    const poleMat = '#3b3127';

    for (const side of [-1, 1]) {
        const tops = [];

        for (const z of [9, -3, -15, -26]) {
            const x = side * 3.25;
            const pole = new THREE.Mesh(new THREE.BoxGeometry(0.13, 5.6, 0.13), new THREE.MeshBasicMaterial({ color: poleMat }));
            pole.position.set(x, 2.8, z);
            const bar = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.09, 0.09), new THREE.MeshBasicMaterial({ color: poleMat }));
            bar.position.set(x, 5.25, z);
            scene.add(pole, bar);
            tops.push(z);
        }

        for (const dxw of [-0.55, 0.55]) {
            for (let k = 1; k < tops.length; k++) {
                const a = v3(side * 3.25 + dxw, 5.3, tops[k - 1]);
                const b = v3(side * 3.25 + dxw, 5.3, tops[k]);
                const mid = a.clone().lerp(b, 0.5);
                mid.y -= 0.7;
                const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
                scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(16)), inkLine));
            }
        }
    }
}
