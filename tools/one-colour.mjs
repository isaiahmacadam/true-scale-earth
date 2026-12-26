// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Was nothing drawn, or not read back? Then every dot of a finished picture has the very same color, such as black. A picture that is only dark is fine, so all
// dots are looked at in full size: one dim lamp at night is enough. Runs in the page, where the picture was made, so it may use nothing from outside. And it opens the
// picture as an image: the website's own rules (tools/policy.mjs) let no page fetch() a data URL. url: the picture as a data URL. `node tools/check-one-colour.mjs` tries it in a browser
export async function oneColour(url) {
  const picture = new Image(); picture.src = url; await picture.decode(); const { width: w, height: h } = picture, c = new OffscreenCanvas(w, h).getContext('2d'); c.drawImage(picture, 0, 0);
  const dots = new Uint32Array(c.getImageData(0, 0, w, h).data.buffer); return dots.every((d) => d === dots[0]);
}
