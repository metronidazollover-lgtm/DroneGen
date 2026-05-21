/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface DroneEngineSettings {
  isPlaying: boolean;
  masterVolume: number; // 0.0 to 1.0
  distortionDrive: number; // 0.0 to 1.0 (controlling the wave shaper)
  subBassFrequency: number; // typically 33.0 (C1) to 55.0 (A1) Hz
  fifthHarmonicVolume: number; // volume of the perfect fifth tone
  vocalVowel: 'U' | 'O' | 'A' | 'AUTO'; // Byzantine vocal formants
  vocalRegister: 'LOW_BARITONE' | 'DEEP_BASS' | 'OCTAVE_SUB'; // voice registers
  vocalSwell: number; // manual drone swell or vocal volume
  byzantineMode: 'PLAGAL_IV' | 'MODE_I' | 'MODE_IV' | 'PHRYGIAN' | 'ENHARMONIC';
  reverbDecay: number; // reverb feedback / decay time in seconds (e.g. 1s to 24s)
  reverbWet: number; // wet dry ratio
  isAutoChanting: boolean; // active automatic note progressions
  chantSpeed: number; // 30 to 50 BPM
  isLowpassTight: boolean; // cabinet filter setting
}

export interface ChantNote {
  name: string;
  frequency: number;
}

export interface ByzantineModeInfo {
  id: string;
  name: string;
  notes: ChantNote[];
  greekName: string;
  description: string;
}
