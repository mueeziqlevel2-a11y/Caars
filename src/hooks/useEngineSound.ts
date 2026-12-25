import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Procedural S58 3.0L twin-turbo inline-six acoustic synthesizer via Web Audio API.
 * Models 3rd-order firing pulses (1-5-3-6-2-4), exhaust resonance, turbo spool whine,
 * cold-start bark flare, and overrun crackle on throttle lift.
 */
export function useEngineSound() {
  const [enabled, setEnabled] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const oscPrimaryRef = useRef<OscillatorNode | null>(null);
  const oscSubRef = useRef<OscillatorNode | null>(null);
  const oscHarmRef = useRef<OscillatorNode | null>(null);
  const oscTurboRef = useRef<OscillatorNode | null>(null);
  const filterRef = useRef<BiquadFilterNode | null>(null);
  const turboGainRef = useRef<GainNode | null>(null);
  const currentRpmRef = useRef(1200);
  const lastRpmRef = useRef(1200);

  const ensureContext = useCallback(() => {
    if (ctxRef.current) return ctxRef.current;

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = 0.0;
    master.connect(ctx.destination);

    // Exhaust body low-pass / bandpass warmth
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 2.4;
    filter.connect(master);

    // Wave shaper for aggressive twin-turbo inline-6 rasp
    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i * 2) / 256 - 1;
      curve[i] = Math.tanh(x * 2.2) * 0.85;
    }
    shaper.curve = curve;
    shaper.connect(filter);

    // 3rd order inline-6 fundamental: f = (RPM / 60) * 3
    const oscPrimary = ctx.createOscillator();
    oscPrimary.type = 'sawtooth';
    oscPrimary.frequency.value = 60;
    const g1 = ctx.createGain();
    g1.gain.value = 0.28;
    oscPrimary.connect(g1).connect(shaper);

    // Sub rumble (1.5 order)
    const oscSub = ctx.createOscillator();
    oscSub.type = 'triangle';
    oscSub.frequency.value = 30;
    const g2 = ctx.createGain();
    g2.gain.value = 0.34;
    oscSub.connect(g2).connect(shaper);

    // 6th order inline-6 metallic howl
    const oscHarm = ctx.createOscillator();
    oscHarm.type = 'square';
    oscHarm.frequency.value = 120;
    const g3 = ctx.createGain();
    g3.gain.value = 0.08;
    oscHarm.connect(g3).connect(shaper);

    // Twin-turbo spool whistle
    const oscTurbo = ctx.createOscillator();
    oscTurbo.type = 'sine';
    oscTurbo.frequency.value = 1400;
    const turboGain = ctx.createGain();
    turboGain.gain.value = 0.002;
    oscTurbo.connect(turboGain).connect(master);

    oscPrimary.start();
    oscSub.start();
    oscHarm.start();
    oscTurbo.start();

    ctxRef.current = ctx;
    masterGainRef.current = master;
    oscPrimaryRef.current = oscPrimary;
    oscSubRef.current = oscSub;
    oscHarmRef.current = oscHarm;
    oscTurboRef.current = oscTurbo;
    filterRef.current = filter;
    turboGainRef.current = turboGain;

    return ctx;
  }, []);

  const triggerCrackle = useCallback(() => {
    const ctx = ctxRef.current;
    const master = masterGainRef.current;
    if (!ctx || !master || !enabled) return;

    const bufferSize = Math.floor(ctx.sampleRate * 0.055);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.2));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 320 + Math.random() * 280;
    bp.Q.value = 1.6;

    const popGain = ctx.createGain();
    popGain.gain.value = 0.22;

    noise.connect(bp).connect(popGain).connect(master);
    noise.start();
  }, [enabled]);

  const setRpm = useCallback(
    (rpm: number) => {
      const clamped = Math.max(850, Math.min(7200, rpm));
      const prev = lastRpmRef.current;
      currentRpmRef.current = clamped;
      lastRpmRef.current = clamped;

      const ctx = ctxRef.current;
      if (!ctx || !oscPrimaryRef.current || !oscSubRef.current || !oscHarmRef.current || !oscTurboRef.current || !filterRef.current || !turboGainRef.current) {
        return;
      }

      const now = ctx.currentTime;
      const baseFreq = (clamped / 60) * 3; // 3 firings per crank rev on I6
      const ratio = (clamped - 850) / (7200 - 850);

      oscPrimaryRef.current.frequency.setTargetAtTime(baseFreq, now, 0.06);
      oscSubRef.current.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.06);
      oscHarmRef.current.frequency.setTargetAtTime(baseFreq * 2.01, now, 0.06);
      oscTurboRef.current.frequency.setTargetAtTime(1100 + ratio * 2600, now, 0.12);
      turboGainRef.current.gain.setTargetAtTime(0.002 + ratio * 0.018, now, 0.12);
      filterRef.current.frequency.setTargetAtTime(280 + ratio * 1850, now, 0.07);

      // Overrun crackle on fast throttle drop
      if (prev - clamped > 180 && clamped > 2200 && Math.random() > 0.35) {
        triggerCrackle();
      }
    },
    [triggerCrackle]
  );

  const playColdStart = useCallback(() => {
    const ctx = ensureContext();
    if (!ctx || !masterGainRef.current) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    masterGainRef.current.gain.cancelScheduledValues(now);
    masterGainRef.current.gain.setTargetAtTime(0.24, now, 0.08);
    setEnabled(true);

    // Cold-start flare up to 2400 RPM then settle to 1100 idle
    const flare = [
      { t: 0, r: 900 },
      { t: 0.18, r: 2450 },
      { t: 0.55, r: 1900 },
      { t: 1.2, r: 1100 },
    ];
    flare.forEach(({ t, r }) => {
      window.setTimeout(() => {
        if (ctxRef.current) setRpm(r);
      }, t * 1000);
    });
  }, [ensureContext, setRpm]);

  const toggleSound = useCallback(() => {
    if (!enabled) {
      playColdStart();
    } else {
      const ctx = ctxRef.current;
      const master = masterGainRef.current;
      if (ctx && master) {
        master.gain.setTargetAtTime(0.0, ctx.currentTime, 0.08);
      }
      setEnabled(false);
    }
  }, [enabled, playColdStart]);

  useEffect(() => {
    return () => {
      if (ctxRef.current) {
        ctxRef.current.close().catch(() => {});
        ctxRef.current = null;
      }
    };
  }, []);

  return {
    enabled,
    toggleSound,
    playColdStart,
    setRpm,
    currentRpmRef,
  };
}
