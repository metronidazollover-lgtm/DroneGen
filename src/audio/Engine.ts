/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { DroneEngineSettings, ChantNote, ByzantineModeInfo } from '../types';

// Predefined Byzantine/Eastern Liturgical scales (using safe low bass-baritone frequencies)
export const BYZANTINE_MODES: ByzantineModeInfo[] = [
  {
    id: 'PLAGAL_IV',
    name: 'Plagal IV Mode (Hypophrygian)',
    greekName: 'Ήχος Πλάγιος του Τετάρτου',
    description: 'The standard heavy, prayerful, and meditative liturgical state. Focuses on peace, sub-bass stability, and infinite depth.',
    notes: [
      { name: 'Ni (E2)', frequency: 82.41 },
      { name: 'Pa (F#2)', frequency: 92.50 },
      { name: 'Bou (G2)', frequency: 98.00 },
      { name: 'Ga (A2)', frequency: 110.00 },
      { name: 'Di (B2)', frequency: 123.47 },
      { name: 'Ke (C3)', frequency: 130.81 },
      { name: 'Zo (D3)', frequency: 146.83 },
      { name: 'Ni (E3)', frequency: 164.81 }
    ]
  },
  {
    id: 'MODE_I',
    name: 'First Mode (Dorian Style)',
    greekName: 'Ήχος Πρώτος',
    description: 'Solemn, processional, and ancient. Traditional liturgical mode for opening chants.',
    notes: [
      { name: 'Pa (D2)', frequency: 73.42 },
      { name: 'Bou (E2)', frequency: 82.41 },
      { name: 'Ga (F2)', frequency: 87.31 },
      { name: 'Di (G2)', frequency: 98.00 },
      { name: 'Ke (A2)', frequency: 110.00 },
      { name: 'Zo (B♭2)', frequency: 116.54 },
      { name: 'Ni (C3)', frequency: 130.81 },
      { name: 'Pa (D3)', frequency: 146.83 }
    ]
  },
  {
    id: 'PHRYGIAN',
    name: 'Mystical Phrygian Mode',
    greekName: 'Ήχος Τρίτος - Φρύγιος',
    description: 'Haunting semitones that create a deep, heavy, oppressive tension fitting for drone metal cathedrals.',
    notes: [
      { name: 'E2', frequency: 82.41 },
      { name: 'F2', frequency: 87.31 },
      { name: 'G2', frequency: 98.00 },
      { name: 'A2', frequency: 110.00 },
      { name: 'B2', frequency: 123.47 },
      { name: 'C3', frequency: 130.81 },
      { name: 'D3', frequency: 146.83 },
      { name: 'E3', frequency: 164.81 }
    ]
  },
  {
    id: 'ENHARMONIC',
    name: 'Byzantine Enharmonic (Mysticus)',
    greekName: 'Ήχος Βαρύς - Διατονικός',
    description: 'Uses interval augmentations to create a dark, ritualistic, Levantine medieval landscape.',
    notes: [
      { name: 'Zo (F#2)', frequency: 92.50 },
      { name: 'Ni (G2)', frequency: 98.00 },
      { name: 'Pa (A♭2)', frequency: 103.83 },
      { name: 'Bou (B2)', frequency: 123.47 },
      { name: 'Ga (C3)', frequency: 130.81 },
      { name: 'Di (D3)', frequency: 146.83 },
      { name: 'Ke (E♭3)', frequency: 155.56 },
      { name: 'Zo (F#3)', frequency: 185.00 }
    ]
  }
];

export class MonolithAudioEngine {
  private ctx: AudioContext | null = null;
  private isInitialized = false;

  // Audio Nodes References
  private masterGain: GainNode | null = null;
  private distortionNode: WaveShaperNode | null = null;
  private cabinetsFilter1: BiquadFilterNode | null = null;
  private cabinetsFilter2: BiquadFilterNode | null = null;

