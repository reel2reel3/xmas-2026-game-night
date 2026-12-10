import React, { useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';

const FESTIVE_COLORS = ['#F5C542', '#FFE28A', '#C81D25', '#1B7A4E', '#FFFFFF'];

export function fireFestiveConfetti(): void {
  confetti({
    particleCount: 90,
    spread: 75,
    origin: { y: 0.62 },
    colors: FESTIVE_COLORS,
    ticks: 220,
    scalar: 1.05,
  });

  window.setTimeout(() => {
    confetti({
      particleCount: 50,
      angle: 60,
      spread: 58,
      origin: { x: 0.05, y: 0.72 },
      colors: FESTIVE_COLORS,
    });
    confetti({
      particleCount: 50,
      angle: 120,
      spread: 58,
      origin: { x: 0.95, y: 0.72 },
      colors: FESTIVE_COLORS,
    });
  }, 180);
}

interface ConfettiBurstProps {
  trigger: number;
}

export const ConfettiBurst: React.FC<ConfettiBurstProps> = ({ trigger }) => {
  const prevTrigger = useRef(trigger);

  useEffect(() => {
    if (trigger && trigger !== prevTrigger.current) {
      prevTrigger.current = trigger;
      fireFestiveConfetti();
    }
  }, [trigger]);

  return null;
};

export default ConfettiBurst;
