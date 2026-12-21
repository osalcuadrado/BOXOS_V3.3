'use strict';

// WASM is optional at runtime. The exact JavaScript search remains available
// for browsers without WebAssembly, unavailable files and local previews.
const pitEngine = {
  instance: null,
  last: 'javascript',
  state: 'loading',
  attach(exports) {
    if (!exports || exports.pit_engine_version?.() !== 3 ||
        !exports.memory || !exports.pit_prepare || !exports.pit_solve || !exports.pit_result)
      throw new Error('Incompatible PIT engine');
    this.instance = exports;
    this.state = 'ready';
  },
  solve(groups, profile) {
    this.last = 'javascript';
    const e = this.instance;
    if (!e) return null;
    try {
      const input = [...profile.targets, ...profile.weights];
      for (const group of groups) {
        input.push(group.length);
        for (const option of group) input.push(...option.values);
      }
      const ptr = e.pit_prepare(input.length);
      if (!ptr) throw new Error('Input allocation failed');
      new Float64Array(e.memory.buffer, ptr, input.length).set(input);
      const size = e.pit_solve(groups.length);
      if (size !== groups.length) throw new Error('Invalid result length');
      const result = Array.from(new Uint32Array(e.memory.buffer, e.pit_result(), size));
      if (result.some((i, slot) => !groups[slot][i])) throw new Error('Invalid result index');
      this.last = 'rust';
      return result.map((i,slot) => groups[slot][i].item);
    } catch (error) {
      this.instance = null;
      this.state = 'fallback';
      return null;
    }
  }
};
async function loadPitEngine() {
  try {
    const response = await fetch('pit-engine.wasm', {cache:'no-cache'});
    if (!response.ok) throw new Error('Engine unavailable');
    const {instance} = await WebAssembly.instantiate(await response.arrayBuffer());
    pitEngine.attach(instance.exports);
  } catch (error) {
    pitEngine.state = 'fallback';
  }
  // Don't rerender and discard focus, open details, or an unsubmitted form.
  // The next search will use Rust when it is available.
  const label = document.getElementById('pit-engine-status');
  if (label && pitEngine.last !== 'rust') label.textContent = pitEngineLabel();
}
function pitEngineLabel() {
  if (pitEngine.last === 'rust') return bi('Cálculo: Rust / WebAssembly','Calculated with Rust / WebAssembly');
  if (pitEngine.state === 'ready') return bi('Cálculo: JavaScript · Rust listo para el siguiente cálculo','Calculated with JavaScript · Rust ready for the next calculation');
  return bi('Cálculo: JavaScript','Calculated with JavaScript');
}
if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', loadPitEngine, {once:true});
}
