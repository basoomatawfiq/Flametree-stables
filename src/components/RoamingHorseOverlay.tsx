import { useEffect, useRef } from 'react';

interface RoamingHorseOverlayProps {
  enabled?: boolean;
  accentColor?: string;
  midnightColor?: string;
}

interface TrailNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  isGold: boolean;
}

/**
 * Full-viewport transparent living symbiote/abstract horse companion that floats
 * gracefully ABOVE page content, tracking and racing behind the cursor horse
 * like a second horse following the lead horse's exact path.
 */
export function RoamingHorseOverlay({
  enabled = true,
  accentColor = '#C5A46D',
  midnightColor = '#091B15',
}: RoamingHorseOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let vw = window.innerWidth;
    let vh = window.innerHeight;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      vw = window.innerWidth;
      vh = window.innerHeight;
      canvas.width = Math.floor(vw * dpr);
      canvas.height = Math.floor(vh * dpr);
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${vh}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // Cursor target (lead horse)
    let targetX = vw * 0.62;
    let targetY = vh * 0.56;
    let leadVelX = 0;
    let leadVelY = 0;
    let lastLeadX = targetX;
    let lastLeadY = targetY;

    // Pursuing abstract liquid horse position & kinematics
    let horseX = vw * 0.36;
    let horseY = vh * 0.6;
    let horseVx = 0;
    let horseVy = 0;
    let facing = 1; // 1 right, -1 left
    let bodyPitch = 0;
    let smoothSpeed = 0;
    let gaitPhase = 0;
    let time = 0;

    // Symbiote / Venom-like trailing tendril ribbons
    const ribbonCount = 7;
    const nodesPerRibbon = 18;
    const ribbons: TrailNode[][] = Array.from({ length: ribbonCount }, () =>
      Array.from({ length: nodesPerRibbon }, () => ({ x: horseX, y: horseY, vx: 0, vy: 0 }))
    );

    // Subtle molten droplets / ink embers kicked off hooves & tendrils
    const sparks: SparkParticle[] = [];

    const onPointerMove = (e: PointerEvent | MouseEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) {
        targetX = e.touches[0].clientX;
        targetY = e.touches[0].clientY;
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });

    // Local-to-world point helper inside current horse coordinate frame
    const drawLeg = (
      hipX: number,
      hipY: number,
      phase: number,
      isFront: boolean,
      swingAmp: number,
      gallopBlend: number,
      fillDark: string,
      strokeRim: string,
      scale: number
    ) => {
      const upperLen = (isFront ? 22 : 24) * scale;
      const lowerLen = (isFront ? 22 : 23) * scale;
      const upperAngle = Math.sin(phase) * swingAmp + (isFront ? 0.14 : -0.22);
      const bendLift = Math.max(0, Math.cos(phase));
      const kneeAngle = isFront
        ? upperAngle + bendLift * (0.65 + gallopBlend * 0.72)
        : upperAngle - bendLift * (0.55 + gallopBlend * 0.58);

      const kneeX = hipX + Math.sin(upperAngle) * upperLen;
      const kneeY = hipY + Math.cos(upperAngle) * upperLen;
      const hoofX = kneeX + Math.sin(kneeAngle) * lowerLen;
      const hoofY = kneeY + Math.cos(kneeAngle) * lowerLen;

      // Liquid muscular tapered leg
      ctx.beginPath();
      ctx.moveTo(hipX - (isFront ? 5.2 : 7.5) * scale, hipY);
      ctx.quadraticCurveTo(
        (hipX + kneeX) * 0.5 - 3 * scale,
        (hipY + kneeY) * 0.5,
        kneeX - 2.6 * scale,
        kneeY
      );
      ctx.lineTo(hoofX - 1.9 * scale, hoofY);
      ctx.lineTo(hoofX + 2.6 * scale, hoofY);
      ctx.lineTo(kneeX + 3.0 * scale, kneeY);
      ctx.quadraticCurveTo(
        (hipX + kneeX) * 0.5 + 3.5 * scale,
        (hipY + kneeY) * 0.5,
        hipX + (isFront ? 5.2 : 7.5) * scale,
        hipY
      );
      ctx.closePath();
      ctx.fillStyle = fillDark;
      ctx.fill();
      ctx.lineWidth = 1.15;
      ctx.strokeStyle = strokeRim;
      ctx.stroke();

      // Golden molten hoof tip
      ctx.beginPath();
      ctx.arc(hoofX, hoofY, 2.5 * scale, 0, Math.PI * 2);
      ctx.fillStyle = accentColor;
      ctx.fill();

      return { hoofX, hoofY };
    };

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.045, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      time += dt;

      // Estimate lead cursor horse velocity
      leadVelX = (targetX - lastLeadX) / dt;
      leadVelY = (targetY - lastLeadY) / dt;
      lastLeadX = targetX;
      lastLeadY = targetY;

      const leadSpeed = Math.hypot(leadVelX, leadVelY);
      const leadDirX = Math.abs(leadVelX) > 25 ? Math.sign(leadVelX) : facing;

      // Intentional trailing offset so the liquid horse follows the lead cursor horse cleanly
      const followDist = Math.min(92, 62 + Math.min(30, leadSpeed * 0.04));
      const goalX = targetX - leadDirX * followDist;
      const goalY = targetY + 18 + Math.sin(time * 2.2) * 5;

      // Spring-damper pursuit physics (fluid, heavy, organic momentum)
      const dx = goalX - horseX;
      const dy = goalY - horseY;
      const stiffness = 6.8;
      const damping = 4.6;
      const ax = dx * stiffness - horseVx * damping;
      const ay = dy * stiffness - horseVy * damping;
      horseVx += ax * dt;
      horseVy += ay * dt;
      horseX += horseVx * dt;
      horseY += horseVy * dt;

      const speed = Math.hypot(horseVx, horseVy);
      smoothSpeed += (speed - smoothSpeed) * Math.min(1, dt * 6.5);

      // Update facing cleanly without jitter
      if (Math.abs(horseVx) > 22) {
        facing = horseVx >= 0 ? 1 : -1;
      } else if (Math.abs(targetX - horseX) > 45) {
        facing = targetX >= horseX ? 1 : -1;
      }

      // Continuous gait blend (Walk -> Trot -> Canter -> Gallop)
      const normSpeed = Math.max(0, Math.min(1, (smoothSpeed - 35) / 620));
      const gallopBlend = Math.max(0, Math.min(1, (smoothSpeed - 260) / 380));
      const trotBlend = Math.max(0, Math.min(1, (smoothSpeed - 90) / 180)) * (1 - gallopBlend);

      const strideFreq = smoothSpeed > 25 ? 4.4 + normSpeed * 12.5 : 1.75;
      gaitPhase += dt * strideFreq;

      // Dynamic banking tilt along velocity path
      const rawSlope = Math.atan2(horseVy, Math.max(80, Math.abs(horseVx)));
      const targetPitch = Math.max(-0.42, Math.min(0.42, rawSlope * 0.72));
      bodyPitch += (targetPitch - bodyPitch) * Math.min(1, dt * 8);

      const scale = 0.88 + normSpeed * 0.14;
      const bounce = Math.abs(Math.sin(gaitPhase)) * (2.5 + trotBlend * 5.5 + gallopBlend * 11.5);
      const rock = Math.sin(gaitPhase) * (0.02 + gallopBlend * 0.16);

      // Clear transparent overlay
      ctx.clearRect(0, 0, vw, vh);

      // Update symbiote / Venom-like trailing tendrils anchored to horse spine, neck, & flanks
      const cosR = Math.cos(bodyPitch + rock);
      const sinR = Math.sin(bodyPitch + rock);
      const toWorld = (lx: number, ly: number) => {
        const rx = lx * cosR - ly * sinR;
        const ry = lx * sinR + ly * cosR;
        return {
          x: horseX + rx * facing * scale,
          y: horseY - bounce + ry * scale,
        };
      };

      const anchors = [
        toWorld(-36, -12), // tail top
        toWorld(-38, -5),  // tail mid
        toWorld(-32, 3),   // tail low
        toWorld(-20, -15), // back crest
        toWorld(6, -18),   // withers
        toWorld(20, -26),  // mane upper
        toWorld(26, -34),  // mane crest
      ];

      // Draw fluid trailing tendrils BEFORE core body so they stream organically behind
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let r = 0; r < ribbonCount; r++) {
        const rib = ribbons[r];
        rib[0].x = anchors[r].x;
        rib[0].y = anchors[r].y;

        const whipWave = r < 3 ? 1.5 : 0.8;
        const followLag = 0.44 - r * 0.015;
        for (let i = 1; i < nodesPerRibbon; i++) {
          const prev = rib[i - 1];
          const cur = rib[i];
          const wave = Math.sin(time * (6 + normSpeed * 9) - i * 0.55 + r * 1.3) * (1.2 + normSpeed * 2.8) * whipWave;
          const restOffsetX = -facing * (3.2 + normSpeed * 3.8);
          const restOffsetY = (r - 2.5) * 0.45 + wave * 0.35;

          const tx = prev.x + restOffsetX;
          const ty = prev.y + restOffsetY + Math.sin(time * 4 + i * 0.4 + r) * 0.7;

          cur.x += (tx - cur.x) * followLag;
          cur.y += (ty - cur.y) * followLag;
        }

        // Tapered obsidian liquid ribbon
        ctx.beginPath();
        ctx.moveTo(rib[0].x, rib[0].y);
        for (let i = 1; i < nodesPerRibbon - 1; i++) {
          const mx = (rib[i].x + rib[i + 1].x) * 0.5;
          const my = (rib[i].y + rib[i + 1].y) * 0.5;
          ctx.quadraticCurveTo(rib[i].x, rib[i].y, mx, my);
        }
        ctx.lineWidth = r < 3 ? 9.5 * scale : 5.2 * scale;
        ctx.strokeStyle = 'rgba(9, 27, 21, 0.78)';
        ctx.stroke();

        // Luminous molten gold edge vein (Venom-meets-luxury liquid sheen)
        ctx.lineWidth = r < 3 ? 2.1 : 1.2;
        ctx.strokeStyle = r % 2 === 0 ? accentColor : 'rgba(245, 240, 230, 0.42)';
        ctx.stroke();
      }

      // Emit molten ink & gold droplets when moving fast (capped for zero frame drops)
      if (sparks.length < 24 && smoothSpeed > 130 && Math.random() < 0.22 + gallopBlend * 0.45) {
        const rear = toWorld(-32 + Math.random() * 14, 18 + Math.random() * 10);
        sparks.push({
          x: rear.x,
          y: rear.y,
          vx: -facing * (35 + Math.random() * 90) + (Math.random() - 0.5) * 30,
          vy: (Math.random() - 0.65) * 65,
          life: 1,
          size: 1.8 + Math.random() * 3.0,
          isGold: Math.random() > 0.35,
        });
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.life -= dt * 1.9;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += dt * 40;
        if (p.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, p.life * 0.85);
        ctx.fillStyle = p.isGold ? accentColor : midnightColor;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Render articulated sculptural horse body floating ABOVE the website content
      ctx.save();
      ctx.translate(horseX, horseY - bounce);
      ctx.scale(facing, 1);
      ctx.rotate(bodyPitch + rock);

      // Lightweight crisp floating shadow ellipse (replaces heavy per-frame GPU blur)
      ctx.beginPath();
      ctx.ellipse(2 * scale, 34 * scale + bounce * 0.35, 36 * scale, 7 * scale, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(9, 27, 21, 0.22)';
      ctx.fill();

      const swingAmp = 0.38 + normSpeed * 0.68;

      // Phase offsets smoothly shift from 4-beat walk -> diagonal trot -> bounding gallop
      const walkOffsets = [0, Math.PI, Math.PI * 0.5, Math.PI * 1.5];
      const trotOffsets = [0, Math.PI, Math.PI, 0];
      const gallopOffsets = [0, 0.45, Math.PI * 0.82, Math.PI * 1.08];

      const getPhase = (idx: number) =>
        gaitPhase +
        walkOffsets[idx] * (1 - trotBlend - gallopBlend) +
        trotOffsets[idx] * trotBlend +
        gallopOffsets[idx] * gallopBlend;

      // Far-side legs (slightly darker obsidian)
      drawLeg(22 * scale, 2 * scale, getPhase(1), true, swingAmp, gallopBlend, '#05100c', 'rgba(197, 164, 109, 0.55)', scale);
      drawLeg(-22 * scale, 0 * scale, getPhase(3), false, swingAmp, gallopBlend, '#05100c', 'rgba(197, 164, 109, 0.55)', scale);

      // Fluid sculpted torso, muscular chest, croup, crested neck & noble head
      const neckStretch = gallopBlend * 8;
      const headDrop = gallopBlend * 7;

      ctx.beginPath();
      // Start at hindquarters / croup
      ctx.moveTo(-33 * scale, -10 * scale);
      // Sweeping muscular back spine
      ctx.bezierCurveTo(
        -18 * scale,
        -22 * scale,
        8 * scale,
        -18 * scale,
        20 * scale,
        (-16 - gallopBlend * 2) * scale
      );
      // Arched crested neck surging forward
      ctx.bezierCurveTo(
        (28 + neckStretch * 0.3) * scale,
        (-28 + headDrop * 0.3) * scale,
        (32 + neckStretch * 0.7) * scale,
        (-42 + headDrop * 0.6) * scale,
        (41 + neckStretch) * scale,
        (-39 + headDrop) * scale
      );
      // Alert sculpted ears
      ctx.lineTo((44 + neckStretch) * scale, (-49 + headDrop) * scale);
      ctx.lineTo((48 + neckStretch) * scale, (-38 + headDrop) * scale);
      // Tapered noble muzzle
      ctx.lineTo((62 + neckStretch) * scale, (-27 + headDrop) * scale);
      ctx.quadraticCurveTo(
        (65 + neckStretch) * scale,
        (-21 + headDrop) * scale,
        (58 + neckStretch) * scale,
        (-18 + headDrop) * scale
      );
      // Cheek & throat curve
      ctx.lineTo((45 + neckStretch) * scale, (-22 + headDrop) * scale);
      ctx.bezierCurveTo(
        (38 + neckStretch * 0.4) * scale,
        (-10 + headDrop * 0.3) * scale,
        36 * scale,
        6 * scale,
        25 * scale,
        11 * scale
      );
      // Deep barrel belly
      ctx.bezierCurveTo(6 * scale, 18 * scale, -14 * scale, 14 * scale, -29 * scale, 10 * scale);
      // Powerful curved thigh/hindquarters
      ctx.bezierCurveTo(-40 * scale, 4 * scale, -41 * scale, -4 * scale, -33 * scale, -10 * scale);
      ctx.closePath();

      // Glossy liquid obsidian-emerald gradient fill (Venom sheen)
      const bodyGrad = ctx.createLinearGradient(-35 * scale, -35 * scale, 55 * scale, 22 * scale);
      bodyGrad.addColorStop(0, '#071510');
      bodyGrad.addColorStop(0.42, '#102B20');
      bodyGrad.addColorStop(0.75, '#091B15');
      bodyGrad.addColorStop(1, '#1a2f24');
      ctx.fillStyle = bodyGrad;
      ctx.fill();

      // Molten Champagne Gold outer rim contour
      ctx.lineWidth = 1.65;
      ctx.strokeStyle = accentColor;
      ctx.stroke();

      // Liquid specular highlight veins sweeping along neck & flank (alive symbiote gleam)
      ctx.beginPath();
      ctx.moveTo(-22 * scale, -11 * scale);
      ctx.bezierCurveTo(
        -2 * scale,
        (-17 + Math.sin(time * 7) * 1.5) * scale,
        18 * scale,
        -12 * scale,
        (36 + neckStretch * 0.65) * scale,
        (-31 + headDrop * 0.6) * scale
      );
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = 'rgba(245, 240, 230, 0.45)';
      ctx.stroke();

      // Luminous golden stallion eye
      ctx.beginPath();
      ctx.arc((49 + neckStretch) * scale, (-30 + headDrop) * scale, 2.2 * scale, 0, Math.PI * 2);
      ctx.fillStyle = '#F5F0E6';
      ctx.fill();
      ctx.beginPath();
      ctx.arc((49 + neckStretch) * scale, (-30 + headDrop) * scale, 1.15 * scale, 0, Math.PI * 2);
      ctx.fillStyle = accentColor;
      ctx.fill();

      // Near-side muscular legs (drawn in front of barrel)
      drawLeg(19 * scale, 3 * scale, getPhase(0), true, swingAmp, gallopBlend, '#0d241b', accentColor, scale);
      drawLeg(-25 * scale, 1 * scale, getPhase(2), false, swingAmp, gallopBlend, '#0d241b', accentColor, scale);

      ctx.restore();

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, [enabled, accentColor, midnightColor]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-[115] pointer-events-none select-none"
    />
  );
}