  // Drone Oscillators
  private oscRoot1: OscillatorNode | null = null;
  private oscRoot2: OscillatorNode | null = null; // Detuned root
  private oscFifth: OscillatorNode | null = null; // Perfect Fifth
  private oscSub: OscillatorNode | null = null; // Deep Sub Sub
  
  private droneGainRoot: GainNode | null = null;
  private droneGainFifth: GainNode | null = null;
  private droneGainSub: GainNode | null = null;

  // Byzantine Vocal Section
  private vocalOsc: OscillatorNode | null = null;
  private vocalIsonOsc: GainNode | null = null; // Constant vocal drone holding "Ison"
  private isonSource: OscillatorNode | null = null;
  
  private vocalGain: GainNode | null = null;
  private isonGain: GainNode | null = null;

  // Formant Filter Nodes for Vocal Tract (Parallel BP Filters)
  private formantGainF1: GainNode | null = null;
  private formantGainF2: GainNode | null = null;
  private formantGainF3: GainNode | null = null;
  private formantBPF1: BiquadFilterNode | null = null;
  private formantBPF2: BiquadFilterNode | null = null;
  private formantBPF3: BiquadFilterNode | null = null;

  // Reverb System (FDN or Algorithmic Multi-Tap Loop feedback)
  private reverbWetGain: GainNode | null = null;
  private reverbDryGain: GainNode | null = null;
  private reverbCombGains: GainNode[] = [];
  private reverbCombDelays: DelayNode[] = [];

  // Analyser for real-time visualization
  public analyser: AnalyserNode | null = null;

  // Chant Progression Sequencer Settings
  private activeNoteIndex = 0;
  private currentFreq = 82.41;
  private targetFreq = 82.41;
  private sequencerTimer: any = null;
  private vibratoLfo: OscillatorNode | null = null;
  private vibratoGain: GainNode | null = null;

  constructor() {
    // Left empty. First user gesture calls initialize()
  }

  public initialize() {
    if (this.isInitialized) return;

    // Create AudioContext with low-latency target
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    this.ctx = new AudioContextClass({ latencyHint: 'playback' });

    const ctx = this.ctx as AudioContext;

    // 1. Create main structures
    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.3, ctx.currentTime);

    // Dynamic compression to avoid physical blowouts while maximizing volume pressure
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.setValueAtTime(-3, ctx.currentTime);
    limiter.knee.setValueAtTime(12, ctx.currentTime);
    limiter.ratio.setValueAtTime(20, ctx.currentTime);
    limiter.attack.setValueAtTime(0.003, ctx.currentTime);
    limiter.release.setValueAtTime(0.12, ctx.currentTime);

    // Analyser setup
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 256;

    // Connect sequence: Master Gain -> Limiter -> Analyser -> Destination
    this.masterGain.connect(limiter);
    limiter.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    // 2. Setup Sunn O))) style Distortion Stack & Cabinets filter
    this.distortionNode = ctx.createWaveShaper();
    this.distortionNode.curve = this.makeDistortionCurve(65); // Default heavy drive
    this.distortionNode.oversample = '4x';

    // 24dB slope simulating heavy vintage oversized 4x12 bass stack cabinets
    this.cabinetsFilter1 = ctx.createBiquadFilter();
    this.cabinetsFilter1.type = 'lowpass';
    this.cabinetsFilter1.frequency.setValueAtTime(220, ctx.currentTime); // keep it extremely dark
    this.cabinetsFilter1.Q.setValueAtTime(1.5, ctx.currentTime);

    this.cabinetsFilter2 = ctx.createBiquadFilter();
    this.cabinetsFilter2.type = 'lowpass';
    this.cabinetsFilter2.frequency.setValueAtTime(320, ctx.currentTime);
    this.cabinetsFilter2.Q.setValueAtTime(0.8, ctx.currentTime);

