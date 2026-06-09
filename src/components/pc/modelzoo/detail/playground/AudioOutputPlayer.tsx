'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Loader2, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { downloadUrlAsFile } from '@/utils/batchDownload';
import { showErrorToast, showSuccessToast } from '@/utils/toast';

const BAR_COUNT = 96;
const SEGMENT_HEIGHT = 4;
const SEGMENT_GAP = 2;
const BAR_WIDTH = 4;
const BAR_GAP = 3;

const BASE_WAVE = Array.from({ length: BAR_COUNT }, (_, idx) => {
  const low = Math.sin(idx * 0.41) * 0.5 + 0.5;
  const high = Math.sin(idx * 1.37 + 0.7) * 0.5 + 0.5;
  return 0.18 + low * 0.34 + high * 0.28 + (idx % 13 === 0 ? 0.18 : 0);
});

function formatAudioTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fill();
    return;
  }
  ctx.fillRect(x, y, width, height);
}

interface AudioOutputPlayerProps {
  url: string;
  index: number;
}

export default function AudioOutputPlayer({ url, index }: AudioOutputPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const frequencyDataRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const currentTimeRef = useRef(0);
  const durationRef = useRef(0);
  const playingRef = useRef(false);
  const fallbackPhaseRef = useRef(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);

  const progress = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  const drawWaveform = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const width = Math.max(1, Math.floor(rect.width * dpr));
    const height = Math.max(1, Math.floor(rect.height * dpr));

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.scale(dpr, dpr);

    const cssWidth = rect.width;
    const cssHeight = rect.height;
    const centerY = cssHeight / 2;
    const totalWaveWidth = BAR_COUNT * BAR_WIDTH + (BAR_COUNT - 1) * BAR_GAP;
    const startX = (cssWidth - totalWaveWidth) / 2;
    const maxSegments = Math.max(
      5,
      Math.floor((cssHeight * 0.42) / (SEGMENT_HEIGHT + SEGMENT_GAP))
    );
    const analyser = analyserRef.current;
    const data = frequencyDataRef.current;
    let hasAnalyzerSignal = false;

    if (playingRef.current && analyser && data) {
      analyser.getByteFrequencyData(data);
      let total = 0;
      for (let i = 0; i < data.length; i += 1) {
        total += data[i];
      }
      hasAnalyzerSignal = total / data.length > 1.5;
    }

    if (playingRef.current) {
      fallbackPhaseRef.current += 0.055;
    }

    for (let idx = 0; idx < BAR_COUNT; idx += 1) {
      let amplitude = BASE_WAVE[idx];

      if (hasAnalyzerSignal && data) {
        const bucketStart = Math.floor((idx / BAR_COUNT) * data.length * 0.72);
        const bucketEnd = Math.max(
          bucketStart + 1,
          Math.floor(((idx + 1) / BAR_COUNT) * data.length * 0.72)
        );
        let bucketTotal = 0;
        for (let i = bucketStart; i < bucketEnd; i += 1) {
          bucketTotal += data[i] ?? 0;
        }
        const bucketAvg = bucketTotal / (bucketEnd - bucketStart);
        amplitude = Math.max(0.1, Math.min(1, Math.pow(bucketAvg / 255, 0.72)));
      } else if (playingRef.current) {
        const pulse = Math.sin(fallbackPhaseRef.current + idx * 0.28) * 0.5 + 0.5;
        amplitude = Math.min(1, BASE_WAVE[idx] * (0.72 + pulse * 0.56));
      }

      const x = startX + idx * (BAR_WIDTH + BAR_GAP);
      const topSegments = Math.max(1, Math.round(amplitude * maxSegments));
      const bottomSegments = Math.max(
        1,
        Math.round((amplitude * 0.86 + BASE_WAVE[idx] * 0.18) * maxSegments)
      );
      const isPassed =
        durationRef.current > 0 &&
        idx / Math.max(1, BAR_COUNT - 1) <= currentTimeRef.current / durationRef.current;

      for (let seg = 0; seg < topSegments; seg += 1) {
        const hotness = seg / Math.max(1, topSegments - 1);
        ctx.fillStyle = isPassed
          ? `rgba(${126 + hotness * 106}, ${86 - hotness * 38}, ${246 - hotness * 78}, 0.95)`
          : 'rgba(100, 116, 139, 0.36)';
        roundedRect(
          ctx,
          x,
          centerY - (seg + 1) * (SEGMENT_HEIGHT + SEGMENT_GAP),
          BAR_WIDTH,
          SEGMENT_HEIGHT,
          1.5
        );
      }

      for (let seg = 0; seg < bottomSegments; seg += 1) {
        ctx.fillStyle = isPassed ? 'rgba(139, 92, 246, 0.78)' : 'rgba(71, 85, 105, 0.32)';
        roundedRect(
          ctx,
          x,
          centerY + SEGMENT_GAP + seg * (SEGMENT_HEIGHT + SEGMENT_GAP),
          BAR_WIDTH,
          SEGMENT_HEIGHT,
          1.5
        );
      }
    }

    ctx.restore();
  }, []);

  const startDrawLoop = useCallback(() => {
    if (animationFrameRef.current !== null) return;
    const tick = () => {
      drawWaveform();
      animationFrameRef.current = window.requestAnimationFrame(tick);
    };
    tick();
  }, [drawWaveform]);

  const stopDrawLoop = useCallback(() => {
    if (animationFrameRef.current !== null) {
      window.cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    drawWaveform();
  }, [drawWaveform]);

  const ensureAudioGraph = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || sourceRef.current) return;

    try {
      const AudioContextCtor =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextCtor) return;
      const audioContext = new AudioContextCtor();
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.76;

      const source = audioContext.createMediaElementSource(audio);
      source.connect(analyser);
      analyser.connect(audioContext.destination);

      audioContextRef.current = audioContext;
      analyserRef.current = analyser;
      sourceRef.current = source;
      frequencyDataRef.current = new Uint8Array(analyser.frequencyBinCount);
      await audioContext.resume();
    } catch (err) {
      console.warn('Audio analyser unavailable, fallback waveform will be used.', err);
    }
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const syncTime = () => {
      const nextCurrentTime = audio.currentTime || 0;
      const nextDuration = Number.isFinite(audio.duration) ? audio.duration : 0;
      currentTimeRef.current = nextCurrentTime;
      durationRef.current = nextDuration;
      setCurrentTime(nextCurrentTime);
      setDuration(nextDuration);
      drawWaveform();
    };

    const handlePlay = () => {
      playingRef.current = true;
      setIsPlaying(true);
      startDrawLoop();
    };

    const handlePause = () => {
      playingRef.current = false;
      setIsPlaying(false);
      stopDrawLoop();
    };

    const handleEnded = () => {
      audio.currentTime = 0;
      currentTimeRef.current = 0;
      playingRef.current = false;
      setCurrentTime(0);
      setIsPlaying(false);
      stopDrawLoop();
    };

    audio.addEventListener('loadedmetadata', syncTime);
    audio.addEventListener('durationchange', syncTime);
    audio.addEventListener('timeupdate', syncTime);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);

    drawWaveform();

    return () => {
      audio.removeEventListener('loadedmetadata', syncTime);
      audio.removeEventListener('durationchange', syncTime);
      audio.removeEventListener('timeupdate', syncTime);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [drawWaveform, startDrawLoop, stopDrawLoop, url]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(() => drawWaveform());
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [drawWaveform]);

  // url 变更时重置 AudioGraph，避免 sourceRef 指向旧的 MediaElementAudioSourceNode
  useEffect(() => {
    sourceRef.current = null;
    analyserRef.current = null;
    frequencyDataRef.current = null;
    audioContextRef.current?.close().catch(() => undefined);
    audioContextRef.current = null;

    return () => {
      if (animationFrameRef.current !== null) {
        window.cancelAnimationFrame(animationFrameRef.current);
      }
      audioContextRef.current?.close().catch(() => undefined);
      sourceRef.current = null;
      analyserRef.current = null;
      frequencyDataRef.current = null;
      audioContextRef.current = null;
    };
  }, [url]);

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      await ensureAudioGraph();
      try {
        await audioContextRef.current?.resume();
        await audio.play();
      } catch {
        showErrorToast('音频播放失败，请重试');
      }
      return;
    }

    audio.pause();
  }, [ensureAudioGraph]);

  const handleSeek = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const audio = audioRef.current;
      if (!audio || !Number.isFinite(audio.duration)) return;
      const nextTime = (Number(e.target.value) / 100) * audio.duration;
      audio.currentTime = nextTime;
      currentTimeRef.current = nextTime;
      setCurrentTime(nextTime);
      drawWaveform();
    },
    [drawWaveform]
  );

  const toggleMute = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = !audio.muted;
    setIsMuted(audio.muted);
  }, []);

  const handleDownload = useCallback(async () => {
    if (isDownloading || !url) return;
    setIsDownloading(true);
    const cleanUrl = url.split('?')[0];
    const ext = cleanUrl.split('.').pop() || 'mp3';
    try {
      await downloadUrlAsFile(url, `output_${index + 1}.${ext}`);
      showSuccessToast('下载成功');
    } catch {
      showErrorToast('下载失败，请重试');
    } finally {
      setIsDownloading(false);
    }
  }, [url, index, isDownloading]);

  return (
    <div
      data-ignore-gallery-swipe
      className="relative flex min-h-full w-full flex-col items-center justify-center rounded-[8px] border border-slate-800 bg-[radial-gradient(circle_at_50%_12%,rgba(110,41,246,0.18),transparent_34%),linear-gradient(180deg,rgba(15,23,42,0.92),rgba(2,6,23,0.98))] px-[28px] pb-[24px] pt-[34px]"
      onPointerDown={e => e.stopPropagation()}
    >
      <div className="pointer-events-none absolute inset-x-[12%] top-[22px] h-px bg-gradient-to-r from-transparent via-cyan-300/30 to-transparent" />

      <div className="flex min-h-[360px] w-full flex-1 items-center justify-center pb-[104px]">
        <canvas
          ref={canvasRef}
          className="h-[min(250px,55vh)] w-full max-w-[560px]"
          aria-label="音频波形图"
          role="img"
        />
      </div>

      <div className="sticky bottom-[28px] z-20 mt-[-88px] flex h-[64px] w-full max-w-[520px] items-center gap-[16px] rounded-full border border-slate-700/80 bg-slate-900/90 px-[22px] text-slate-100 shadow-[0_18px_60px_rgba(0,0,0,0.32)] backdrop-blur">
        <button
          type="button"
          onClick={togglePlay}
          className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-950 transition hover:bg-white"
          aria-label={isPlaying ? '暂停音频' : '播放音频'}
        >
          {isPlaying ? (
            <Pause className="h-[17px] w-[17px]" fill="currentColor" />
          ) : (
            <Play className="ml-[2px] h-[18px] w-[18px]" fill="currentColor" />
          )}
        </button>

        <span className="min-w-[78px] shrink-0 text-[14px] font-medium leading-none text-slate-200 tabular-nums">
          {formatAudioTime(currentTime)} / {formatAudioTime(duration)}
        </span>

        <input
          type="range"
          min="0"
          max="100"
          step="0.1"
          value={progress}
          onChange={handleSeek}
          aria-label="音频播放进度"
          className="audio-progress h-[18px] min-w-0 flex-1 cursor-pointer appearance-none bg-transparent"
          style={
            {
              '--audio-progress': `${progress}%`,
            } as React.CSSProperties
          }
        />

        <button
          type="button"
          onClick={toggleMute}
          className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-full text-slate-200 transition hover:bg-slate-800 hover:text-white"
          aria-label={isMuted ? '取消静音' : '静音'}
        >
          {isMuted ? (
            <VolumeX className="h-[19px] w-[19px]" />
          ) : (
            <Volume2 className="h-[19px] w-[19px]" />
          )}
        </button>

        <button
          type="button"
          onClick={handleDownload}
          disabled={isDownloading}
          className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-full text-slate-200 transition hover:bg-slate-800 hover:text-white disabled:opacity-40"
          aria-label="下载音频"
        >
          {isDownloading ? (
            <Loader2 className="h-[18px] w-[18px] animate-spin" />
          ) : (
            <Download className="h-[18px] w-[18px]" />
          )}
        </button>
      </div>

      <audio
        ref={audioRef}
        src={url}
        crossOrigin="anonymous"
        preload="metadata"
        className="hidden"
      />

      <style jsx>{`
        .audio-progress::-webkit-slider-runnable-track {
          height: 5px;
          border-radius: 999px;
          background: linear-gradient(
            to right,
            #8b5cf6 0%,
            #ec4899 var(--audio-progress),
            rgba(71, 85, 105, 0.95) var(--audio-progress),
            rgba(71, 85, 105, 0.95) 100%
          );
        }

        .audio-progress::-webkit-slider-thumb {
          width: 13px;
          height: 13px;
          margin-top: -4px;
          appearance: none;
          border: 2px solid #f8fafc;
          border-radius: 999px;
          background: #ec4899;
          box-shadow: 0 0 18px rgba(236, 72, 153, 0.6);
        }

        .audio-progress::-moz-range-track {
          height: 5px;
          border-radius: 999px;
          background: rgba(71, 85, 105, 0.95);
        }

        .audio-progress::-moz-range-progress {
          height: 5px;
          border-radius: 999px;
          background: #ec4899;
        }

        .audio-progress::-moz-range-thumb {
          width: 13px;
          height: 13px;
          border: 2px solid #f8fafc;
          border-radius: 999px;
          background: #ec4899;
        }
      `}</style>
    </div>
  );
}
