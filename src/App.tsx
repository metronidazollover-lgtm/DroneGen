/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Pause, 
  Volume2, 
  Music, 
  Bell, 
  Sliders, 
  Layers, 
  VolumeX, 
  Info, 
  Sparkles,
  RefreshCw,
  Activity,
  Maximize2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { DroneEngineSettings, ChantNote, ByzantineModeInfo } from './types';
import { monolithEngine, BYZANTINE_MODES } from './audio/Engine';
import WaveformVisualizer from './components/WaveformVisualizer';

export default function App() {
  // 1. App Audio Engine reactive state
  const [settings, setSettings] = useState<DroneEngineSettings>({
    isPlaying: false,
    masterVolume: 0.72,
    distortionDrive: 0.8,
    subBassFrequency: 41.20, // E1 (deep root note)
    fifthHarmonicVolume: 0.65,
    vocalVowel: 'AUTO',
    vocalRegister: 'DEEP_BASS',
    vocalSwell: 0.75,
    byzantineMode: 'PLAGAL_IV',
    reverbDecay: 0.88, // long infinite-like tail
    reverbWet: 0.7,
    isAutoChanting: true,
    chantSpeed: 36, // 36 BPM - very slow
    isLowpassTight: false // heavy deep cabinet
  });

  // Interactivity helper states
  const [activeNoteText, setActiveNoteText] = useState<string>('Holding Tonic (Ni)');
  const [currentModeName, setCurrentModeName] = useState<string>('Plagal IV Mode (Hypophrygian)');
  const [currentGreekName, setCurrentGreekName] = useState<string>('Ήχος Πλάγιος του Τετάρτου');
  const [activeNoteName, setActiveNoteName] = useState<string>('Ni (E1)');
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [showExplanation, setShowExplanation] = useState<boolean>(false);
  const [flashBell, setFlashBell] = useState<boolean>(false);
  const [userInteracted, setUserInteracted] = useState<boolean>(false);
  
  // Ref to track elapsed time
  const timerRef = useRef<any>(null);

  // Initialize and keep settings synced with Web Audio engine
  useEffect(() => {
    if (settings.isPlaying) {
      monolithEngine.updateControls(settings);
    }
  }, [settings]);

  // Sync elapsed timer
  useEffect(() => {
    if (settings.isPlaying) {
      timerRef.current = setInterval(() => {
        setElapsedSeconds(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
    return () => clearInterval(timerRef.current);
  }, [settings.isPlaying]);

  // Trigger automated or manual note updates to display in the UI
  useEffect(() => {
    if (!settings.isPlaying) return;

    const findActiveNoteName = () => {
      const mode = BYZANTINE_MODES.find(m => m.id === settings.byzantineMode) || BYZANTINE_MODES[0];
      // When auto-chanting is active, get a simulated approximate note or read from the engine
      const baseNote = mode.notes[Math.floor(Math.sin(elapsedSeconds * 0.1) * 3 + 4) % mode.notes.length];
      setActiveNoteName(`${baseNote.name}`);
      setActiveNoteText(`Solemn Monastic Phase`);
    };

    findActiveNoteName();
  }, [elapsedSeconds, settings.byzantineMode, settings.isPlaying]);

  // Handle Playback Toggle
  const handleTogglePlayback = () => {
    setUserInteracted(true);
    
    if (settings.isPlaying) {
      monolithEngine.stop();
      setSettings(prev => ({ ...prev, isPlaying: false }));
    } else {
      // Lazy initialize inside user-triggered event handler
      monolithEngine.initialize();
      monolithEngine.start(settings);
      setSettings(prev => ({ ...prev, isPlaying: true }));
    }
  };

  // Trigger Cathedral Bell with a visual flash action
  const handleTriggerBell = () => {
    setUserInteracted(true);
    monolithEngine.initialize();
    monolithEngine.triggerRitualBell();
    
    // Trigger visual flash
    setFlashBell(true);
    setTimeout(() => setFlashBell(false), 800);
  };

  // Helper to change sliders
  const handleSettingChange = (key: keyof DroneEngineSettings, value: any) => {
    setSettings(prev => {
      const updated = { ...prev, [key]: value };
      
      // If we are actively playing, dynamically update Web Audio parameters on transmission
      if (updated.isPlaying) {
        monolithEngine.updateControls(updated);
        
        // If we toggled auto chanting or speed, restart the sequencer loop
        if (key === 'isAutoChanting' || key === 'byzantineMode' || key === 'vocalRegister' || key === 'chantSpeed') {
          if (updated.isAutoChanting) {
            monolithEngine.startChantSequencer(updated);
          } else {
            monolithEngine.stop();
            monolithEngine.start(updated);
          }
        }
      }
      
      return updated;
    });

    // Update names helper for aesthetic labels
    if (key === 'byzantineMode') {
      const m = BYZANTINE_MODES.find(mode => mode.id === value);
      if (m) {
        setCurrentModeName(m.name);
        setCurrentGreekName(m.greekName);
      }
    }
  };

  // Format Elapsed Time
  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Approximate note calculation helper for Sub Bass frequency
  const getSubNoteName = (freq: number) => {
    if (freq <= 34) return 'C1 (Sub-Bass Root)';
    if (freq <= 38) return 'D1 (Sub-Bass Root)';
    if (freq <= 42) return 'E1 (Sunn O))) Standard)';
    if (freq <= 46) return 'F1 (Heavy Ground)';
    if (freq <= 51) return 'G1 (Dark Power)';
    return 'A1 (Liturgical Tonic)';
  };

  return (
    <div id="monolith-app-wrapper" className="min-h-screen bg-[#050505] text-[#D4D4D4] font-sans flex items-center justify-center p-3 relative overflow-hidden">
      
      {/* Background Radial Glow & Fine SVG Noise Overlay */}
      <div className="absolute inset-0 opacity-20 pointer-events-none z-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,_#1a1a1a_0%,_transparent_75%)]"></div>
        <div className="absolute w-full h-full noise-overlay"></div>
      </div>

      {/* Extreme Low-end rumble visual flash overlay */}
      <div className={`absolute inset-0 bg-white transition-opacity duration-1000 pointer-events-none z-10 ${flashBell ? 'opacity-5' : 'opacity-0'}`} />

      {/* Main Structural Container from the Bold Typography Theme */}
      <div 
        id="brutalist-container"
        className="max-w-[1020px] w-full bg-[#050505] border border-[#161616] flex flex-col relative z-20 shadow-[0_0_80px_rgba(0,0,0,0.95)] rounded-sm overflow-hidden min-h-[740px] md:min-h-[768px]"
      >
        
        {/* Decorative Grid Lines backgrounds */}
        <div className="absolute top-0 bottom-0 left-[25%] border-r border-[#111] pointer-events-none z-0" />
        <div className="absolute top-0 bottom-0 left-[75%] border-r border-[#111] pointer-events-none z-0" />

        {/* TOP PANEL: Micro Labels & Frequencies */}
        <header className="flex justify-between items-start p-6 md:p-8 border-b border-[#111] z-10 relative bg-[#050505]">
          <div className="flex flex-col">
            <span className="text-[9px] tracking-[0.4em] uppercase font-bold text-[#555]">FREQUENCY PROFILE</span>
            <span className="text-xs font-mono text-white mt-1">
              {settings.subBassFrequency.toFixed(1)}Hz — {getSubNoteName(settings.subBassFrequency)}
            </span>
          </div>

          <div className="text-right flex flex-col">
            <span className="text-[9px] tracking-[0.4em] uppercase font-bold text-[#555]">LITURGICAL SCHOLAS</span>
            <span className="text-xs font-mono text-white mt-1">
              Byzantine / {settings.byzantineMode} / {settings.vocalRegister}
            </span>
          </div>
        </header>

        {/* HERO GRAPHIC: Massive Brutalist Wall of Bold Typography */}
        <div className="flex-grow flex flex-col justify-center items-center px-6 md:px-12 py-10 z-10 relative">
          
          {/* Main Title Section */}
          <div className="w-full flex flex-col gap-0 leading-[0.72] select-none text-center">
            
            <h1 className="text-[100px] sm:text-[140px] md:text-[180px] font-black tracking-tighter text-[#eaeaea] flex justify-between uppercase">
              <span>M</span><span>O</span><span>N</span><span>O</span>
            </h1>
            
            <h1 className="text-[100px] sm:text-[140px] md:text-[180px] font-black text-transparent text-stroke-medium tracking-widest uppercase">
              LITHIC
            </h1>

            {/* Sub-text Ribbon with BPM Frame */}
            <div className="flex items-center gap-4 md:gap-8 mt-6">
              <div className="h-[1px] flex-grow bg-[#222]"></div>
              <p className="text-[10px] md:text-xs tracking-[0.3em] font-serif italic text-[#888] uppercase text-nowrap">
                {settings.isPlaying ? `VOCAL RESONANCE IN ${settings.chantSpeed} BPM` : 'RITUAL DRONE & MONASTIC VOID'}
              </p>
              <div className="h-[1px] flex-grow bg-[#222]"></div>
            </div>
          </div>

          {/* QUICK INITIALIZATION OVERLAY FOR PROPER SAFARI/CHROME GESTURE UNBLOCKED AUDIO */}
          {!settings.isPlaying && !userInteracted && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center text-center p-6 z-30"
            >
              <div className="max-w-md p-6 border border-[#222] bg-[#0c0c0c] rounded-md shadow-2xl">
                <Music className="w-12 h-12 text-[#888] mx-auto mb-4 animate-pulse" />
                <h3 className="text-lg font-serif italic text-white mb-2">Initialize Sacred Resonators</h3>
                <p className="text-xs text-[#777] mb-6 leading-relaxed">
                  Experience physical low-frequency soundscapes with distorted power chords inspired by Sunn O))) and deep Orthodox Byzantine monastic chords.
                </p>
                <button
                  id="activate-monolith-btn"
                  onClick={handleTogglePlayback}
                  className="px-6 py-3 bg-white text-black text-xs font-mono font-bold hover:bg-[#ccc] active:scale-95 transition-all tracking-widest block w-full uppercase"
                >
                  IGNITE PHYSICAL CORES
                </button>
              </div>
            </motion.div>
          )}

          {/* DYNAMIC AUDIO MODIFIERS CONTROL DASHBOARD */}
          <div className="grid grid-cols-12 gap-6 w-full mt-10 text-left bg-[#080808]/90 p-4 md:p-6 border border-[#111] rounded-sm">
            
            {/* COLUMN 1: Drone Metal Guitar Stack Distortion */}
            <div className="col-span-12 md:col-span-4 flex flex-col gap-4">
              <div className="flex items-center gap-2 border-b border-[#1a1a1a] pb-2">
                <Sliders className="w-3.5 h-3.5 text-white" />
                <span className="text-[10px] tracking-widest font-mono uppercase text-[#666]">I. DISTORTION STACK</span>
              </div>

              <div>
                <div className="flex justify-between text-[11px] font-mono mb-1">
                  <span>ROOT FREQUENCY</span>
                  <span className="text-white font-bold">{settings.subBassFrequency.toFixed(1)} Hz</span>
                </div>
                <input 
                  type="range"
                  min="32.0"
                  max="55.0"
                  step="0.1"
                  value={settings.subBassFrequency}
                  onChange={(e) => handleSettingChange('subBassFrequency', parseFloat(e.target.value))}
                  className="w-full"
                />
                <span className="text-[9px] text-[#555] font-mono block mt-1">Controls the fundamental physical weight</span>
              </div>

              <div>
                <div className="flex justify-between text-[11px] font-mono mb-1">
                  <span>DISTORTION DRIVE</span>
                  <span className="text-white font-bold">{Math.round(settings.distortionDrive * 100)}%</span>
                </div>
                <input 
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.01"
                  value={settings.distortionDrive}
                  onChange={(e) => handleSettingChange('distortionDrive', parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] font-mono mb-1">
                  <span>PERFECT FIFTH LEVEL</span>
                  <span className="text-white font-bold">{Math.round(settings.fifthHarmonicVolume * 100)}%</span>
                </div>
                <input 
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.05"
                  value={settings.fifthHarmonicVolume}
                  onChange={(e) => handleSettingChange('fifthHarmonicVolume', parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>

              <div className="flex justify-between items-center bg-[#0d0d0d] p-2 border border-[#161616] mt-1">
                <span className="text-[10px] font-mono uppercase text-[#666]">CAB CABINET RESPONSE</span>
                <button
                  onClick={() => handleSettingChange('isLowpassTight', !settings.isLowpassTight)}
                  className={`px-2 py-1 text-[9px] font-mono transition-all ${
                    settings.isLowpassTight ? 'bg-white text-black font-bold' : 'border border-[#222] text-[#888]'
                  }`}
                >
                  {settings.isLowpassTight ? 'TIGHT / VIVID' : 'DEEP / WALL'}
                </button>
              </div>
            </div>

            {/* COLUMN 2: Liturgical Voice & Monastic Byzantine Harmonics */}
            <div className="col-span-12 md:col-span-4 flex flex-col gap-4">
              <div className="flex items-center gap-2 border-b border-[#1a1a1a] pb-2">
                <Activity className="w-3.5 h-3.5 text-white" />
                <span className="text-[10px] tracking-widest font-mono uppercase text-[#666]">II. MONASTIC CHANT</span>
              </div>

              <div>
                <span className="text-[11px] font-mono block mb-1">BYZANTINE ECCLESIASTICAL MODE</span>
                <select 
                  value={settings.byzantineMode} 
                  onChange={(e) => handleSettingChange('byzantineMode', e.target.value)}
                  className="w-full bg-[#111] border border-[#222] p-2 text-xs font-mono text-white outline-none rounded-none focus:border-[#444]"
                >
                  {BYZANTINE_MODES.map((mode) => (
                    <option key={mode.id} value={mode.id}>{mode.name}</option>
                  ))}
                </select>
                <span className="text-[9px] italic text-[#555] block mt-1">{currentGreekName}</span>
              </div>

              <div>
                <div className="flex justify-between text-[11px] font-mono mb-1">
                  <span>VOCAL SWELL (PRESENCE)</span>
                  <span className="text-white font-bold">{Math.round(settings.vocalSwell * 100)}%</span>
                </div>
                <input 
                  type="range"
                  min="0.01"
                  max="1.0"
                  step="0.01"
                  value={settings.vocalSwell}
                  onChange={(e) => handleSettingChange('vocalSwell', parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[10px] font-mono text-[#555] uppercase block mb-1">VOWEL SOUND</span>
                  <div className="flex gap-1">
                    {(['U', 'O', 'A', 'AUTO'] as const).map((vowel) => (
                      <button
                        key={vowel}
                        onClick={() => handleSettingChange('vocalVowel', vowel)}
                        className={`flex-1 py-1 text-[9px] font-mono border ${
                          settings.vocalVowel === vowel 
                            ? 'bg-white text-black font-bold border-white' 
                            : 'bg-transparent text-[#777] border-[#222] hover:text-[#aaa]'
                        }`}
                      >
                        {vowel}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-mono text-[#555] uppercase block mb-1">CHORUS REGISTER</span>
                  <select 
                    value={settings.vocalRegister} 
                    onChange={(e) => handleSettingChange('vocalRegister', e.target.value)}
                    className="w-full bg-[#111] border border-[#222] py-1 px-2 text-[9px] font-mono text-white outline-none rounded-none"
                  >
                    <option value="LOW_BARITONE">BARITONE</option>
                    <option value="DEEP_BASS">DEEP BASS</option>
                    <option value="OCTAVE_SUB">THROAT OKTAVIST</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#161616] pt-2">
                <span className="text-[10px] font-mono text-[#666] uppercase">AUTO-CANTICLE RUNNER</span>
                <button
                  onClick={() => handleSettingChange('isAutoChanting', !settings.isAutoChanting)}
                  className={`px-3 py-1 text-[9px] font-mono transition-all uppercase ${
                    settings.isAutoChanting ? 'bg-white text-black font-bold' : 'border border-[#222] text-[#888]'
                  }`}
                >
                  {settings.isAutoChanting ? 'ACTIVE MELODY' : 'HELD TONIC (ISON)'}
                </button>
              </div>
            </div>

            {/* COLUMN 3: Cathedral Reverberation & Sacred Bells */}
            <div className="col-span-12 md:col-span-4 flex flex-col gap-4">
              <div className="flex items-center gap-2 border-b border-[#1a1a1a] pb-2">
                <Layers className="w-3.5 h-3.5 text-white" />
                <span className="text-[10px] tracking-widest font-mono uppercase text-[#666]">III. ACOUSTICS</span>
              </div>

              <div>
                <div className="flex justify-between text-[11px] font-mono mb-1">
                  <span>CATHEDRAL SPACE WET</span>
                  <span className="text-white font-bold">{Math.round(settings.reverbWet * 100)}%</span>
                </div>
                <input 
                  type="range"
                  min="0.05"
                  max="1.0"
                  step="0.05"
                  value={settings.reverbWet}
                  onChange={(e) => handleSettingChange('reverbWet', parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] font-mono mb-1">
                  <span>DECAY CONSTANT</span>
                  <span className="text-white font-bold">{(0.5 + settings.reverbDecay * 23.5).toFixed(1)}s</span>
                </div>
                <input 
                  type="range"
                  min="0.1"
                  max="1.0"
                  step="0.02"
                  value={settings.reverbDecay}
                  onChange={(e) => handleSettingChange('reverbDecay', parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>

              {/* RITUAL ACTIONS */}
              <div className="flex flex-col gap-2 mt-auto">
                <span className="text-[9px] font-mono text-[#555] uppercase tracking-wider block">SACRED RITUALS</span>
                
                <button
                  onClick={handleTriggerBell}
                  className="flex items-center justify-center gap-2 py-2 border border-[#333] hover:border-[#aaa] active:bg-[#111] transition-all text-xs font-mono uppercase text-white font-bold"
                >
                  <Bell className="w-3.5 h-3.5" />
                  STRIKE RITUAL BELL
                </button>

                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setShowExplanation(!showExplanation);
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 py-1.5 border border-[#222] hover:border-[#555] text-[9px] font-mono text-gray-400 capitalize"
                  >
                    <Info className="w-3 h-3" />
                    Acoustic Details
                  </button>

                  <button
                    onClick={() => {
                      // Trigger direct randomized sound scape transposition
                      const randomBass = 32.7 + Math.random() * 20; // range C1 to G1
                      handleSettingChange('subBassFrequency', randomBass);
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 py-1.5 border border-[#222] hover:border-[#555] text-[9px] font-mono text-gray-400 capitalize"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Transpose Core
                  </button>
                </div>
              </div>
            </div>

          </div>

          {/* REAL TIME CONSOLE DETAILS EXPLANATION */}
          <AnimatePresence>
            {showExplanation && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="w-full bg-[#0a0a0a] border border-[#222] p-4 text-xs font-mono text-[#aaa] mt-4 leading-relaxed overflow-hidden block text-left"
              >
                <div className="flex items-center gap-2 font-bold text-white mb-2 uppercase tracking-widest text-[9px]">
                  <Sparkles className="w-3.5 h-3.5" />
                  Synthesis Pipeline Mechanics
                </div>
                <p className="mb-2">
                  <strong className="text-[#888]">1. Power Chords:</strong> Detuned sawtooth and square oscillators tuned to subsonic registers are processed through a custom non-linear S-curve wave shaper. That shaper saturates the harmonics, mimicking feedback loops & tube grids at oversized speaker cabinets stack volumes.
                </p>
                <p className="mb-2">
                  <strong className="text-[#888]">2. Byzantine Canticle:</strong> Formant peaks are simulated with standard low-latency parallel Biquad bandpass filter coefficients (representing the F1, F2 & F3 oral cavity regions of real male chanters). The ancient medieval portamento translates note frequencies using deep, solemn pitch glides.
                </p>
                <p>
                  <strong className="text-[#888]">3. Cavernous Acoustics:</strong> Parallel Comb-Delay lines tuned to microtonal prime metrics act as feedback layers. This mimics the chaotic soundwave scattering found in major limestone cathedral arches, maintaining infinite-decay (24s+) echoes.
                </p>
              </motion.div>
            )}
          </AnimatePresence>

        </div>

        {/* FOOTER SECTION: Playback Core & Real-time Acoustics Data */}
        <footer className="p-8 md:p-12 border-t border-[#111] z-10 grid grid-cols-12 gap-8 items-end relative bg-[#050505]">
          
          {/* Active status panel */}
          <div className="col-span-12 md:col-span-4 flex flex-col justify-end text-left">
            <div className="mb-4">
              <h2 className="text-[9px] tracking-[0.4em] uppercase text-[#555] mb-2 font-black">CURRENTLY RESONATING</h2>
              <p className="text-xl md:text-2xl font-serif italic text-white line-clamp-1">
                {settings.isPlaying ? currentModeName : 'Vocal Void: Absolute Silence'}
              </p>
              <div className="flex items-center gap-2 mt-1">
                <span className="w-1.5 h-1.5 rounded-full bg-gold animate-ping inline-block" />
                <span className="text-[10px] font-mono text-[#666] uppercase">
                  {settings.isPlaying ? `ACTIVE / NOTE: ${activeNoteName}` : 'STANDBY / SELECT START'}
                </span>
              </div>
            </div>

            {/* Play/Pause controls with Elapsed Seconds Ticker */}
            <div className="flex items-center gap-4">
              <button
                id="toggle-playback-btn"
                onClick={handleTogglePlayback}
                aria-label={settings.isPlaying ? 'Pause liturgical resonators' : 'Start liturgical resonators'}
                className="w-14 h-14 border border-[#333] hover:border-[#888] active:scale-95 transition-all rounded-full flex items-center justify-center bg-transparent group cursor-pointer"
              >
                {settings.isPlaying ? (
                  <Pause className="w-5 h-5 text-white fill-white group-hover:scale-105 transition-transform" />
                ) : (
                  <Play className="w-5 h-5 text-white fill-white ml-1 group-hover:scale-105 transition-transform" />
                )}
              </button>

              <div className="flex flex-col">
                <span className="text-[8px] font-mono text-[#444] tracking-widest uppercase">ELAPSED RESONANCE</span>
                <span className="text-xl font-mono text-white">
                  {formatTime(elapsedSeconds)} <span className="text-[#222]">/ INF:00</span>
                </span>
              </div>
            </div>
          </div>

          {/* DYNAMIC LOW FREQUENCY SPECTRAL WAVEFORM (Connected to live audio engine) */}
          <WaveformVisualizer 
            isPlaying={settings.isPlaying} 
            intensity={settings.distortionDrive} 
          />

          {/* ACOUSTIC STATS BOX */}
          <div className="col-span-12 md:col-span-2 text-right flex justify-end md:block">
            <div className="inline-block border border-[#161616] p-4 text-left w-full max-w-[160px] bg-[#090909]">
              <span className="block text-[8px] uppercase tracking-wider text-[#555] mb-1 font-mono">ACOUSTIC CONST</span>
              <span className="block text-[11px] font-mono font-bold text-white">
                REVERB: {settings.isPlaying ? `${Math.round(settings.reverbWet * 100)}% WET` : '0% DRY'}
              </span>
              <span className="block text-[11px] font-mono font-semibold text-[#888]">
                DECAY: {(0.5 + settings.reverbDecay * 23.5).toFixed(1)}S
              </span>
              <span className="block text-[9px] font-mono text-[#444] mt-1 uppercase border-t border-[#1a1a1a] pt-1">
                ENV: CATEDRAL
              </span>
            </div>
          </div>

        </footer>

        {/* DECORATIVE LITURGICAL LATIN ACCENTS ON SIDES */}
        <div className="hidden lg:block absolute top-1/2 left-4 -translate-y-1/2 vertical-rl text-[9px] tracking-[1.1em] uppercase text-[#1c1c1c] rotate-180 select-none z-0">
          Kyrie Eleison • Monophonia • Tenebrae • Kyrie Eleison
        </div>
        
        <div className="hidden lg:block absolute top-1/2 right-4 -translate-y-1/2 vertical-rl text-[9px] tracking-[1.1em] uppercase text-[#1c1c1c] select-none z-0">
          Sub-Harmonic • Drone • Distortion • Cathedral Reverb
        </div>

      </div>

    </div>
  );
}
