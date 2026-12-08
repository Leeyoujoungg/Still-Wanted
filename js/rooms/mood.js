// 평면 이미지를 무드 02로 바꾸는 moodify()
'use strict';

/* 평면 이미지용 무드 02 (거리 후처리 셰이더와 같은 두 레이어를 2D 캔버스에서):
   그림을 w × h로 자르고, 모든 픽셀을 어두움 / 중간 / 황갈색에 맞추며, 밝기가
   두 톤 사이인 곳에는 다음 톤의 각진 세로 잉크 선이 `pitch` px마다 하나씩 나타난다. PNG URL을 반환. */
// img: <img> 또는 <canvas>. keepAlpha: 투명한 부분은 투명하게 유지 (오려 낸 레이어, 예: 인물)
function moodify(img, w, h, pitch, lo = HT.lo, hi = HT.hi, keepAlpha = false) {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const o = c.getContext('2d');
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const s = Math.max(w / iw, h / ih); // 꽉 채워 자르기, 가운데 정렬
    o.drawImage(img, (w - iw * s) / 2, (h - ih * s) / 2, iw * s, ih * s);
    const d = o.getImageData(0, 0, w, h);
    const px = d.data;
    const tone = new Float32Array(w * h);
    const alpha = keepAlpha ? Uint8Array.from({ length: w * h }, (_, i) => (px[i * 4 + 3] > 110 ? 255 : 0)) : null;

    // 0..2 = 어두움..중간..황갈색
    for (let i = 0; i < w * h; i++) {
        tone[i] = clamp(((0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]) / 255 - lo) / (hi - lo)) * 1.999;
    }

    const C = [DARK, MID, TAN].map(hex => [1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16)));
    const half = pitch / 2;

    for (let y = 0; y < h; y++) {
        const cy = Math.min(h - 1, Math.floor((Math.floor(y / half) + 0.5) * half));

        for (let x = 0; x < w; x++) {
            const i = y * w + x;
            const b = tone[i];
            const band = Math.floor(b);
            const col = Math.floor(x / pitch);
            const bc = tone[cy * w + Math.min(w - 1, Math.floor((col + 0.5) * pitch))]; // 열 중앙에서 샘플링
            const fr = Math.floor(bc) === band ? bc - band : b - band;
            const lw = Math.floor(pitch * smooth(clamp((fr - INK_LINES.from) / (INK_LINES.to - INK_LINES.from))) + 0.5);
            const t = C[band + (lw >= 1 && Math.abs(x + 0.5 - (col + 0.5) * pitch) <= lw / 2 ? 1 : 0)];
            px.set([t[0], t[1], t[2], alpha ? alpha[i] : 255], i * 4);
        }
    }

    o.putImageData(d, 0, 0);
    return c.toDataURL('image/png');
}
