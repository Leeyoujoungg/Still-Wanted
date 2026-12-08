// 데이터: 콘텐츠 / 대사 / 에셋
'use strict';

/* =========================================================
   Still Wanted v2 — 게시판 → 서부 거리 → 가게들 → 서재 퍼즐.

   바깥(게시판 + 거리)은 평평한 "그림" 판들로 만든 3D 공간으로,
   종이 디오라마 같은 느낌이다. 가게 안은 평면 페이지다.

   1. CONTENT     ← 직접 수정할 텍스트
   2. LINES       ← 내레이션 자막 (한국어 줄 + 작은 영어 줄)
   3. ASSETS      ← 나중에 직접 그린 그림을 넣는 곳 (PNG 경로); null = 스케치 임시 그림
   ========================================================= */

/* ---------- 1. 콘텐츠 ---------- */
const CONTENT = {
    games: [ // love: 광고 순서만 정함 (3 = 가장 큰 칸), 지면엔 안 나옴 · hours: 광고에 찍히는 플레이 시간 · theme: 게임 분위기에 맞춘 광고 스타일
        {
            name: '페르소나 5 더 로얄', en: 'PERSONA 5 ROYAL', hours: 145, theme: 'p5', love: 3,
            note: '낮에는 평범한 고등학생, 밤에는 마음을 훔치는 괴도단. 145시간을 쏟은, 요즘 가장 좋아하는 게임.'
        },
        {
            name: '로블록스', en: 'ROBLOX', theme: 'rbx', love: 2,
            note: '친구들과 함께든 혼자서든, 가볍게 켜기 좋아서 자주 찾은 게임.'
        },
    ],
    food: { name: '치킨', pieces: 6 },
    comic: {
        title: '던전밥', cover: 'assets/comic/cover.webp',
        pages: ['assets/comic/p1.webp', 'assets/comic/p2.webp', 'assets/comic/p3.webp']
    }, // 내가 가진 책을 찍은 사진, 읽는 순서대로
    initials: ['Y', 'U', 'J'],
    bounty: '$1000',
    rumors: [
        '소문 하나 — 신문에 실린 게임 광고는 빠짐없이 읽는다더라.',
        '소문 둘 — 단골 식당에서는 늘 같은 메뉴를 시킨다더라.',
        '소문 셋 — 서재에 틀어박혀 만화를 읽는다더라.',
    ],
};

/* ---------- 2. 대사 ----------
   가게 대사는 그 가게에 "처음" 들어갈 때만 나온다. */
const LINES = {
    intro: { kr: '이 사람을 본 적 있나요? 얼굴을 기억하는 사람은 아무도 없습니다.', en: 'Have you seen this person? Nobody remembers the face.' },
    street: { kr: '소문을 따라 거리로 나왔습니다. 문이 열린 가게는 세 곳 — 먼저 신문사부터.', en: 'Follow the rumors down the street. Three doors are open — the Gazette first.' },
    gazette: { kr: '신문에 따르면, 그 사람은 게임을 정말 좋아해서 늘 게임을 한다고 합니다.', en: 'The papers say this person loves games and plays them all the time.' },
    diner: { kr: '단골 식당입니다. 늘 같은 메뉴를 시킨다던데… 테이블로 다가가 볼까요?', en: 'The usual diner. Always the same order. Walk up to the table.' },
    study: { kr: '책장은 만화책으로 가득합니다. 그중 한 권은 유난히 닳아 있어요.', en: 'The shelves are full of comics. One of them is worn thin.' },
    end: { kr: '네, 그게 바로 접니다.', en: "Yes. That's me." },
};

/* ---------- 3. 에셋 ----------
   나중에 직접 그려서 여기에 파일 경로를 넣는다 (투명 PNG가 가장 좋음).
   크기는 임시 그림이 쓰는 캔버스 크기 — 같은 비율을 유지할 것. */
const ASSETS = {
    board: null,          // 1024 × 900  게시판 (기둥 + 판자, 포스터 없음)
    posterMain: null,     // 420 × 580   나의 수배 포스터
    facadeGazette: null,  // 1024 × 1024 가게 정면, 출입구 위치 x 412–612, y 624–1024
    facadeDiner: null,
    facadeLibrary: null,
    door: null,           // 256 × 512   문짝
    chicken: 'assets/chicken.png', // 640 × 377  프라이드치킨 한 조각 (식당)
};
