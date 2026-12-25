"use client";

import React, { useEffect, useRef } from "react";

export function WaveformVisualizer({
  analyser,
  isRecording,
}: {
  analyser: AnalyserNode | null;
  isRecording: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const barCount = 36;

    const drawIdle = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const barWidth = (canvas.width - (barCount - 1) * 4) / barCount;
      for (let i = 0; i < barCount; i++) {
        const x = i * (barWidth + 4);
        const h = 6;
        const y = (canvas.height - h) / 2;
        ctx.fillStyle = "#CBD5E1";
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, h, 3);
        ctx.fill();
      }
    };

    if (!isRecording || !analyser) {
      drawIdle();
      return;
    }

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const renderFrame = () => {
      analyser.getByteFrequencyData(dataArray);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const barWidth = (canvas.width - (barCount - 1) * 4) / barCount;
      const step = Math.max(1, Math.floor(bufferLength / barCount));

      for (let i = 0; i < barCount; i++) {
        const value = dataArray[i * step] ?? 0;
        const normalized = Math.max(0.1, value / 255);
        const barHeight = Math.max(8, normalized * (canvas.height - 8));
        const x = i * (barWidth + 4);
        const y = (canvas.height - barHeight) / 2;

        const gradient = ctx.createLinearGradient(0, y, 0, y + barHeight);
        gradient.addColorStop(0, "#4338CA");
        gradient.addColorStop(0.5, "#7C3AED");
        gradient.addColorStop(1, "#06B6D4");

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 4);
        ctx.fill();
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    renderFrame();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [analyser, isRecording]);

  return (
    <div className="w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50/90 px-4 py-3">
      <canvas
        ref={canvasRef}
        width={640}
        height={72}
        className="h-[72px] w-full"
        aria-label={isRecording ? "Live microphone audio waveform" : "Idle audio waveform"}
      />
    </div>
  );
}
