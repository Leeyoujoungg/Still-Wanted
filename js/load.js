// 모든 스크립트를 이 목록 순서대로 불러온다.
// 서로의 변수와 함수를 함께 쓰므로 순서를 지켜야 한다 (main.js가 마지막에 모든 것을 시작).
// 새 파일을 추가할 때는 index.html이 아니라 여기에 한 줄 넣으면 된다.
[
    'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',

    // core: 데이터, 도우미, 자막, 소리
    'core/data.js',
    'core/utils.js',
    'core/subtitles.js',
    'core/sound.js?v=bgm-only',

    // street: 바깥 거리 (3D)
    'street/drawings.js',
    'street/world.js',
    'street/camera.js',

    // rooms: 가게 안
    'rooms/rooms.js',
    'rooms/gazette.js',
    'rooms/diner.js',
    'rooms/mood.js',
    'rooms/comic.js',
    'rooms/study.js',
    'rooms/enter-exit.js',
    'street/poster.js',

    // app: 입력과 시작
    'app/input.js',
    'app/main.js',
].forEach(src => {
    const s = document.createElement('script');
    s.src = src.startsWith('http') ? src : 'js/' + src;
    s.async = false; // 동적으로 넣은 스크립트도 넣은 순서대로 실행되게
    document.head.appendChild(s);
});
