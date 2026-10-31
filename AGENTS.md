<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture rules

- Shorts generator logic lives in `src/lib/shorts/`; UI in `src/components/studio/`. Why: keeps the canvas engine framework-free and testable.
- Every video frame is drawn by the pure `renderFrame(ctx, story, timeline, t, style)`; live preview and MP4 export both call it. Why: what you preview is exactly what you download.
- Characters are drawn procedurally on canvas (no image assets); costumes come from AI picks plus keyword rules in `characters.ts`. Why: any topic gets matching characters for free.
- Scene dressing (setting, time of day, weather, up to 3 scene props, one focus icon) is picked per beat by the AI and backfilled by keyword rules in `props.ts`; props and icons are drawn procedurally in `scene-props.ts`. Why: every frame shows the story even when the AI leaves gaps.
- Narration uses in-browser Piper voices (`@diffusionstudio/vits-web`, loaded via dynamic import only in the browser); character lines are pitch-shifted copies of the narrator voice. Why: zero paid TTS and audio we can encode into the file.
- Mouth sync is driven by the loudness envelope of the mixed audio; word timings are estimated per line by word length. Why: Piper gives no word timestamps.
- MP4 export runs offline through WebCodecs (`mediabunny`), preferring H.264/AAC. Why: faster than real-time and no server rendering.
- Only the script call runs on the server (`script.functions.ts`, AI Gateway with a strict JSON schema); AI output is always passed through `normalizeStory`. Why: the renderer can trust the shape.
