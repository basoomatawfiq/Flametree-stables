import { useEffect, useRef, useState } from 'react';

interface CustomCursorProps {
  enabled?: boolean;
  accentColor?: string;
}

// 4 crisp galloping silhouette frames (facing right)
const STRIDE_PATHS = {
  frontLeft: [
    'M29 18 L34 22 L38 20', // gathered
    'M29 18 L36 22 L40 26', // extended
    'M29 18 L32 25 L31 30', // mid-stance
    'M29 18 L27 24 L23 27', // tucked
  ],
  frontRight: [
    'M28 19 L31 25 L27 29',
    'M28 19 L32 24 L35 28',
    'M28 19 L36 21 L41 24',
    'M28 19 L34 24 L37 29',
  ],
  hindLeft: [
    'M13 19 L8 24 L5 29',
    'M13 19 L10 25 L13 30',
    'M13 19 L16 24 L19 28',
    'M13 19 L9 22 L4 24',
  ],
  hindRight: [
    'M15 19 L12 24 L8 27',
    'M15 19 L8 22 L3 25',
    'M15 19 L10 25 L6 29',
    'M15 19 L14 25 L17 29',
  ],
  tail: [
    'M11 14 Q4 11 2 18',
    'M11 14 Q3 13 1 16',
    'M11 14 Q5 10 2 14',
    'M11 14 Q4 14 2 20',
  ],
};

