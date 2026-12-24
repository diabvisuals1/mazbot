// The phone mockup is scaled with CSS zoom, so viewport coordinates and the
// app's own pixels differ. Every measurement goes through these helpers.
export const deviceElement = () => document.querySelector('.device');

export function deviceFrame() {
  const device = deviceElement();
  if (!device) return null;
  const rect = device.getBoundingClientRect();
  const width = device.offsetWidth, height = device.offsetHeight;
  return { device, x: rect.left, y: rect.top, width, height, scale: rect.width / width || 1 };
}

export function localRect(element, frame) {
  const rect = element.getBoundingClientRect();
  return {
    x: (rect.left - frame.x) / frame.scale, y: (rect.top - frame.y) / frame.scale,
    width: rect.width / frame.scale, height: rect.height / frame.scale,
  };
}

let scale = 1;
export function refreshPointScale() {
  scale = deviceFrame()?.scale || 1;
}

// Motion measures layout and drag distance in viewport pixels. This puts them back on the app's scale.
export const toFramePoint = point => scale === 1 ? point : { x: point.x / scale, y: point.y / scale };
