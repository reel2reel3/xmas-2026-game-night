import React, { useEffect, useRef } from 'react';

interface SnowOverlayProps {
  enabled?: boolean;
  density?: number;
}

interface Snowflake {
  x: number;
  y: number;
  size: number;
  speedY: number;
  driftAmp: number;
  driftFreq: number;
  phase: number;
  angle: number;
  spin: number;
  opacity: number;
  variant: number;
}

/**
 * Pre-renders 5 distinct 6-pointed crystalline snowflake sprites onto offscreen
 * 64x64 canvases so per-frame rendering is a single fast drawImage() call.
 */
function createSnowflakeSprites(): HTMLCanvasElement[] {
  const spriteSize = 64;
  const cx = spriteSize / 2;
  const cy = spriteSize / 2;
  const radius = 25;

  const makeCanvas = () => {
    const c = document.createElement('canvas');
    c.width = spriteSize;
    c.height = spriteSize;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.translate(cx, cy);
      ctx.strokeStyle = '#FFFFFF';
      ctx.fillStyle = '#F0F8FF';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = 'rgba(210, 238, 255, 0.85)';
      ctx.shadowBlur = 4;
    }
    return { c, ctx };
  };

  const sprites: HTMLCanvasElement[] = [];

  // Variant 0: Classic 6-arm Branched Dendrite
  {
    const { c, ctx } = makeCanvas();
    if (ctx) {
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);

        // Main crystalline arm
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -radius);
        ctx.stroke();

        // Inner chevron branches
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -radius * 0.42);
        ctx.lineTo(-6.5, -radius * 0.64);
        ctx.moveTo(0, -radius * 0.42);
        ctx.lineTo(6.5, -radius * 0.64);

        // Outer chevron branches
        ctx.moveTo(0, -radius * 0.72);
        ctx.lineTo(-4.8, -radius * 0.9);
        ctx.moveTo(0, -radius * 0.72);
        ctx.lineTo(4.8, -radius * 0.9);
        ctx.stroke();

        ctx.restore();
      }

      // Delicate center crystal hex
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const x = Math.cos(a) * 5;
        const y = Math.sin(a) * 5;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    }
    sprites.push(c);
  }

  // Variant 1: Feathered Fern-Star Crystal
  {
    const { c, ctx } = makeCanvas();
    if (ctx) {
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);

        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -radius);
        ctx.stroke();

        // Three tiers of fine angled barbs
        const tiers = [
          { y: 0.34, dx: 5.5, dy: 0.52, w: 1.5 },
          { y: 0.58, dx: 6.2, dy: 0.76, w: 1.4 },
          { y: 0.8, dx: 3.8, dy: 0.94, w: 1.2 },
        ];
        for (const t of tiers) {
          ctx.lineWidth = t.w;
          ctx.beginPath();
          ctx.moveTo(0, -radius * t.y);
          ctx.lineTo(-t.dx, -radius * t.dy);
          ctx.moveTo(0, -radius * t.y);
          ctx.lineTo(t.dx, -radius * t.dy);
          ctx.stroke();
        }

        // Tiny crystal tip dot
        ctx.beginPath();
        ctx.arc(0, -radius, 1.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    sprites.push(c);
  }

  // Variant 2: Hexagonal Plate with Crystalline Spokes
  {
    const { c, ctx } = makeCanvas();
    if (ctx) {
      // Inner frosty hexagon plate
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 2;
        const x = Math.cos(a) * 9.5;
        const y = Math.sin(a) * 9.5;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(240, 248, 255, 0.28)';
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);

        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -9.5);
        ctx.lineTo(0, -radius);
        ctx.stroke();

        // Diamond-shaped outer forks
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -radius * 0.65);
        ctx.lineTo(-5.5, -radius * 0.82);
        ctx.moveTo(0, -radius * 0.65);
        ctx.lineTo(5.5, -radius * 0.82);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, -radius, 1.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }
    sprites.push(c);
  }

  // Variant 3: Lacy Frost Flake (6 Primary Arms + 6 Interleaved Spikes)
  {
    const { c, ctx } = makeCanvas();
    if (ctx) {
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);

        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -radius);
        ctx.stroke();

        // Outer V fork
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -radius * 0.62);
        ctx.lineTo(-5.8, -radius * 0.84);
        ctx.moveTo(0, -radius * 0.62);
        ctx.lineTo(5.8, -radius * 0.84);
        ctx.stroke();

        // Shorter interleaved spike at +30 deg
        ctx.rotate(Math.PI / 6);
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.lineTo(0, -radius * 0.56);
        ctx.stroke();

        ctx.restore();
      }

      // Outer lacy ring connecting mid-arms
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 2;
        const x = Math.cos(a) * 11;
        const y = Math.sin(a) * 11;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    }
    sprites.push(c);
  }

  // Variant 4: Crisp Luminous 6-Point Star Crystal (especially clear for background flurries)
  {
    const { c, ctx } = makeCanvas();
    if (ctx) {
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);

        // Tapered ice crystal ray
        ctx.beginPath();
        ctx.moveTo(0, -radius);
        ctx.lineTo(3.2, -5.5);
        ctx.lineTo(0, 0);
        ctx.lineTo(-3.2, -5.5);
        ctx.closePath();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.fill();

        // Tiny cross-bar near tip
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-4.5, -radius * 0.68);
        ctx.lineTo(4.5, -radius * 0.68);
        ctx.stroke();

        ctx.restore();
      }
    }
    sprites.push(c);
  }

  return sprites;
}

