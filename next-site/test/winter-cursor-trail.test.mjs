import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const code = readFileSync(new URL('../public/winter/cursor-trail.js', import.meta.url), 'utf8');

function runTrail() {
  const listeners = {};
  const attrs = {};
  const layer = { dataset: {}, style: {}, setAttribute: (key, value) => { attrs[key] = value; } };
  const frames = new Map();
  const layers = [];
  const drawn = [];
  const media = { matches: true, addEventListener(_, fn) { listeners.media = fn; } };
  let cursor = 1;
  let active = true;
  let currentTime = 0;
  const ctx = Object.fromEntries(['clearRect','closePath','setTransform','save','translate','rotate','moveTo','lineTo','beginPath','stroke','restore'].map(key => [key, () => {}]));
  ctx.fill = () => drawn.push(currentTime);
  layer.getContext = () => ctx;
  runInNewContext(code, {
    matchMedia(query) { assert.match(query, /prefers-reduced-motion: no-preference/); return media; },
    window: { addEventListener(key, fn) { listeners[key] = fn; } },
    document: {
      body: { append(v) { layers.push(v); } },
      documentElement: { addEventListener(key, fn) { listeners[key] = fn; } },
      querySelector: () => active, createElement(kind) { assert.equal(kind, 'canvas'); return layer; },
    },
    innerWidth: 1000, innerHeight: 700, devicePixelRatio: 3,
    performance: { now: () => currentTime },
    requestAnimationFrame(fn) { const id = cursor++; frames.set(id, fn); return id; },
    cancelAnimationFrame(id) { frames.delete(id); },
  });
  return {
    layers, attrs, drawn, frames, media, listeners,
    unmount() { active = false; },
    move(pointerType, x = 100) { listeners.pointermove({ pointerType, clientX: x, clientY: 120 }); },
    render(time) { currentTime = time; for (const [id, fn] of [...frames]) { frames.delete(id); fn(time); } },
  };
}

test('winter trail follows the native mouse pointer, ignores touch, and fades completely', () => {
  const trail = runTrail();
  trail.move('touch');
  trail.move('pen');
  assert.equal(trail.layers.length, 0);
  trail.move('mouse');
  trail.move('mouse', 143);
  trail.render(16);
  assert.deepEqual(trail.attrs, { 'aria-hidden': 'true' });
  assert.match(trail.layers[0].style.cssText, /pointer-events:none/);
  assert.equal(trail.layers[0].width, 2000);
  assert.equal(trail.drawn.length, 6);
  trail.render(330);
  assert.equal(trail.drawn.length, 6);
  assert.equal(trail.frames.size, 0);
});

test('the winter trail switches off for reduced motion and after client navigation', () => {
  const trail = runTrail();
  trail.media.matches = false;
  trail.move('mouse');
  assert.equal(trail.layers.length, 0);
  trail.media.matches = true;
  trail.move('mouse');
  assert.equal(trail.frames.size, 1);
  trail.media.matches = false;
  trail.listeners.media();
  assert.equal(trail.frames.size, 0);
  trail.media.matches = true;
  trail.move('mouse');
  trail.unmount();
  trail.move('mouse');
  assert.equal(trail.frames.size, 0);
});
