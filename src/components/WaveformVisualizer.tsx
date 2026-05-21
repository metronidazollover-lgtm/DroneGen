/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { monolithEngine } from '../audio/Engine';

interface WaveformVisualizerProps {
  isPlaying: boolean;
  intensity: number; // additional scalar
}

export default function WaveformVisualizer({ isPlaying, intensity }: WaveformVisualizerProps) {
  const [depthValues, setDepthValues] = useState<number[]>([100, 95, 80, 98, 90, 85, 92, 100, 70, 85, 95, 88]);
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    let lastTime = 0;
    const dataArray = new Uint8Array(32);

    const updateVisualizer = (timestamp: number) => {
      // Throttle for smoother visual transitions on heavy drone rhythms
      if (isPlaying && monolithEngine.analyser) {
        monolithEngine.analyser.getByteFrequencyData(dataArray);

        // Map sub-bass bins (lowest frequencies in indices 1 to 12) to the 12 bar heights
        const newHeights = Array.from({ length: 12 }, (_, i) => {
          // Sub bass harmonics are concentrated in the first few bins of a 256-size FFT
          const binValue = dataArray[i + 1] || 0;
          
          // Map 0-255 to percentage height (between 10% and 100%)
          const heightPercent = 10 + (binValue / 255) * 90;
          return heightPercent;
        });

        setDepthValues(newHeights);
      } else {
        // Atmospheric slow breathing motion if music is stopped
        const breathingTime = timestamp / 1400;
        const breathingHeights = [
          95 + Math.sin(breathingTime) * 5,
          90 + Math.sin(breathingTime + 0.5) * 5,
          78 + Math.sin(breathingTime + 1.0) * 8,
          94 + Math.sin(breathingTime + 1.5) * 4,
          86 + Math.sin(breathingTime + 2.0) * 5,
          82 + Math.sin(breathingTime + 2.5) * 6,
          88 + Math.sin(breathingTime + 3.0) * 4,
          96 + Math.sin(breathingTime + 3.5) * 4,
          68 + Math.sin(breathingTime + 4.0) * 8,
          82 + Math.sin(breathingTime + 4.5) * 6,
          93 + Math.sin(breathingTime + 5.0) * 5,
          85 + Math.sin(breathingTime + 5.5) * 7,
        ];
        setDepthValues(breathingHeights);
      }

      animationRef.current = requestAnimationFrame(updateVisualizer);
    };

    animationRef.current = requestAnimationFrame(updateVisualizer);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isPlaying]);

  // Color classes map for brutalist visual depth
  const colorMap = [
    'bg-[#111111]',
    'bg-[#222222]',
    'bg-[#111111]',
    'bg-[#0c0c0c]',
    'bg-[#333333]',
    'bg-[#111111]',
    'bg-[#222222]',
    'bg-[#1a1a1a]',
    'bg-[#080808]',
    'bg-[#111111]',
    'bg-[#222222]',
    'bg-[#444444]'
  ];

  return (
    <div className="col-span-12 md:col-span-6 flex items-end justify-between h-24 pb-2 px-1 relative max-w-lg mx-auto w-full group">
      {/* Small floating audio analysis label */}
      <div className="absolute top-0 left-0 right-0 flex justify-between select-none">
        <span className="text-[8px] font-mono uppercase text-[#444] tracking-widest group-hover:text-[#666] transition-colors duration-500">
          {isPlaying ? 'LIVE FFT ANALYSIS' : 'ATMOSPHERIC HOVER'}
        </span>
        <span className="text-[8px] font-mono text-[#444] group-hover:text-[#666] tracking-tight">
          S-BINS [1..12]
        </span>
      </div>

      {depthValues.map((heightValue, index) => {
        // Multiply by intensity if actively playing to visually emphasize drive/low sub-gain shifts
        const scaledHeight = isPlaying ? Math.min(100, heightValue * (0.8 + intensity * 0.4)) : heightValue;
        
        return (
          <div
            key={index}
            className={`w-3 sm:w-4 ${colorMap[index % colorMap.length]} rounded-sm transition-all duration-75`}
            style={{
              height: `${scaledHeight}%`,
              boxShadow: isPlaying && scaledHeight > 80 ? '0 0 12px rgba(100, 100, 100, 0.15)' : 'none',
              filter: isPlaying && scaledHeight > 85 ? 'brightness(1.2)' : 'brightness(1.0)',
            }}
          />
        );
      })}
    </div>
  );
}
