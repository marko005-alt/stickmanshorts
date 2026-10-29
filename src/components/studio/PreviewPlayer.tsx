import { Pause, Play, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { FRAME_H, FRAME_W, renderFrame } from "@/lib/shorts/render";
import type { CaptionStyle, Story, Timeline } from "@/lib/shorts/types";

type Props = {
  story: Story | null;
  timeline: Timeline | null;
  captionStyle: CaptionStyle;
  overlay?: React.ReactNode;
};

const fmt = (s: number) => `0:${Math.floor(s).toString().padStart(2, "0")}`;

export function PreviewPlayer({ story, timeline, captionStyle, overlay }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const clockRef = useRef({ playing: false, at: 0, offset: 0 });
  const propsRef = useRef({ story, timeline, captionStyle });
  propsRef.current = { story, timeline, captionStyle };

  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);

  const currentTime = useCallback(() => {
    const c = clockRef.current;
    const ac = audioCtxRef.current;
    if (c.playing && ac) return c.offset + (ac.currentTime - c.at);
    return c.offset;
  }, []);

  const stopSource = () => {
    const src = sourceRef.current;
    if (src) {
      src.onended = null;
      try {
        src.stop();
      } catch {
        /* already stopped */
      }
      src.disconnect();
    }
    sourceRef.current = null;
  };

  const pause = useCallback(() => {
    const t = currentTime();
    stopSource();
    clockRef.current = { playing: false, at: 0, offset: t };
    setPlaying(false);
  }, [currentTime]);

  const playFrom = useCallback(async (offset: number) => {
    const tl = propsRef.current.timeline;
    if (!tl?.audio) return;
    const ac = (audioCtxRef.current ??= new AudioContext());
    await ac.resume();
    stopSource();
    const src = ac.createBufferSource();
    src.buffer = tl.audio;
    src.connect(ac.destination);
    const start = offset >= tl.duration - 0.05 ? 0 : offset;
    src.start(0, start);
    src.onended = () => {
      if (sourceRef.current === src) {
        clockRef.current = { playing: false, at: 0, offset: 0 };
        sourceRef.current = null;
        setPlaying(false);
      }
    };
    sourceRef.current = src;
    clockRef.current = { playing: true, at: ac.currentTime, offset: start };
    setPlaying(true);
  }, []);

  // reset when a new timeline arrives
  useEffect(() => {
    stopSource();
    clockRef.current = { playing: false, at: 0, offset: 0 };
    setPlaying(false);
    setTime(0);
  }, [timeline]);

  // render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let raf = 0;
    let lastUi = 0;
    const started = performance.now();
    const loop = (now: number) => {
      const { story: s, timeline: tl, captionStyle: cs } = propsRef.current;
      const hasTl = !!tl && tl.beats.length > 0;
      const t = hasTl ? Math.min(currentTime(), tl.duration) : (now - started) / 1000;
      renderFrame(ctx, s, hasTl ? tl : null, t, cs);
      if (hasTl && now - lastUi > 100) {
        lastUi = now;
        setTime(t);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [currentTime]);

  useEffect(
    () => () => {
      stopSource();
      void audioCtxRef.current?.close();
    },
    [],
  );

  const duration = timeline?.duration ?? 0;
  const ready = !!timeline?.audio;

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="relative w-full max-w-[400px] overflow-hidden rounded-[1.75rem] border-[3px] border-ink bg-ink shadow-glow">
        <canvas
          ref={canvasRef}
          width={FRAME_W}
          height={FRAME_H}
          className="block aspect-[9/16] w-full"
          aria-label="Video preview"
        />
        {overlay}
        {ready && !playing && !overlay && (
          <button
            type="button"
            onClick={() => playFrom(clockRef.current.offset)}
            className="absolute inset-0 flex items-center justify-center bg-ink/20 transition-colors hover:bg-ink/30"
            aria-label="Play preview"
          >
            <span className="flex size-20 items-center justify-center rounded-full border-2 border-ink bg-primary text-primary-foreground shadow-hard-lg">
              <Play className="size-9 translate-x-0.5 fill-current" />
            </span>
          </button>
        )}
      </div>

      <div className="flex w-full max-w-[400px] items-center gap-3">
        <button
          type="button"
          disabled={!ready}
          onClick={() => (playing ? pause() : playFrom(clockRef.current.offset))}
          className="flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-primary text-primary-foreground shadow-hard transition-all active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-40"
          aria-label={playing ? "Pause" : "Play"}
        >
          {playing ? <Pause className="size-4 fill-current" /> : <Play className="size-4 translate-x-px fill-current" />}
        </button>
        <input
          type="range"
          min={0}
          max={duration || 1}
          step={0.01}
          value={time}
          disabled={!ready}
          onChange={(e) => {
            const v = Number(e.target.value);
            setTime(v);
            if (clockRef.current.playing) void playFrom(v);
            else clockRef.current.offset = v;
          }}
          className="h-2 flex-1 cursor-pointer accent-primary disabled:opacity-40"
          aria-label="Seek"
        />
        <span className="w-20 shrink-0 text-right font-mono text-xs text-muted-foreground tabular-nums">
          {fmt(time)} / {fmt(duration)}
        </span>
        <button
          type="button"
          disabled={!ready}
          onClick={() => (clockRef.current.playing ? playFrom(0) : ((clockRef.current.offset = 0), setTime(0)))}
          className="text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
          aria-label="Restart"
        >
          <RotateCcw className="size-4" />
        </button>
      </div>
    </div>
  );
}
