function blur(from: Float32Array, w: number, h: number, r: number) {
  let a = from;
  // Two box passes each way are close enough to a smooth blur.
  for (let pass = 0; pass < 2; pass++) for (const [step, count, lines, jump] of [[1, w, h, w], [w, h, w, 1]]) {
    const b = new Float32Array(a.length);
    for (let l = 0; l < lines; l++) {
      const at = (i: number) => a[l * jump + Math.max(0, Math.min(count - 1, i)) * step];
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += at(i);
      for (let i = 0; i < count; i++) { b[l * jump + i * step] = sum / (2 * r + 1); sum += at(i + r + 1) - at(i - r); }
    }
    a = b;
  }
  return a;
}

/**
 * Estimates depth from one photo. Pale, colourless areas are taken as teeth and brought forward,
 * redder areas as gums, and near-black areas are cut away.
 * shortcut: a guess from brightness, not a measurement. Use a depth model or a scanner when size matters.
 */
export function heights(rgba: Uint8ClampedArray, w: number, h: number) {
  const n = w * h, light = new Float32Array(n), pale = new Float32Array(n), solid = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const [r, g, b] = [rgba[i * 4] / 255, rgba[i * 4 + 1] / 255, rgba[i * 4 + 2] / 255];
    const top = Math.max(r, g, b), low = Math.min(r, g, b);
    light[i] = 0.3 * r + 0.59 * g + 0.11 * b;
    pale[i] = light[i] * (1 - (top ? (top - low) / top : 0));
    solid[i] = light[i] > 0.1 ? 1 : 0;
  }
  const unit = Math.max(1, Math.round(Math.max(w, h) / 170));
  const broad = blur(pale, w, h, unit * 5), fine = blur(pale, w, h, unit), detail = blur(light, w, h, unit), edge = blur(solid, w, h, unit * 3);
  const height = new Float32Array(n);
  let [min, max] = [Infinity, -Infinity];
  for (let i = 0; i < n; i++) {
    const across = ((i % w) / (w - 1)) * 2 - 1;
    // The arch curves away at both sides of a front photo.
    height[i] = broad[i] * 0.55 + fine[i] * 0.5 + detail[i] * 0.15 + edge[i] * 0.25 - across * across * 0.35;
    if (solid[i]) { min = Math.min(min, height[i]); max = Math.max(max, height[i]); }
  }
  for (let i = 0; i < n; i++) height[i] = max > min ? Math.max(0, Math.min(1, (height[i] - min) / (max - min))) : 0;
  return { height, solid: blur(solid, w, h, 1) };
}