    // Connect Distortion to Cabinets, then Cabinets to Master Gain
    this.distortionNode.connect(this.cabinetsFilter1);
    this.cabinetsFilter1.connect(this.cabinetsFilter2);
    this.cabinetsFilter2.connect(this.masterGain);

    // 3. Initialize Drone Sound Oscillators
    this.droneGainRoot = ctx.createGain();
    this.droneGainRoot.gain.setValueAtTime(0.35, ctx.currentTime);
    this.droneGainFifth = ctx.createGain();
    this.droneGainFifth.gain.setValueAtTime(0.20, ctx.currentTime);
    this.droneGainSub = ctx.createGain();
    this.droneGainSub.gain.setValueAtTime(0.40, ctx.currentTime); // Heavy sub bass!

    // All Drone Gains feed into physical distortion stack
    this.droneGainRoot.connect(this.distortionNode);
    this.droneGainFifth.connect(this.distortionNode);
    this.droneGainSub.connect(this.distortionNode);

    // 4. Initialize Vocal Formant Synthesis (Byzantine Chant Section)
    this.vocalGain = ctx.createGain();
    this.vocalGain.gain.setValueAtTime(0.12, ctx.currentTime);

    this.vocalIsonOsc = ctx.createGain();
    this.vocalIsonOsc.gain.setValueAtTime(0.06, ctx.currentTime);

    // Setup parallel formant filter tracks to mimic vocal tract resonances of throat chanting
    this.formantGainF1 = ctx.createGain();
    this.formantGainF2 = ctx.createGain();
    this.formantGainF3 = ctx.createGain();

    this.formantBPF1 = ctx.createBiquadFilter();
    this.formantBPF1.type = 'bandpass';
    this.formantBPF2 = ctx.createBiquadFilter();
    this.formantBPF2.type = 'bandpass';
    this.formantBPF3 = ctx.createBiquadFilter();
    this.formantBPF3.type = 'bandpass';

    // Connect Formant Filters in parallel to reconstruct vowels
    this.formantGainF1.connect(this.formantBPF1);
    this.formantGainF2.connect(this.formantBPF2);
    this.formantGainF3.connect(this.formantBPF3);

    // Set vowel defaults (Byzantine Monastic "Uuu" - heavy sub-harmonic drone vocal)
    this.applyVowelFormants('U');

    // Combine Formants into Vocal Output
    this.formantBPF1.connect(this.vocalGain);
    this.formantBPF2.connect(this.vocalGain);
    this.formantBPF3.connect(this.vocalGain);

    // Also route the constants vocal tone holding 'Ison'
    this.vocalIsonOsc.connect(this.vocalGain);

    // Route vocal track into the reverb and master gain
    this.vocalGain.connect(this.masterGain);

    // 5. Procedural Cathedral Reverb Integration
    this.setupCathedralReverb();