export function CustomCursor({ enabled = true, accentColor = '#C5A46D' }: CustomCursorProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const flRef = useRef<SVGPathElement>(null);
  const frRef = useRef<SVGPathElement>(null);
  const hlRef = useRef<SVGPathElement>(null);
  const hrRef = useRef<SVGPathElement>(null);
  const tailRef = useRef<SVGPathElement>(null);
  const bodyRef = useRef<SVGGElement>(null);

  const [mounted, setMounted] = useState(false);
  const [hiddenOverInput, setHiddenOverInput] = useState(false);
  const [isHoveringAction, setIsHoveringAction] = useState(false);

  useEffect(() => {
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!enabled || isCoarse || prefersReduced) {
      document.documentElement.removeAttribute('data-horse-cursor');
      setMounted(false);
      return;
    }

    document.documentElement.setAttribute('data-horse-cursor', 'true');
    setMounted(true);

    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.5;
    let curX = targetX;
    let curY = targetY;
    let facing = 1;
    let stridePhase = 0;
    let smoothSpeed = 0;
    let lastTime = performance.now();
    let rafId = 0;

    let prevInInput = false;
    let prevHover = false;

    const onMove = (e: MouseEvent) => {
      const dx = e.clientX - targetX;
      if (Math.abs(dx) > 1.2) {
        facing = dx >= 0 ? 1 : -1;
      }
      targetX = e.clientX;
      targetY = e.clientY;

      const el = e.target as HTMLElement | null;
      const inInput = Boolean(el?.closest('input, textarea, select, iframe, [contenteditable="true"]'));
      if (inInput !== prevInInput) {
        prevInInput = inInput;
        setHiddenOverInput(inInput);
      }
      const interactive = Boolean(el?.closest('a, button, [role="button"], label, article.cursor-pointer'));
      if (interactive !== prevHover) {
        prevHover = interactive;
        setIsHoveringAction(interactive);
      }
    };

    const onLeave = () => {
      if (wrapRef.current) wrapRef.current.style.opacity = '0';
    };
    const onEnter = () => {
      if (wrapRef.current) wrapRef.current.style.opacity = '1';
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const prevX = curX;
      const prevY = curY;
      curX += (targetX - curX) * 0.38;
      curY += (targetY - curY) * 0.38;

      const vel = Math.hypot(curX - prevX, curY - prevY) / dt;
      smoothSpeed += (vel - smoothSpeed) * 0.16;

      // Stride runs continuously at a gentle amble and speeds into full gallop as cursor moves
      const cycleRate = smoothSpeed > 25 ? 5.5 + Math.min(14, smoothSpeed / 95) : 1.6;
      stridePhase = (stridePhase + dt * cycleRate) % 4;
      const frame = Math.floor(stridePhase);
      const bob = Math.sin((stridePhase / 4) * Math.PI * 2) * (smoothSpeed > 30 ? 2.2 : 0.6);
      const tilt = Math.max(-10, Math.min(10, (targetY - curY) * 0.15)) * facing;

      if (wrapRef.current) {
        wrapRef.current.style.transform = `translate3d(${curX}px, ${curY}px, 0) translate(-50%, -44%)`;
      }
      if (bodyRef.current) {
        bodyRef.current.style.transform = `scaleX(${facing}) rotate(${tilt}deg) translateY(${bob}px)`;
      }
      if (flRef.current) flRef.current.setAttribute('d', STRIDE_PATHS.frontLeft[frame]);
      if (frRef.current) frRef.current.setAttribute('d', STRIDE_PATHS.frontRight[frame]);
      if (hlRef.current) hlRef.current.setAttribute('d', STRIDE_PATHS.hindLeft[frame]);
      if (hrRef.current) hrRef.current.setAttribute('d', STRIDE_PATHS.hindRight[frame]);
      if (tailRef.current) tailRef.current.setAttribute('d', STRIDE_PATHS.tail[frame]);

      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    document.addEventListener('mouseenter', onEnter);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      document.documentElement.removeAttribute('data-horse-cursor');
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('mouseenter', onEnter);
      window.cancelAnimationFrame(rafId);
    };
  }, [enabled]);

  if (!mounted || hiddenOverInput) return null;

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="fixed top-0 left-0 pointer-events-none z-[140] will-change-transform transition-opacity duration-150"
      style={{
        width: isHoveringAction ? 52 : 44,
        height: isHoveringAction ? 40 : 34,
      }}
    >
      <svg
        viewBox="0 0 46 34"
        fill="none"
        className="w-full h-full overflow-visible"
      >
        <g
          ref={bodyRef}
          style={{ transformOrigin: '22px 17px' }}
          stroke="#091B15"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Tail */}
          <path ref={tailRef} d={STRIDE_PATHS.tail[0]} stroke={accentColor} strokeWidth="2.4" fill="none" />

          {/* Back legs */}
          <path ref={hlRef} d={STRIDE_PATHS.hindLeft[0]} stroke="#8c7042" strokeWidth="2.4" fill="none" />
          <path ref={hrRef} d={STRIDE_PATHS.hindRight[0]} stroke={accentColor} strokeWidth="2.6" fill="none" />

          {/* Front legs */}
          <path ref={flRef} d={STRIDE_PATHS.frontLeft[0]} stroke="#8c7042" strokeWidth="2.4" fill="none" />
          <path ref={frRef} d={STRIDE_PATHS.frontRight[0]} stroke={accentColor} strokeWidth="2.6" fill="none" />

          {/* Sculpted torso, neck & head */}
          <path
            d="M11 16 C11 12.5, 16 11.8, 22 12.5 C26 12.8, 28 11.5, 31 7.6 C32.2 6.0, 34 5.4, 35.8 6.4 L37.8 4.4 L37.2 7.2 L40.6 9.6 C41.3 10.2, 41.0 11.5, 39.8 11.8 L36.6 11.5 C34.5 14.2, 33.4 17.6, 30.8 19.6 C27.2 22.0, 17.5 22.0, 13.4 19.6 C11.4 18.6, 10.8 17.4, 11 16 Z"
            fill={accentColor}
          />

          {/* Flowing mane highlight */}
          <path
            d="M27.6 12.0 C28.8 9.2, 31.2 7.0, 33.8 6.2"
            stroke="#F5F0E6"
            strokeWidth="1.2"
            opacity="0.85"
            fill="none"
          />

          {/* Subtle eye */}
          <circle cx="36.2" cy="8.7" r="0.65" fill="#091B15" stroke="none" />
        </g>
      </svg>
    </div>
  );
}
