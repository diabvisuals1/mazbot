import { animate, cubicBezier } from 'motion/react';
import { deviceFrame, localRect } from './frame.js';
import { cornerRadii, drawnRect, insetClip, mix, mixRect } from './geometry.js';

// Shared-element morphs. Give the same data-morph key to an element on two screens
// and it travels from one to the other whenever navigation connects them.
//
// The travelling copy is drawn as a clip on a full-size layer, with the image placed by the
// rectangle its pixels occupy. The box can change shape while the picture never distorts.
const SELECTOR = '[data-morph]';
const FRESH = 700, WAIT = 700, DURATION = .5, REVEAL = .74;
const glide = cubicBezier(.32, .72, 0, 1), lift = cubicBezier(.22, .9, .16, 1), grow = cubicBezier(.36, .66, .04, 1);
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let snapshot = null;
const flights = new Set();
const lastPick = new Map();

const isShown = (rect, frame, top) => rect.width > 8 && rect.height > 8 && rect.x < frame.width && rect.x + rect.width > 0 &&
  rect.y < frame.height - 20 && rect.y + rect.height > top + 12;
const preparing = element => Boolean(element.querySelector('[data-state="loading"], .camera-view-loading'));
const usable = element => !element.closest('[data-exiting], .morph-layer, .topbar-panel');
const topEdge = (element, frame) => element.closest('.shared-topbar') ? 0
  : localRect(element.closest('.app-scroll') || frame.device, frame).y;

function describe(element, frame, natural) {
  const box = localRect(element, frame), style = getComputedStyle(element);
  const image = element.matches('img') ? element : element.querySelector('[data-morph-image], img');
  const result = {
    box, corners: [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomRightRadius, style.borderBottomLeftRadius],
    color: style.backgroundColor, paint: style.backgroundImage, art: null,
  };
  if (!image || (!image.naturalWidth && !natural)) return result;
  const css = image === element ? style : getComputedStyle(image), rect = image === element ? box : localRect(image, frame);
  const zoom = rect.width / image.offsetWidth || 1;
  const space = side => (Number.parseFloat(css['padding' + side]) + Number.parseFloat(css['border' + side + 'Width'])) * zoom || 0;
  const content = {
    x: rect.x + space('Left'), y: rect.y + space('Top'),
    width: rect.width - space('Left') - space('Right'), height: rect.height - space('Top') - space('Bottom'),
  };
  const size = image.naturalWidth ? { width: image.naturalWidth, height: image.naturalHeight } : natural;
  const drawn = drawnRect(content, size, css.objectFit, css.objectPosition);
  result.art = { src: image.currentSrc || image.src, size, fit: css.objectFit,
    offset: { x: drawn.x - box.x, y: drawn.y - box.y, width: drawn.width, height: drawn.height } };
  return result;
}

// Remember where every shared element is at the moment the user commits to an action.
export function captureMorphs(origin) {
  const frame = deviceFrame();
  if (!frame || reducedMotion()) { snapshot = null; return; }
  const control = origin?.closest?.('button, a, [role="button"]') || origin;
  const items = new Map();
  frame.device.querySelectorAll(SELECTOR).forEach(element => {
    if (!usable(element)) return;
    const key = element.dataset.morph, order = items.get(key)?.length || 0;
    const moving = [...flights].find(flight => flight.target === element && flight.current);
    const view = describe(element, frame);
    if (moving) view.box = moving.current;
    if (!items.has(key)) items.set(key, []);
    items.get(key).push({ element, view, order, picked: Boolean(control && (control.contains(element) || element.contains(control))),
      shown: isShown(view.box, frame, topEdge(element, frame)), topbar: Boolean(element.closest('.shared-topbar')) });
  });
  snapshot = { items, at: performance.now() };
}

export function snapshotSource(key) {
  if (!snapshot || performance.now() - snapshot.at > FRESH) return null;
  const list = snapshot.items.get(key)?.filter(item => item.shown);
  return list?.find(item => item.picked) || list?.[0] || null;
}