    this.isInitialized = true;
  }

  // Generate customized wave shaper transfer curve
  private makeDistortionCurve(amount: number): Float32Array {
    const k = typeof amount === 'number' ? amount : 50;
    const n_samples = 44100;
    const curve = new Float32Array(n_samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < n_samples; ++i) {
      const x = (i * 2) / n_samples - 1;
      // High compression hard/soft ceiling formula for rich distorted metal overtones
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  /**
   * Procedural design of a gigantic cavernous Cathedral Reverb
   * Combines parallel delay lines with high feedback to create infinite echo decay density
   */
  private setupCathedralReverb() {
    if (!this.ctx || !this.masterGain) return;

    const ctx = this.ctx;
    this.reverbDryGain = ctx.createGain();
    this.reverbWetGain = ctx.createGain();
    
    this.reverbDryGain.gain.setValueAtTime(0.7, ctx.currentTime);
    this.reverbWetGain.gain.setValueAtTime(0.65, ctx.currentTime); // Very wet cathedral settings

    // Feed the main signals into Reverb splitter
    this.masterGain.connect(this.reverbDryGain);
    this.masterGain.connect(this.reverbWetGain);

    // Delay lines with prime relative ratios (prevents ringing resonances, guarantees lush diffusion)
    const delayTimes = [0.083, 0.097, 0.113, 0.131, 0.149, 0.167];
    const feedbacks = [0.82, 0.81, 0.80, 0.79, 0.78, 0.75]; // Extreme feedback for cavernous decay

    for (let i = 0; i < delayTimes.length; i++) {
      const delay = ctx.createDelay(1.0);
      delay.delayTime.setValueAtTime(delayTimes[i], ctx.currentTime);

      const delayFeedback = ctx.createGain();
      // Decay multiplier based on setting controls
      delayFeedback.gain.setValueAtTime(feedbacks[i], ctx.currentTime);

      // Loop back
      delay.connect(delayFeedback);
      delayFeedback.connect(delay);

      // Connect sources to delay line, then route delay line to Reverb output node
      this.masterGain.connect(delay);
      delay.connect(this.reverbWetGain);

      // Hold references to inspect/tweak feedback decays
      this.reverbCombDelays.push(delay);
      this.reverbCombGains.push(delayFeedback);
    }

    // Connect Dry & Wet elements directly to main output destination
    this.reverbDryGain.connect(ctx.destination);
    this.reverbWetGain.connect(ctx.destination);
  }

  // Vowel Formant Presets (F1 & F2 band resonances, with relative gains)
  public applyVowelFormants(vowel: 'U' | 'O' | 'A') {
    if (!this.ctx || !this.formantBPF1 || !this.formantBPF2 || !this.formantBPF3) return;

    const ctx = this.ctx;
    const t = ctx.currentTime;

    // Standard human male throat formant frequencies (Hz), bandwidths, and target dB boosts
    let f1 = 300, q1 = 8,  g1 = 1.0;
    let f2 = 650, q2 = 8,  g2 = 0.6;
    let f3 = 2200, q3 = 4, g3 = 0.25;

    if (vowel === 'O') {
      f1 = 450; q1 = 9; g1 = 1.1;
      f2 = 800; q2 = 9; g2 = 0.8;
      f3 = 2400; q3 = 4; g3 = 0.15;
    } else if (vowel === 'A') {
      f1 = 700; q1 = 10; g1 = 1.2;
      f2 = 1150; q2 = 9; g2 = 1.0;
      f3 = 2440; q3 = 5; g3 = 0.3;
    }

    // Smoothly transit formant states to prevent visual or oral audio popping
    this.formantBPF1.frequency.exponentialRampToValueAtTime(f1, t + 0.3);
    this.formantBPF1.Q.setValueAtTime(q1, t);
    this.formantGainF1!.gain.linearRampToValueAtTime(g1, t + 0.3);

    this.formantBPF2.frequency.exponentialRampToValueAtTime(f2, t + 0.3);
    this.formantBPF2.Q.setValueAtTime(q2, t);
    this.formantGainF2!.gain.linearRampToValueAtTime(g2, t + 0.3);

    this.formantBPF3.frequency.exponentialRampToValueAtTime(f3, t + 0.3);
    this.formantBPF3.Q.setValueAtTime(q3, t);
    this.formantGainF3!.gain.linearRampToValueAtTime(g3, t + 0.3);
  }

  /**
   * Starts playing the entire monolithic soundscape
   */
  public start(settings: DroneEngineSettings) {
    if (!this.ctx) {
      this.initialize();
    }
    const ctx = this.ctx!;
    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    const t = ctx.currentTime;

    // Safety check - stop any preexistent nodes first
    this.stopNodesOnly();

    // 1. Configure oscillators for Sub Bass & Power Chord
    const rootFreq = settings.subBassFrequency; // E.g., 41.2Hz (E1)
    const fifthFreq = rootFreq * 1.5; // E.g., 61.8Hz (B1)
    const subFreq = rootFreq * 0.5; // E.g., 20.6Hz (E0 physically intense sub-harmonic)

    // Detuned sawtooth tracks for rich chorusing and solid acoustic movement
    this.oscRoot1 = ctx.createOscillator();
    this.oscRoot1.type = 'sawtooth';
    this.oscRoot1.frequency.setValueAtTime(rootFreq - 0.12, t);

    this.oscRoot2 = ctx.createOscillator();
    this.oscRoot2.type = 'sawtooth';
    this.oscRoot2.frequency.setValueAtTime(rootFreq + 0.12, t);

    // Perfect fifth is a Square wave to trigger beautiful feedback overtones in the distortion shaper
    this.oscFifth = ctx.createOscillator();
    this.oscFifth.type = 'square';
    this.oscFifth.frequency.setValueAtTime(fifthFreq, t);

    // Deep sub foundation (sine wave to push physical clean sub-pressure through speakers)
    this.oscSub = ctx.createOscillator();
    this.oscSub.type = 'sine';
    this.oscSub.frequency.setValueAtTime(subFreq, t);

    // Connect Drone Oscillators
    this.oscRoot1.connect(this.droneGainRoot!);
    this.oscRoot2.connect(this.droneGainRoot!);
    this.oscFifth.connect(this.droneGainFifth!);
    this.oscSub.connect(this.droneGainSub!);

    // Start Drone Oscillators
    this.oscRoot1.start(t);
    this.oscRoot2.start(t);
    this.oscFifth.start(t);
    this.oscSub.start(t);

    // 2. Byzantine Liturgical Voice Setup (Chanter)
    this.vocalOsc = ctx.createOscillator();
    this.vocalOsc.type = 'sawtooth'; // Raw pulse rich in formants
    this.currentFreq = this.getModeRootFrequency(settings.byzantineMode);
    this.vocalOsc.frequency.setValueAtTime(this.currentFreq, t);

    // Connect voice oscillator to the formant filters
    this.vocalOsc.connect(this.formantGainF1!);
    this.vocalOsc.connect(this.formantGainF2!);
    this.vocalOsc.connect(this.formantGainF3!);
    this.vocalOsc.start(t);

    // Setup Ison (Continuous vocal harmonic base drone held stable at root pitch an octave below)
    this.isonSource = ctx.createOscillator();
    this.isonSource.type = 'triangle'; // smoother, softer background throat hum
    this.isonSource.frequency.setValueAtTime(this.currentFreq * 0.5, t);
    this.isonSource.connect(this.vocalIsonOsc!);
    this.isonSource.start(t);

    // Slow vibrato (vocal pitch micro-modulation representing Eastern psaltis style)
    this.vibratoLfo = ctx.createOscillator();
    this.vibratoLfo.frequency.setValueAtTime(4.2, t); // 4.2Hz sacred vibrato

    this.vibratoGain = ctx.createGain();
    this.vibratoGain.gain.setValueAtTime(0.8, t); // +/- 0.8Hz micro pitch swing

    this.vibratoLfo.connect(this.vibratoGain);
    this.vibratoGain.connect(this.vocalOsc.frequency);
    this.vibratoLfo.start(t);

    // Apply Live User Settings
    this.updateControls(settings);

    // 3. Initiate Liturgical Chant Automation (Step Sequencer at 30-50 BPM)
    if (settings.isAutoChanting) {
      this.startChantSequencer(settings);
    }
  }

  private getModeRootFrequency(modeId: string): number {
    const list = BYZANTINE_MODES.find(m => m.id === modeId);
    return list ? list.notes[0].frequency : 82.41;
  }

  public updateControls(settings: DroneEngineSettings) {
    if (!this.ctx || !this.isInitialized) return;

    const ctx = this.ctx;
    const t = ctx.currentTime;

    // A. Master Gain & Cabinet filter settings
    const masterVolValue = Math.max(0.001, settings.masterVolume * 0.45); // Safe scaling
    this.masterGain?.gain.setTargetAtTime(masterVolValue, t, 0.1);

    // Cabinet response tuning (make it dark/stifling or brighter feedback screaming)
    const cabinetFreq = settings.isLowpassTight ? 160 : 380;
    this.cabinetsFilter1?.frequency.setTargetAtTime(cabinetFreq, t, 0.4);
    this.cabinetsFilter2?.frequency.setTargetAtTime(cabinetFreq * 1.5, t, 0.4);

    // B. Distortion Drive Shaper Curves
    if (this.distortionNode) {
      // Map 0 -> 1 to heavy curve scale (30 to 180)
      const targetDrive = 30 + settings.distortionDrive * 120;
      this.distortionNode.curve = this.makeDistortionCurve(targetDrive);
    }

    // C. Root, Fifth and Sub Level Mixing
    this.droneGainRoot?.gain.setTargetAtTime(0.35, t, 0.2);
    this.droneGainFifth?.gain.setTargetAtTime(settings.fifthHarmonicVolume * 0.25, t, 0.2);
    this.droneGainSub?.gain.setTargetAtTime(0.45, t, 0.2);

    // D. Reverb Size & Cathedral Decay settings
    const reverbWetFactor = Math.max(0.01, settings.reverbWet * 0.9);
    this.reverbWetGain?.gain.setTargetAtTime(reverbWetFactor, t, 0.15);
    this.reverbDryGain?.gain.setTargetAtTime(1.0 - reverbWetFactor * 0.3, t, 0.15);

    // Set feedback scaling inside Cathedral Delay delays to stretch simulated acoustics up to 24s
    const decayMultiplier = 0.5 + settings.reverbDecay * 0.45; // maps 0.5 to 0.95 feedback
    this.reverbCombGains.forEach((g) => {
      g.gain.setTargetAtTime(decayMultiplier, t, 0.3);
    });

    // E. Vocal Register & Swell control
    const targetVocalVolume = settings.vocalSwell * 0.28;
    this.vocalGain?.gain.setTargetAtTime(targetVocalVolume, t, 0.34);
    this.vocalIsonOsc?.gain.setTargetAtTime(targetVocalVolume * 0.4, t, 0.4);

    // Adjust physical frequencies of raw carrier synth drone on the fly if user drags the slider
    const currentRoot = settings.subBassFrequency;
    this.oscRoot1?.frequency.setTargetAtTime(currentRoot - 0.12, t, 0.5);
    this.oscRoot2?.frequency.setTargetAtTime(currentRoot + 0.12, t, 0.5);
    this.oscFifth?.frequency.setTargetAtTime(currentRoot * 1.5, t, 0.5);
    this.oscSub?.frequency.setTargetAtTime(currentRoot * 0.5, t, 0.5);

    // If formant state is AUTO, we will trigger it in the sequencer loop. Let's force update if explicit.
    if (settings.vocalVowel !== 'AUTO') {
      this.applyVowelFormants(settings.vocalVowel);
    }
  }

  /**
   * Sacred Chanting Sequencer (Ancient melody looping)
   */
  public startChantSequencer(settings: DroneEngineSettings) {
    this.stopSequencerOnly();

    const bpmSpeed = settings.chantSpeed; // 30–50 bpm
    const beatIntervalMs = (60 / bpmSpeed) * 1000 * 2.5; // slow liturgical phrases (5 to 10 seconds per phrasing)

    const runSequenceStep = () => {
      if (!this.ctx || !this.isInitialized || !this.vocalOsc) return;

      const modeInfo = BYZANTINE_MODES.find(m => m.id === settings.byzantineMode) || BYZANTINE_MODES[0];
      const notes = modeInfo.notes;

      // Select next liturgical note
      // A meditative semi-random walk centered around ecclesiastical melodies
      const randomWalkChance = Math.random();
      if (randomWalkChance < 0.4) {
        // Step adjacent note
        const move = Math.random() > 0.5 ? 1 : -1;
        this.activeNoteIndex = (this.activeNoteIndex + move + notes.length) % notes.length;
      } else if (randomWalkChance < 0.7) {
        // Return to spiritual tonic (the home base of the chant mode)
        this.activeNoteIndex = 0;
      } else {
        // Jump to natural third or perfect fifth
        this.activeNoteIndex = [0, 2, 4, 7][Math.floor(Math.random() * 4)] % notes.length;
      }

      const targetNote = notes[this.activeNoteIndex];
      const selectedFrequency = this.getNoteFrequencyForRegister(targetNote.frequency, settings.vocalRegister);

      const t = this.ctx.currentTime;
      const portamentoDuration = 0.8 + Math.random() * 0.8; // beautiful slow liturgical sliding vocal transitions

      // Glissando / slide to target Byzantine note frequency
      this.vocalOsc.frequency.exponentialRampToValueAtTime(selectedFrequency, t + portamentoDuration);

      // Mutate Vowels during chanting if AUTO is selected to bring chants to life!
      if (settings.vocalVowel === 'AUTO') {
        const vowelArray: Array<'U' | 'O' | 'A'> = ['O', 'U', 'A'];
        // Rotate vowels at random intervals
        const selectedVowel = vowelArray[Math.floor(Math.random() * 3)];
        this.applyVowelFormants(selectedVowel);
      }

      // Re-trigger visual cues or schedules
      this.sequencerTimer = setTimeout(runSequenceStep, beatIntervalMs);
    };

    // Immediate execution
    runSequenceStep();
  }

  private getNoteFrequencyForRegister(baseFrequency: number, register: 'LOW_BARITONE' | 'DEEP_BASS' | 'OCTAVE_SUB'): number {
    switch (register) {
      case 'DEEP_BASS':
        return baseFrequency * 0.75; // Lower by perfect fourth
      case 'OCTAVE_SUB':
        return baseFrequency * 0.5; // Drop entire octave to deep throat rumble
      case 'LOW_BARITONE':
      default:
        return baseFrequency; // Standard E2-E3
    }
  }

  public triggerRitualBell() {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    // Create custom bell/impact using simple additive synthesis
    const frequencies = [110, 165, 220, 330, 440, 520, 660];
    const decays = [4.5, 3.2, 2.8, 1.8, 1.2, 0.8, 0.5];

    frequencies.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, t);

      gain.gain.setValueAtTime(0.0, t);
      // Sharp impact onset, very long physical metal decay echoing in Cathedral space
      gain.gain.linearRampToValueAtTime(0.08 / frequencies.length, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + decays[i] * 2.0);

      osc.connect(gain);
      // Route Bell directly to Cathedral Reverb
      gain.connect(this.masterGain!);

      osc.start(t);
      osc.stop(t + decays[i] * 2.2);
    });
  }

  public stop() {
    this.stopSequencerOnly();
    this.stopNodesOnly();
  }

  private stopSequencerOnly() {
    if (this.sequencerTimer) {
      clearTimeout(this.sequencerTimer);
      this.sequencerTimer = null;
    }
  }

  private stopNodesOnly() {
    const safeStop = (node: any) => {
      try {
        if (node) {
          node.stop();
          node.disconnect();
        }
      } catch (e) {
        // Already stopped
      }
    };

    safeStop(this.oscRoot1);
    safeStop(this.oscRoot2);
    safeStop(this.oscFifth);
    safeStop(this.oscSub);
    safeStop(this.vocalOsc);
    safeStop(this.isonSource);
    safeStop(this.vibratoLfo);

    this.oscRoot1 = null;
    this.oscRoot2 = null;
    this.oscFifth = null;
    this.oscSub = null;
    this.vocalOsc = null;
    this.isonSource = null;
    this.vibratoLfo = null;
  }
}

// Single active engine reference
export const monolithEngine = new MonolithAudioEngine();
