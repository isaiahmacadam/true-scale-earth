// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Is a finished picture all one color, such as black? Then nothing was drawn, or it was not read back: even night and fog have light and dark
// in them. Runs in the page, where the picture was made, so it may use nothing from outside. url: the picture as a data URL
export async function oneColour(url, make = (w, h) => new OffscreenCanvas(w, h).getContext('2d')) {
  const picture = await createImageBitmap(await (await fetch(url)).blob()), w = 160, h = 90, c = make(w, h); c.drawImage(picture, 0, 0, w, h); picture.close?.();
  const { data } = c.getImageData(0, 0, w, h); for (let k = 0; k < 3; k++) { let low = 255, high = 0; for (let i = k; i < data.length; i += 4) { low = Math.min(low, data[i]); high = Math.max(high, data[i]); } if (high - low > 3) return false; }
  return true;
}