function findTarget(key, source, frame) {
  const matches = [...frame.device.querySelectorAll(`[data-morph="${CSS.escape(key)}"]`)].filter(usable);
  if (!matches.length || matches.includes(source.element)) return null;
  const shown = matches.map((element, order) => ({ element, order, box: localRect(element, frame) }))
    .filter(item => isShown(item.box, frame, topEdge(item.element, frame)));
  // Returning to a list lands on the same card that was opened, not its twin elsewhere on the page.
  return (shown.find(item => item.order === lastPick.get(key)) || shown[0])?.element || null;
}

// Called before the new screen paints. Returns true when at least one element will travel.
export function runMorphs({ onlyPicked = false } = {}) {
  const taken = snapshot;
  snapshot = null;
  cancelMorphs();
  if (!taken || performance.now() - taken.at > FRESH) return false;
  let started = 0;
  const sources = [...taken.items].map(([key, list]) => ({ key, source: list.find(item => item.picked && item.shown) || list.find(item => item.shown) }))
    .filter(({ source }) => source && (source.picked || !onlyPicked)).sort((a, b) => b.source.picked - a.source.picked);
  let pickedOne = false;
  for (const { key, source } of sources) {
    // The element the user touched leads. Others only travel when it has nowhere to go.
    if (!source.picked && (pickedOne || started >= 4)) break;
    if (source.picked) lastPick.set(key, source.order);
    const frame = deviceFrame(), target = findTarget(key, source, frame);
    if (target) { fly(key, source, target); started++; pickedOne ||= source.picked; }
    else if (source.picked && frame.device.querySelector('.route-view:not([data-exiting]) .page-skeleton')) { awaitTarget(key, source); started++; pickedOne = true; }
  }
  return started > 0;
}

function awaitTarget(key, source) {
  const began = performance.now();
  const flight = { cancel: () => cancelAnimationFrame(frameId) };
  let frameId = requestAnimationFrame(function look() {
    const target = findTarget(key, source, deviceFrame());
    if (target) { flights.delete(flight); fly(key, source, target); }
    else if (performance.now() - began < WAIT) frameId = requestAnimationFrame(look);
    else flights.delete(flight);
  });
  flights.add(flight);
}

function layerFor(device, level) {
  const layer = document.createElement('div');
  layer.className = 'morph-layer';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.zIndex = level;
  device.append(layer);
  return layer;
}

function paintLayer(parent, view) {
  const node = document.createElement('i');
  node.style.backgroundColor = view.color;
  node.style.backgroundImage = view.paint;
  parent.append(node);
  return node;
}

// Drawn once at the largest size it will reach, so scaling never upsamples and the layer stays small.
function artLayer(parent, art, width) {
  const node = document.createElement('img');
  node.alt = '';
  node.src = art.src;
  node.base = { width, height: width * art.size.height / art.size.width };
  node.style.width = node.base.width + 'px';
  node.style.height = node.base.height + 'px';
  parent.append(node);
  return node;
}

const place = (node, rect) => {
  node.style.transform = `translate3d(${rect.x}px, ${rect.y}px, 0) scale(${rect.width / node.base.width}, ${rect.height / node.base.height})`;
};
const absolute = (box, offset) => ({ x: box.x + offset.x, y: box.y + offset.y, width: offset.width, height: offset.height });
const fitInto = (art, rect) => drawnRect(rect, art.size, art.fit === 'cover' ? 'cover' : 'contain');

