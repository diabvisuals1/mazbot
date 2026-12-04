const uiStyle = /[\\/]src[\\/].+\.css$/;
const physicalSpace = /leaflet|panorama|room-pin|map-pin|map-canvas|monitor-pin|phone-status|phone-hardware|owner-home-arabic|language-sheet/;
const logicalSides = {
  left: 'inset-inline-start',
  right: 'inset-inline-end',
};

function logicalProperty(prop) {
  if (logicalSides[prop]) return logicalSides[prop];
  const box = prop.match(/^(margin|padding|border)-(left|right)(.*)$/);
  if (box) return box[1] + '-inline-' + (box[2] === 'left' ? 'start' : 'end') + box[3];
  const radius = prop.match(/^border-(top|bottom)-(left|right)-radius$/);
  if (radius) return 'border-' + (radius[1] === 'top' ? 'start-' : 'end-') + (radius[2] === 'left' ? 'start' : 'end') + '-radius';
}

function negate(value) {
  return value.startsWith('-') ? value.slice(1) : '-' + value;
}

const length = /^(?:-?\d*\.?\d+(?:[a-z]+|%)?|0)$/i;
function flipHorizontalTransform(value) {
  // Keep zoom and rotations intact. The exported frames move on physical X coordinates.
  return value.replace(/(translate(?:X|3d)?\(\s*)(-?\d*\.?\d+(?:[a-z]+|%)?)(?=\s*(?:[, )]))/gi,
    (_, prefix, distance) => prefix + (Number.parseFloat(distance) ? negate(distance) : distance));
}

function flipCornerRadii(value) {
  // Expand the clockwise shorthand so every inline-start corner has an inline-end counterpart.
  const radii = value.split(/\s*\/\s*/);
  if (radii.some(axis => !axis.trim().split(/\s+/).every(part => length.test(part)))) return value;
  return radii.map(axis => {
    const [topLeft, topRight = topLeft, bottomRight = topLeft, bottomLeft = topRight] = axis.trim().split(/\s+/);
    if (topLeft === topRight && bottomLeft === bottomRight) return axis;
    return [topRight, topLeft, bottomLeft, bottomRight].join(' ');
  }).join(' / ');
}

module.exports = {
  plugins: [{
    postcssPlugin: 'mazbot-logical-layout',
    Once(root) {
      const file = root.source?.input.file || '';
      if (!uiStyle.test(file) || file.endsWith('owner-home-arabic.css') || file.endsWith('locale.css')) return;

      const rules = [];
      root.walkRules(rule => rules.push(rule));
      for (const rule of rules) {
        if (physicalSpace.test(rule.selector) || rule.parent.name?.endsWith('keyframes')) continue;
        if (rule.selector.includes('[dir=') || rule.selector.includes('[dir =')) continue;
        const mirror = [];
        for (const declaration of [...rule.nodes]) {
          if (declaration.type !== 'decl' || declaration.value.includes('safe-')) continue;
          const { prop, value } = declaration;
          const logical = logicalProperty(prop);
          if (logical) {
            declaration.prop = logical;
          } else if (prop === 'text-align' && (value === 'left' || value === 'right')) {
            declaration.value = value === 'left' ? 'start' : 'end';
          } else if (prop === 'inset' || prop === 'margin' || prop === 'padding') {
            const parts = value.trim().match(/(?:[^\s()]+\([^()]*(?:\([^()]*\)[^()]*)*\)|[^\s]+)/g) || [];
            if (parts.length === 4 && parts[1] !== parts[3]) {
              const prefix = prop === 'inset' ? 'inset-' : prop + '-';
              declaration.cloneAfter({ prop: prefix + 'inline-end', value: parts[1] });
              declaration.cloneAfter({ prop: prefix + 'inline-start', value: parts[3] });
              declaration.cloneAfter({ prop: prefix + 'block', value: parts[0] + ' ' + parts[2] });
              declaration.remove();
            }
          } else if (['--tx', '--auth-tx'].includes(prop) && length.test(value) && Number.parseFloat(value)) {
            mirror.push(declaration.clone({ value: negate(value) }));
          } else if (prop === 'transform') {
            const flipped = flipHorizontalTransform(value);
            if (flipped !== value) mirror.push(declaration.clone({ value: flipped }));
          } else if (prop === 'border-radius') {
            const flipped = flipCornerRadii(value);
            if (flipped !== value) mirror.push(declaration.clone({ value: flipped }));
          }
        }
        if (mirror.length) {
          const mirrored = rule.clone({ selector: rule.selectors.map(selector => ':where(html[dir="rtl"]) ' + selector).join(', '), nodes: [] });
          mirrored.append(...mirror);
          rule.after(mirrored);
        }
      }
    },
  }],
};
