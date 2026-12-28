let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let driveCurve: Float32Array<ArrayBuffer> | null = null;
let lastPlayedAt = 0;
let soundEnabled = true;

export function setHorseSoundEnabled(enabled: boolean): void {
  soundEnabled = enabled;
}

export function isHorseSoundEnabled(): boolean {
  return soundEnabled;
}

function makeDistortionCurve(amount: number): Float32Array<ArrayBuffer> {
  const samples = 512;
  const buffer = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buffer);
  const k = amount;
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
  }
  return curve;
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => undefined);
  }
  if (!noiseBuffer) {
    const length = Math.floor(audioCtx.sampleRate * 1.15);
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.18) * 1.7));
    }
    noiseBuffer = buffer;
  }
  if (!driveCurve) {
    driveCurve = makeDistortionCurve(7.5);
  }
  return audioCtx;
}

/**
 * Lightweight, visceral roaring horse neigh (~0.98s) optimized for zero frame lag:
 * deep chest growl, fluttering nostril blast, 3-band vocal formants, warm saturation,
 * and low-CPU open-air delay echo.
 */
export function playHorseNeigh(volume = 0.34): void {
  if (!soundEnabled) return;
  const nowMs = Date.now();
  if (nowMs - lastPlayedAt < 400) return;
  lastPlayedAt = nowMs;

  try {
    const ctx = getContext();
    if (!ctx) return;

    const now = ctx.currentTime + 0.008;
    const duration = 0.98;
    const pitchScale = 0.92 + Math.random() * 0.16;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.exponentialRampToValueAtTime(volume * 0.95, now + 0.065);
    masterGain.gain.setValueAtTime(volume, now + 0.18);
    masterGain.gain.exponentialRampToValueAtTime(volume * 0.82, now + 0.48);
    masterGain.gain.exponentialRampToValueAtTime(volume * 0.36, now + 0.78);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const chestShelf = ctx.createBiquadFilter();
    chestShelf.type = 'lowshelf';
    chestShelf.frequency.value = 210;
    chestShelf.gain.value = 8.5;

    const shaper = ctx.createWaveShaper();
    shaper.curve = driveCurve;
    shaper.oversample = 'none';

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 18;
    comp.ratio.value = 4.5;
    comp.attack.value = 0.006;
    comp.release.value = 0.18;

    masterGain.connect(chestShelf);
    chestShelf.connect(shaper);
    shaper.connect(comp);
    comp.connect(ctx.destination);

    // Lightweight woodland echo (Delay + lowpass feedback instead of heavy Convolver FFT)
    const echoDelay = ctx.createDelay(0.4);
    echoDelay.delayTime.value = 0.11;
    const echoFilter = ctx.createBiquadFilter();
    echoFilter.type = 'lowpass';
    echoFilter.frequency.value = 1600;
    const echoWet = ctx.createGain();
    echoWet.gain.value = 0.16;
    comp.connect(echoDelay);
    echoDelay.connect(echoFilter);
    echoFilter.connect(echoWet);
    echoWet.connect(ctx.destination);

    // LAYER 1: Deep V8-like chest roar & fluttering ribcage rumble
    const roarOscA = ctx.createOscillator();
    roarOscA.type = 'sawtooth';
    roarOscA.frequency.setValueAtTime(76 * pitchScale, now);
    roarOscA.frequency.exponentialRampToValueAtTime(142 * pitchScale, now + 0.14);
    roarOscA.frequency.exponentialRampToValueAtTime(118 * pitchScale, now + 0.44);
    roarOscA.frequency.exponentialRampToValueAtTime(58 * pitchScale, now + duration);

    const roarOscB = ctx.createOscillator();
    roarOscB.type = 'triangle';
    roarOscB.frequency.setValueAtTime(152 * pitchScale, now);
    roarOscB.frequency.exponentialRampToValueAtTime(286 * pitchScale, now + 0.14);
    roarOscB.frequency.exponentialRampToValueAtTime(220 * pitchScale, now + 0.46);
    roarOscB.frequency.exponentialRampToValueAtTime(102 * pitchScale, now + duration);

    const flutterLfo = ctx.createOscillator();
    flutterLfo.type = 'sine';
    flutterLfo.frequency.setValueAtTime(27, now);
    flutterLfo.frequency.linearRampToValueAtTime(19, now + duration);

    const flutterAmp = ctx.createGain();
    flutterAmp.gain.value = 0.42;

    const roarFilter = ctx.createBiquadFilter();
    roarFilter.type = 'lowpass';
    roarFilter.Q.value = 2.6;
    roarFilter.frequency.setValueAtTime(290 * pitchScale, now);
    roarFilter.frequency.exponentialRampToValueAtTime(540 * pitchScale, now + 0.18);
    roarFilter.frequency.exponentialRampToValueAtTime(190 * pitchScale, now + duration);

    const roarGain = ctx.createGain();
    roarGain.gain.setValueAtTime(0.001, now);
    roarGain.gain.exponentialRampToValueAtTime(0.62, now + 0.08);
    roarGain.gain.exponentialRampToValueAtTime(0.45, now + 0.45);
    roarGain.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.96);

    flutterLfo.connect(flutterAmp);
    flutterAmp.connect(roarGain.gain);
    roarOscA.connect(roarFilter);
    roarOscB.connect(roarFilter);
    roarFilter.connect(roarGain);
    roarGain.connect(masterGain);

    // LAYER 2: Multi-formant stallion vocal whinny
    const vOsc1 = ctx.createOscillator();
    vOsc1.type = 'sawtooth';
    vOsc1.frequency.setValueAtTime(340 * pitchScale, now);
    vOsc1.frequency.exponentialRampToValueAtTime(840 * pitchScale, now + 0.12);
    vOsc1.frequency.exponentialRampToValueAtTime(760 * pitchScale, now + 0.34);
    vOsc1.frequency.exponentialRampToValueAtTime(480 * pitchScale, now + 0.62);
    vOsc1.frequency.exponentialRampToValueAtTime(215 * pitchScale, now + duration);

    const vOsc2 = ctx.createOscillator();
    vOsc2.type = 'sawtooth';
    vOsc2.detune.value = 14;
    vOsc2.frequency.setValueAtTime(346 * pitchScale, now);
    vOsc2.frequency.exponentialRampToValueAtTime(852 * pitchScale, now + 0.12);
    vOsc2.frequency.exponentialRampToValueAtTime(748 * pitchScale, now + 0.34);
    vOsc2.frequency.exponentialRampToValueAtTime(472 * pitchScale, now + 0.62);
    vOsc2.frequency.exponentialRampToValueAtTime(208 * pitchScale, now + duration);

    const vibLfo = ctx.createOscillator();
    vibLfo.type = 'sine';
    vibLfo.frequency.setValueAtTime(14.5, now);
    vibLfo.frequency.linearRampToValueAtTime(18.5, now + 0.25);
    vibLfo.frequency.linearRampToValueAtTime(11.5, now + duration);

    const vibGain = ctx.createGain();
    vibGain.gain.setValueAtTime(18 * pitchScale, now);
    vibGain.gain.linearRampToValueAtTime(54 * pitchScale, now + 0.22);
    vibGain.gain.linearRampToValueAtTime(26 * pitchScale, now + duration);

    vibLfo.connect(vibGain);
    vibGain.connect(vOsc1.frequency);
    vibGain.connect(vOsc2.frequency);

    const fChest = ctx.createBiquadFilter();
    fChest.type = 'bandpass';
    fChest.Q.value = 2.0;
    fChest.frequency.setValueAtTime(480 * pitchScale, now);
    fChest.frequency.exponentialRampToValueAtTime(640 * pitchScale, now + 0.18);
    fChest.frequency.exponentialRampToValueAtTime(320 * pitchScale, now + duration);

    const fThroat = ctx.createBiquadFilter();
    fThroat.type = 'bandpass';
    fThroat.Q.value = 3.6;
    fThroat.frequency.setValueAtTime(980 * pitchScale, now);
    fThroat.frequency.exponentialRampToValueAtTime(1520 * pitchScale, now + 0.15);
    fThroat.frequency.exponentialRampToValueAtTime(760 * pitchScale, now + duration);

    const fNasal = ctx.createBiquadFilter();
    fNasal.type = 'bandpass';
    fNasal.Q.value = 4.4;
    fNasal.frequency.setValueAtTime(2150 * pitchScale, now);
    fNasal.frequency.exponentialRampToValueAtTime(2880 * pitchScale, now + 0.16);
    fNasal.frequency.exponentialRampToValueAtTime(1380 * pitchScale, now + duration);

    const fg1 = ctx.createGain();
    fg1.gain.value = 0.68;
    const fg2 = ctx.createGain();
    fg2.gain.value = 0.56;
    const fg3 = ctx.createGain();
    fg3.gain.value = 0.28;

    vOsc1.connect(fChest);
    vOsc2.connect(fChest);
    vOsc1.connect(fThroat);
    vOsc2.connect(fThroat);
    vOsc1.connect(fNasal);
    vOsc2.connect(fNasal);
    fChest.connect(fg1);
    fThroat.connect(fg2);
    fNasal.connect(fg3);
    fg1.connect(masterGain);
    fg2.connect(masterGain);
    fg3.connect(masterGain);

    // LAYER 3: Forceful nostril air roar & trailing nicker snort
    if (noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;

      const nBand = ctx.createBiquadFilter();
      nBand.type = 'bandpass';
      nBand.Q.value = 1.4;
      nBand.frequency.setValueAtTime(1150, now);
      nBand.frequency.exponentialRampToValueAtTime(1850, now + 0.14);
      nBand.frequency.exponentialRampToValueAtTime(420, now + duration);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.exponentialRampToValueAtTime(0.46, now + 0.045);
      nGain.gain.exponentialRampToValueAtTime(0.24, now + 0.36);
      nGain.gain.exponentialRampToValueAtTime(0.32, now + 0.68);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      noise.connect(nBand);
      nBand.connect(nGain);
      nGain.connect(masterGain);

      noise.start(now);
      noise.stop(now + duration + 0.04);
    }

    roarOscA.start(now);
    roarOscB.start(now);
    flutterLfo.start(now);
    vOsc1.start(now);
    vOsc2.start(now);
    vibLfo.start(now);

    const stopAt = now + duration + 0.04;
    roarOscA.stop(stopAt);
    roarOscB.stop(stopAt);
    flutterLfo.stop(stopAt);
    vOsc1.stop(stopAt);
    vOsc2.stop(stopAt);
    vibLfo.stop(stopAt);
  } catch {
    // Ignore autoplay or restricted-device errors safely
  }
}
