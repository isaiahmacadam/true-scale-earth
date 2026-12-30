// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Run in the browser before three.js starts. It asks WebGL for each active uniform, then its location.
// Count across both shaders, even on cards with more than 16 units. A second upload in one draw can
// reach a higher unit than the number of samplers, so watch the numbers actually assigned as well.
export function textureUnits() {
  const gl = WebGL2RenderingContext.prototype, programs = new WeakMap(), locations = new WeakMap();
  const types = new Set(Object.keys(gl).filter((k) => /^(INT_|UNSIGNED_INT_)?SAMPLER_/.test(k)).map((k) => gl[k]));
  const active = gl.getActiveUniform, location = gl.getUniformLocation;
  const peak = globalThis.texturePeak = { count: 0, names: [] };
  function note(p, count) { if (count > peak.count) { peak.count = count; peak.names = [...p.names]; } }
  gl.getActiveUniform = function (program, i) {
    const u = active.call(this, program, i);
    if (u && types.has(u.type)) {
      if (!programs.has(program)) programs.set(program, { names: new Set(), count: 0 });
      const p = programs.get(program);
      if (!p.names.has(u.name)) { p.names.add(u.name); p.count += u.size; note(p, p.count); }
    }
    return u;
  };
  gl.getUniformLocation = function (program, name) {
    const at = location.call(this, program, name), p = programs.get(program);
    if (at && p?.names.has(name)) locations.set(at, p);
    return at;
  };
  for (const name of ['uniform1i', 'uniform1iv']) {
    const set = gl[name];
    gl[name] = function (at, value) {
      const p = locations.get(at);
      if (p) {
        if (name === 'uniform1i') note(p, value + 1);
        else for (const unit of value) note(p, unit + 1);
      }
      return set.apply(this, arguments);
    };
  }
}
