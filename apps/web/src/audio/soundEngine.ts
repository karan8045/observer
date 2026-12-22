'use client';

/**
 * Procedural Web Audio synthesizer for OBSERVER.
 * Generates state-dependent cosmic ambience and scientific instrument cues
 * purely via Web Audio API with zero external audio assets.
 */
class ObserverSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneOscA: OscillatorNode | null = null;
  private droneOscB: OscillatorNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private enabled = true;
  private volume = 0.28;
  private initialized = false;

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? this.volume : 0;
      this.masterGain.connect(this.ctx.destination);

      this.droneFilter = this.ctx.createBiquadFilter();
      this.droneFilter.type = 'lowpass';
      this.droneFilter.frequency.value = 180;
      this.droneFilter.connect(this.masterGain);

      this.droneOscA = this.ctx.createOscillator();
      this.droneOscA.type = 'sine';
      this.droneOscA.frequency.value = 46;
      const gA = this.ctx.createGain();
      gA.gain.value = 0.26;
      this.droneOscA.connect(gA);
      gA.connect(this.droneFilter);

      this.droneOscB = this.ctx.createOscillator();
      this.droneOscB.type = 'triangle';
      this.droneOscB.frequency.value = 69.3;
      const gB = this.ctx.createGain();
      gB.gain.value = 0.1;
      this.droneOscB.connect(gB);
      gB.connect(this.droneFilter);

      this.droneOscA.start();
      this.droneOscB.start();
      this.initialized = true;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.enabled ? this.volume : 0, this.ctx.currentTime, 0.08);
    }
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(enabled ? this.volume : 0, this.ctx.currentTime, 0.1);
    }
  }

  updateAmbience(state: {
    entropy: number;
    stability: number;
    fractured: boolean;
    eyesOpen: boolean;
  }): void {
    if (!this.initialized || !this.ctx || !this.droneOscA || !this.droneOscB || !this.droneFilter) return;
    const t = this.ctx.currentTime;
    if (!state.eyesOpen) {
      this.droneFilter.frequency.setTargetAtTime(85, t, 0.25);
      this.droneOscA.frequency.setTargetAtTime(38, t, 0.25);
      this.droneOscB.frequency.setTargetAtTime(41.5, t, 0.25);
      return;
    }
    if (state.fractured) {
      this.droneFilter.frequency.setTargetAtTime(640, t, 0.2);
      this.droneOscA.frequency.setTargetAtTime(52, t, 0.15);
      this.droneOscB.frequency.setTargetAtTime(73.8, t, 0.15);
    } else if (state.stability > 0.72) {
      // Anchored harmonic chord
      this.droneFilter.frequency.setTargetAtTime(280, t, 0.35);
      this.droneOscA.frequency.setTargetAtTime(55, t, 0.35);
      this.droneOscB.frequency.setTargetAtTime(82.4, t, 0.35);
    } else {
      // Probabilistic resonance scaled by Shannon entropy
      const cutoff = 120 + state.entropy * 150;
      this.droneFilter.frequency.setTargetAtTime(cutoff, t, 0.35);
      this.droneOscA.frequency.setTargetAtTime(46 + state.entropy * 4, t, 0.35);
      this.droneOscB.frequency.setTargetAtTime(69 + state.entropy * 9, t, 0.35);
    }
  }

  playObservePing(): void {
    this.playTone(580, 0.12, 'sine', 0.11, 860);
  }

  playCollapseChime(): void {
    this.playTone(440, 0.28, 'sine', 0.14, 659.25);
    setTimeout(() => this.playTone(659.25, 0.22, 'sine', 0.08, 880), 80);
  }

  playShutter(): void {
    this.playTone(1200, 0.04, 'square', 0.09, 280);
    setTimeout(() => this.playTone(340, 0.06, 'triangle', 0.07, 180), 45);
  }

  playContradiction(): void {
    this.playTone(160, 0.55, 'sawtooth', 0.16, 92);
    setTimeout(() => this.playTone(233, 0.45, 'sawtooth', 0.12, 110), 120);
  }

  playWaterCue(): void {
    this.playTone(310, 0.35, 'sine', 0.08, 420);
  }

  private playTone(
    startFreq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    endFreq?: number
  ): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    if (this.ctx.state === 'suspended') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }
}

export const soundEngine = new ObserverSoundEngine();
