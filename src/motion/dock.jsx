import { useEffect, useId, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { useIsPresent } from 'motion/react';

let action = null;
const listeners = new Set();
const publish = next => { action = next; listeners.forEach(listener => listener()); };
const subscribe = listener => { listeners.add(listener); return () => listeners.delete(listener); };

export const useDockAction = () => useSyncExternalStore(subscribe, () => action);

// A screen with one main action lends it to the bottom dock, so it stays within reach at any scroll position.
export default function DockAction({ label, caption, value, done = false, disabled = false, onPress }) {
  const id = useId(), present = useIsPresent(), press = useRef(onPress);
  press.current = onPress;
  useLayoutEffect(() => {
    if (present) publish({ id, label, caption, value, done, disabled, press: () => press.current() });
    else if (action?.id === id) publish(null);
  }, [id, present, label, caption, value, done, disabled]);
  useEffect(() => () => { if (action?.id === id) publish(null); }, [id]);
  return null;
}