function createFlake(width: number, height: number, randomY: boolean): Snowflake {
  const depthRoll = Math.random();

  if (depthRoll < 0.45) {
    // Background delicate flurries (5px–9px)
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -12,
      size: 5 + Math.random() * 4,
      speedY: 0.25 + Math.random() * 0.35,
      driftAmp: 0.18 + Math.random() * 0.28,
      driftFreq: 0.6 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.012,
      opacity: 0.28 + Math.random() * 0.24,
      variant: Math.random() < 0.6 ? 4 : Math.floor(Math.random() * 4),
    };
  }

  if (depthRoll < 0.8) {
    // Midground detailed crystals (10px–16px)
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -20,
      size: 10 + Math.random() * 6,
      speedY: 0.48 + Math.random() * 0.44,
      driftAmp: 0.35 + Math.random() * 0.45,
      driftFreq: 0.7 + Math.random() * 0.6,
      phase: Math.random() * Math.PI * 2,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.018,
      opacity: 0.45 + Math.random() * 0.27,
      variant: Math.floor(Math.random() * 4),
    };
  }

  // Foreground hero crystalline snowflakes (17px–24px)
  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -28,
    size: 17 + Math.random() * 7,
    speedY: 0.72 + Math.random() * 0.52,
    driftAmp: 0.48 + Math.random() * 0.55,
    driftFreq: 0.55 + Math.random() * 0.5,
    phase: Math.random() * Math.PI * 2,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.022,
    opacity: 0.58 + Math.random() * 0.27,
    variant: Math.floor(Math.random() * 4),
  };
}

export const SnowOverlay: React.FC<SnowOverlayProps> = ({
  enabled = true,
  density = 80,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const sprites = createSnowflakeSprites();

    let animId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const flakes: Snowflake[] = Array.from({ length: density }, () =>
      createFlake(width, height, true)
    );

    const drawFrame = (tick: number, animate: boolean) => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];

        if (animate) {
          f.y += f.speedY;
          f.x += Math.sin(tick * f.driftFreq + f.phase) * f.driftAmp;
          f.angle += f.spin;

          const margin = f.size + 8;
          if (f.y > height + margin) {
            f.y = -margin;
            f.x = Math.random() * width;
          }
          if (f.x > width + margin) f.x = -margin;
          if (f.x < -margin) f.x = width + margin;
        }

        const sprite = sprites[f.variant];
        const half = f.size * 0.5;

        ctx.save();
        ctx.globalAlpha = f.opacity;
        ctx.translate(f.x, f.y);
        ctx.rotate(f.angle);
        ctx.drawImage(sprite, -half, -half, f.size, f.size);
        ctx.restore();
      }
    };

    if (prefersReducedMotion) {
      drawFrame(0, false);
      const handleReducedResize = () => {
        resize();
        drawFrame(0, false);
      };
      window.removeEventListener('resize', resize);
      window.addEventListener('resize', handleReducedResize);
      return () => {
        window.removeEventListener('resize', handleReducedResize);
      };
    }

    let tick = 0;
    const render = () => {
      tick += 0.012;
      drawFrame(tick, true);
      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [enabled, density]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 h-full w-full"
    />
  );
};

export default SnowOverlay;
