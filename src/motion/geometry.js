export const mix = (from, to, progress) => from + (to - from) * progress;

const share = (value, fallback = .5) => {
  const parsed = Number.parseFloat(value);
  return value?.endsWith('%') && Number.isFinite(parsed) ? parsed / 100 : fallback;
};

// The rectangle an image's pixels really occupy, before the element clips them.
export function drawnRect(box, natural, fit = 'fill', position = '50% 50%') {
  if (!natural?.width || !natural?.height || fit === 'fill') return { ...box };
  const across = box.width / natural.width, down = box.height / natural.height;
  const scale = fit === 'cover' ? Math.max(across, down)
    : fit === 'none' ? 1 : fit === 'scale-down' ? Math.min(1, across, down) : Math.min(across, down);
  const width = natural.width * scale, height = natural.height * scale;
  const [horizontal, vertical] = position.split(' ');
  return {
    x: box.x + (box.width - width) * share(horizontal), y: box.y + (box.height - height) * share(vertical), width, height,
  };
}

export const mixRect = (from, to, { x, y, size }) => ({
  // Mix centres rather than corners so the size can settle on its own curve without pulling the path.
  ...centred(
    mix(from.x + from.width / 2, to.x + to.width / 2, x), mix(from.y + from.height / 2, to.y + to.height / 2, y),
    Math.max(0, mix(from.width, to.width, size)), Math.max(0, mix(from.height, to.height, size))),
});

function centred(x, y, width, height) {
  return { x: x - width / 2, y: y - height / 2, width, height };
}

export function cornerRadii(values, box) {
  const limit = Math.min(box.width, box.height) / 2;
  return values.map(value => {
    const parsed = Number.parseFloat(value) || 0;
    return Math.min(limit, value.includes('%') ? parsed / 100 * Math.min(box.width, box.height) : parsed);
  });
}

export function insetClip(box, frame, radii) {
  const px = value => value.toFixed(2) + 'px';
  return `inset(${[box.y, frame.width - box.x - box.width, frame.height - box.y - box.height, box.x].map(px).join(' ')} round ${radii.map(px).join(' ')})`;
}

// Tabs move sideways in their visual order. Everything else moves deeper or back.
export function routeMotion({ from, to, back, tabs }) {
  if (from == null) return { kind: 'first', direction: 0 };
  const previous = tabs.indexOf(from), next = tabs.indexOf(to);
  if (previous >= 0 && next >= 0) return { kind: 'tab', direction: Math.sign(next - previous) };
  return back ? { kind: 'back', direction: -1 } : { kind: 'push', direction: 1 };
}
