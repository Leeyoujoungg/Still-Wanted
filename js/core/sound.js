// 소리: 배경음악(무한 반복) + 효과음 + 배경음악 켜기/끄기 버튼 (효과음은 끄지 않음)
//  - 배경음악: assets/audio/bgm.mp3, 페이지가 열리면 바로 재생
//  - 효과음: 녹음 파일이 있으면 그것을, 없으면 Web Audio로 합성한 소리를 낸다
// 바깥에서 쓰는 것: sound.play(이름), sound.clue(단서), sound.fadeBgm(크기, 초)
'use strict';

const sound = (() => {
    const BGM_FILE = 'assets/audio/bgm.mp3';
    const BGM_VOL = 0.22;
    const SFX_VOL = 0.9;

    // 녹음 파일로 내는 효과음 (window.m4a를 못 읽는 브라우저에서는 아래 합성음으로)
    const SAMPLE_FILES = {
        eat: 'assets/audio/eat.mp3',
        window: 'assets/audio/window.m4a',
    };

    // 배경음악은 항상 켜진 채로 시작한다 (끈 상태를 저장하지 않음)
    let muted = false;

    try {
        localStorage.removeItem('still-muted'); // 예전 버전이 저장해 둔 '소리 끔' 기록 지우기
    } catch (e) { /* 무시 */ }

    let ctx = null;
    let master = null;
    let sfxBus = null;
    let musicBus = null;
    let noiseBuf = null;
    let bgmEl = null;
    let bgmLevel = 1; // 0–1, fadeBgm으로 바뀜
    const samples = {};

    const rnd = (a, b) => a + Math.random() * (b - a);

    // 배경음악의 목표 음량: 끄기 버튼은 배경음악에만 적용된다 (효과음은 그대로)
    const musicVol = () => (muted ? 0 : BGM_VOL * bgmLevel);

    /* ---------- 준비 ---------- */
    // 소리 장치는 처음 필요할 때 한 번만 만든다: master ← sfxBus(효과음), musicBus(배경음악)
    function init() {
        if (ctx) {
            return ctx;
        }

        const AC = window.AudioContext || window.webkitAudioContext;

        if (!AC) {
            return null;
        }

        ctx = new AC();
        master = ctx.createGain();
        master.connect(ctx.destination);
        sfxBus = ctx.createGain();
        sfxBus.gain.value = SFX_VOL;
        sfxBus.connect(master);
        musicBus = ctx.createGain();
        musicBus.gain.value = musicVol();
        musicBus.connect(master);

        // 2초짜리 흰 소음: 종이, 바람 같은 합성 효과음의 재료
        noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const d = noiseBuf.getChannelData(0);

        for (let i = 0; i < d.length; i++) {
            d[i] = Math.random() * 2 - 1;
        }

        for (const [name, url] of Object.entries(SAMPLE_FILES)) {
            loadSample(name, url);
        }

        return ctx;
    }

    function loadSample(name, url) {
        fetch(url)
            .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
            .then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no)))
            .then(buf => {
                samples[name] = buf;
            })
            .catch(() => { /* 못 읽으면 합성음으로 */ });
    }

    /* ---------- 합성 도구 ---------- */
    // 걸러낸 소음 한 덩어리
    function noise(t, dur, { type = 'bandpass', freq = 2000, q = 1, gain = 0.5, attack = 0.005, freqEnd = null } = {}) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        src.playbackRate.value = rnd(0.8, 1.2);
        const f = ctx.createBiquadFilter();
        f.type = type;
        f.Q.value = q;
        f.frequency.setValueAtTime(freq, t);

        if (freqEnd) {
            f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
        }

        src.connect(f).connect(envelope(t, dur, gain, attack));
        src.start(t, Math.random() * 1.5);
        src.stop(t + dur + 0.05);
    }

    // 음 하나
    function tone(t, dur, { freq = 440, freqEnd = null, type = 'sine', gain = 0.2, attack = 0.005 } = {}) {
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.setValueAtTime(freq, t);

        if (freqEnd) {
            o.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
        }

        o.connect(envelope(t, dur, gain, attack));
        o.start(t);
        o.stop(t + dur + 0.05);
    }

    // 빠르게 커졌다가 dur 동안 사라지는 음량 곡선
    function envelope(t, dur, gain, attack) {
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(gain, t + attack);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        g.connect(sfxBus);
        return g;
    }

    /* ---------- 합성 효과음 ---------- */
    const SYNTH = {
        // 문 열기 (거리 → 가게)
        door(t) {
            tone(t, 0.7, { freq: 260, freqEnd: 330, type: 'sawtooth', gain: 0.035, attack: 0.1 });
            noise(t + 0.65, 0.12, { type: 'lowpass', freq: 500, gain: 0.45 });
        },
        // 접시 내려놓기
        clink(t) {
            tone(t, 0.5, { freq: 2100, gain: 0.12 });
            tone(t, 0.35, { freq: 3300, gain: 0.06 });
            noise(t, 0.05, { type: 'highpass', freq: 4000, gain: 0.2 });
        },
        // 접힌 신문이 펼쳐지는 바스락: 짧은 구김 여러 개가 겹친 뒤 '파락'
        paper(t) {
            for (let i = 0; i < 9; i++) {
                noise(t + i * rnd(0.03, 0.06), rnd(0.04, 0.1), { freq: rnd(2500, 6000), q: rnd(0.6, 2), gain: rnd(0.15, 0.4) });
            }

            noise(t + 0.42, 0.22, { freq: 3000, freqEnd: 1200, q: 0.7, gain: 0.5, attack: 0.01 });
        },
        // 책장 넘기기: 쓸리는 소리 + 끝의 가벼운 '탁'
        page(t) {
            noise(t, 0.28, { freq: 1800, freqEnd: 4500, q: 0.8, gain: 0.35, attack: 0.06 });
            noise(t + 0.26, 0.06, { type: 'highpass', freq: 3000, gain: 0.25 });
        },
        // 책 덮기: 둔탁한 '퍽'
        bookClose(t) {
            noise(t, 0.12, { type: 'lowpass', freq: 900, gain: 0.6 });
            tone(t, 0.12, { freq: 120, freqEnd: 60, gain: 0.3 });
        },
        // 창문 열기: 나무 덧문이 삐걱 → 바람 (window.m4a를 못 읽을 때만)
        window(t) {
            tone(t, 0.6, { freq: 380, freqEnd: 520, type: 'sawtooth', gain: 0.04, attack: 0.08 });
            tone(t + 0.15, 0.4, { freq: 600, freqEnd: 450, type: 'sawtooth', gain: 0.03, attack: 0.05 });
            noise(t + 0.5, 0.1, { type: 'lowpass', freq: 700, gain: 0.4 });
            noise(t + 0.55, 2.4, { freq: 500, freqEnd: 1400, q: 0.5, gain: 0.25, attack: 0.6 });
        },
        // 퍼즐: 나무 글자 조각을 집어 드는 가벼운 '톡'
        tilePick(t) {
            tone(t, 0.08, { freq: 900, freqEnd: 600, type: 'triangle', gain: 0.18 });
            noise(t, 0.03, { freq: 3000, q: 2, gain: 0.2 });
        },
        // 퍼즐: 두 조각이 자리를 바꾸며 '탁, 탁'
        tileSwap(t) {
            [680, 520].forEach((freq, k) => {
                tone(t + k * 0.09, 0.09, { freq, freqEnd: 380, type: 'triangle', gain: 0.2 });
                noise(t + k * 0.09, 0.04, { freq: 2200, q: 1.5, gain: 0.25 });
            });
        },
        // 퍼즐 완성: 오르골처럼 맑게 올라가는 짧은 선율 (G5부터)
        solve(t) {
            [0, 4, 7, 12, 16].forEach((semi, k) => {
                const freq = 784 * Math.pow(2, semi / 12);
                tone(t + k * 0.11, 1.6, { freq, gain: 0.13 });
                tone(t + k * 0.11, 0.5, { freq: freq * 3, gain: 0.03 });
            });

            tone(t + 0.6, 2.2, { freq: 1568, type: 'triangle', gain: 0.06, attack: 0.02 });
        },
        // 단서 획득: 짧고 맑은 '뽀롱' (C6 → G6)
        clue(t) {
            [1047, 1568].forEach((freq, k) => {
                tone(t + k * 0.09, 0.5, { freq, freqEnd: freq * 1.02, gain: 0.16, attack: 0.004 });
                tone(t + k * 0.09, 0.18, { freq: freq * 2, gain: 0.04, attack: 0.004 });
            });
        },
    };

    /* ---------- 효과음 재생 ---------- */
    function play(name) {
        if (!init()) {
            return;
        }

        if (ctx.state === 'suspended') {
            ctx.resume();
        }

        const t = ctx.currentTime + 0.01;

        if (samples[name]) {
            const src = ctx.createBufferSource();
            src.buffer = samples[name];
            src.playbackRate.value = rnd(0.95, 1.05); // 매번 똑같이 들리지 않게
            src.connect(sfxBus);
            src.start(t);
        } else if (SYNTH[name]) {
            SYNTH[name](t);
        }
    }

    // 단서마다 처음 얻을 때 한 번만 '뽀롱'
    const cluesHeard = new Set();

    function clue(id) {
        if (!cluesHeard.has(id)) {
            cluesHeard.add(id);
            play('clue');
        }
    }

    /* ---------- 배경음악 ---------- */
    // 음량은 musicBus가 맡으므로 파일 자체는 원래 크기로 틀고, 크기 조절과 끄기는 모두 소리 장치에서 한다
    function startBgm() {
        if (bgmEl || !init()) {
            return;
        }

        bgmEl = new Audio(BGM_FILE);
        bgmEl.loop = true;
        ctx.createMediaElementSource(bgmEl).connect(musicBus);
        ctx.resume();
        bgmEl.play().catch(() => { /* 자동재생이 막힘: unlock()에서 다시 시도 */ });
    }

    // 배경음악을 sec초에 걸쳐 level(0–1)로 서서히 바꾼다. 0이면 사라지고 1이면 원래 크기.
    function fadeBgm(level, sec = 2) {
        bgmLevel = level;

        if (musicBus) {
            const g = musicBus.gain;
            g.cancelScheduledValues(ctx.currentTime);
            g.setValueAtTime(g.value, ctx.currentTime);
            g.linearRampToValueAtTime(musicVol(), ctx.currentTime + sec);
        }
    }

    // 브라우저는 사용자가 페이지를 한 번도 누르지 않았으면 소리를 막는다.
    // 클릭/키 입력이 있을 때마다 소리를 깨우고, 막혀 있던 배경음악이 있으면 그때 튼다.
    function unlock() {
        if (!ctx) {
            return;
        }

        if (ctx.state !== 'running') {
            ctx.resume();
        }

        if (bgmEl && bgmEl.paused) {
            bgmEl.play().catch(() => { });
        }
    }

    ['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, unlock, { capture: true }));

    /* ---------- 켜기 / 끄기 버튼 ---------- */
    function setMuted(m) {
        muted = m;

        if (musicBus) {
            const g = musicBus.gain;
            g.cancelScheduledValues(ctx.currentTime);
            g.setTargetAtTime(musicVol(), ctx.currentTime, 0.05);
        }

        drawButton();
    }

    function drawButton() {
        const btn = document.getElementById('soundToggle');
        const label = muted ? '배경음악 켜기' : '배경음악 끄기';
        btn.setAttribute('aria-pressed', String(!muted));
        btn.setAttribute('aria-label', label);
        btn.title = label;
        btn.classList.toggle('off', muted);
    }

    function setupButton() {
        startBgm(); // 페이지가 열리면 바로 배경음악
        drawButton();

        document.getElementById('soundToggle').addEventListener('click', e => {
            e.stopPropagation(); // 거리 화면의 클릭으로 넘어가지 않게
            setMuted(!muted);
        });
    }
    // js/load.js가 스크립트를 나중에 넣으므로, 이미 페이지가 다 읽혔으면 바로 시작한다
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setupButton);
    else setupButton();

    return { play, clue, fadeBgm };
})();
