import { useEffect, useRef } from 'react';
import { createDotHands } from '../dotHands/engine.js';

// Dot-matrix human + technology hands. `touch` makes the fingertips meet.
export default function DotHands({ touch }) {
  const ref = useRef(null);
  const hands = useRef(null);

  useEffect(() => {
    const h = createDotHands(ref.current, {
      anchor: () => document.querySelector('.cta'),
    });
    hands.current = h;
    // Web fonts can shift the button after first paint; lay out again once they load.
    document.fonts?.ready.then(() => h.relayout());
    return () => h.destroy();
  }, []);

  useEffect(() => {
    hands.current?.setTouch(touch);
  }, [touch]);

  return <canvas id="hands" ref={ref} data-touch={touch ? "on" : "off"} aria-hidden="true" />;
}
