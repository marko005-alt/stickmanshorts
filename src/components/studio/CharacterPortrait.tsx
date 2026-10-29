import { useEffect, useRef } from "react";

import { drawCharacter } from "@/lib/shorts/draw-character";
import type { Character } from "@/lib/shorts/types";

/** Small animated card portrait of a generated character. */
export function CharacterPortrait({ character }: { character: Character }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawCharacter(ctx, character, {
        x: canvas.width / 2,
        y: canvas.height - 26 + Math.sin(t * 2) * 2,
        scale: 0.48,
        facing: 1,
        emotion: "happy",
        pose: Math.floor(t / 2.4) % 2 ? "idle" : "cheer",
        mouthOpen: false,
        speaking: false,
        t,
        seed: character.id.length,
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [character]);

  return <canvas ref={ref} width={240} height={300} className="h-full w-full" aria-hidden />;
}