export function fly(key, source, target) {
  const frame = deviceFrame(), from = source.view, to = describe(target, frame, from.art?.size);
  const layer = layerFor(frame.device, source.topbar || target.closest('.shared-topbar') ? 90 : 14);
  const paintFrom = paintLayer(layer, from), paintTo = paintLayer(layer, to);
  const sameArt = from.art && to.art && from.art.src === to.art.src;
  const largest = art => Math.max(fitInto(art, from.box).width, fitInto(art, to.box).width, art.offset.width);
  const artFrom = from.art && artLayer(layer, from.art, largest(from.art));
  const artTo = to.art && !sameArt && artLayer(layer, to.art, largest(to.art));
  const flight = { target, current: from.box, revealed: false };
  source.element.dataset.morphing = 'source';
  target.dataset.morphing = 'target';

  const draw = time => {
    // Follow the live target. The page may still be sliding in, or the user may already be scrolling.
    const now = target.isConnected ? localRect(target, deviceFrame()) : to.box;
    const step = { x: glide(time), y: lift(time), size: grow(time) };
    const box = mixRect(from.box, now, step);
    const a = cornerRadii(from.corners, from.box), b = cornerRadii(to.corners, now);
    flight.current = box;
    layer.style.clipPath = insetClip(box, frame, a.map((value, index) => mix(value, b[index], step.size)));
    paintFrom.style.opacity = to.color === 'rgba(0, 0, 0, 0)' && to.paint === 'none' ? 1 - step.size : 1;
    paintTo.style.opacity = step.size;
    const startArt = from.art && absolute(from.box, from.art.offset), endArt = to.art && absolute(now, to.art.offset);
    if (artFrom) {
      place(artFrom, mixRect(startArt, sameArt ? endArt : endArt ? fitInto(from.art, endArt) : fitInto(from.art, now), step));
      if (artTo) artFrom.style.opacity = 1 - Math.min(1, step.size * 1.6);
    }
    if (artTo) {
      place(artTo, mixRect(fitInto(to.art, startArt || from.box), endArt, step));
      artTo.style.opacity = Math.min(1, step.size * 1.6);
    }
  };

  let ending;
  const finish = () => {
    if (flight.revealed) return;
    flight.revealed = true;
    delete target.dataset.morphing;
    ending = animate(layer, { opacity: 0 }, { duration: .16, ease: 'linear', onComplete: remove });
  };
  const remove = () => {
    controls.stop(); ending?.stop();
    delete source.element.dataset.morphing;
    delete target.dataset.morphing;
    layer.remove();
    flights.delete(flight);
  };
  const settle = () => {
    // A screen that is still preparing (a panorama, for example) keeps the travelling copy until it is ready.
    const began = performance.now();
    (function check() {
      if (!flights.has(flight)) return;
      if (!preparing(target) || performance.now() - began > 1600 || !target.isConnected) finish();
      else { draw(1); requestAnimationFrame(check); }
    })();
  };
  draw(0);
  const controls = animate(0, 1, { duration: DURATION, ease: 'linear', onUpdate: time => {
    draw(time);
    if (time >= REVEAL && !flight.settling) { flight.settling = true; settle(); }
  } });
  flight.cancel = remove;
  flights.add(flight);
}

export function cancelMorphs() {
  [...flights].forEach(flight => { flight.cancel(); flights.delete(flight); });
}

// Send a copy of a product into the cart along a short arc.
export function tossInto(source, target) {
  const frame = deviceFrame();
  if (!frame || !target || reducedMotion()) return;
  const bump = () => animate(target, { scale: [1, 1.22, .94, 1] }, { duration: .42 });
  if (!source?.view.art) { bump(); return; }
  const { art } = source.view, start = absolute(source.view.box, art.offset), goal = localRect(target, frame);
  const layer = layerFor(frame.device, 96), node = artLayer(layer, art, start.width);
  const size = 26 / Math.max(art.size.width, art.size.height);
  const end = { x: goal.x + goal.width / 2 - art.size.width * size / 2, y: goal.y + goal.height / 2 - art.size.height * size / 2,
    width: art.size.width * size, height: art.size.height * size };
  const across = cubicBezier(.5, 0, .7, .6), up = cubicBezier(.2, .7, .4, 1), shrink = cubicBezier(.2, .8, .3, 1);
  const flight = { cancel() { controls.stop(); layer.remove(); flights.delete(flight); } };
  const controls = animate(0, 1, { duration: .56, ease: 'linear',
    onUpdate: time => {
      place(node, mixRect(start, end, { x: across(time), y: up(time), size: shrink(time) }));
      node.style.opacity = time > .86 ? (1 - time) / .14 : 1;
    },
    onComplete: () => {
      flight.cancel();
      bump();
    },
  });
  flights.add(flight);
}
