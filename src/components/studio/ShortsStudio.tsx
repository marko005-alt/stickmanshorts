import { useServerFn } from "@tanstack/react-start";
import { Dices, Download, Loader2, Mic, RefreshCw, Sparkles, Wand2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { characterAccessoryList } from "@/lib/shorts/characters";
import { exportMp4 } from "@/lib/shorts/export";
import { generateScript } from "@/lib/shorts/script.functions";
import { FEATURED_TOPICS, RANDOM_TOPICS } from "@/lib/shorts/topics";
import type { CaptionStyle, Story, Timeline } from "@/lib/shorts/types";
import { synthesizeStory, VOICES, type VoiceId } from "@/lib/shorts/voice";

import { CharacterPortrait } from "./CharacterPortrait";
import { PreviewPlayer } from "./PreviewPlayer";

type Phase = "idle" | "writing" | "voicing" | "ready" | "exporting";

const CAPTION_OPTIONS: { id: CaptionStyle; label: string; sample: React.ReactNode }[] = [
  {
    id: "neon",
    label: "Neon pop",
    sample: (
      <>
        <span className="text-paper">THE </span>
        <span className="text-primary">EMPIRE</span>
      </>
    ),
  },
  {
    id: "redbox",
    label: "Red box",
    sample: (
      <>
        <span className="text-paper">THE </span>
        <span className="rounded bg-accent px-1 text-accent-foreground">EMPIRE</span>
      </>
    ),
  },
  { id: "single", label: "One word", sample: <span className="text-primary">EMPIRE!</span> },
  {
    id: "classic",
    label: "Classic",
    sample: (
      <span className="font-display text-sm normal-case">
        <span className="text-paper">the </span>
        <span className="text-primary">empire</span>
      </span>
    ),
  },
];

const fontsReady = async () => {
  try {
    await Promise.all([
      document.fonts.load("120px Anton"),
      document.fonts.load("60px 'Archivo Black'"),
    ]);
  } catch {
    /* fall back to system fonts */
  }
};

export function ShortsStudio() {
  const writeScript = useServerFn(generateScript);
  const [topic, setTopic] = useState("");
  const [captionStyle, setCaptionStyle] = useState<CaptionStyle>("neon");
  const [voiceId, setVoiceId] = useState<VoiceId>(VOICES[0].id);
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState({ value: 0, label: "" });
  const [story, setStory] = useState<Story | null>(null);
  const [timeline, setTimeline] = useState<Timeline | null>(null);
  const [voicedWith, setVoicedWith] = useState<VoiceId | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const exportAbort = useRef<AbortController | null>(null);

  useEffect(() => {
    void fontsReady();
  }, []);
  useEffect(() => () => void (videoUrl && URL.revokeObjectURL(videoUrl)), [videoUrl]);

  const busy = phase === "writing" || phase === "voicing" || phase === "exporting";

  const voice = async (s: Story) => {
    setPhase("voicing");
    setProgress({ value: 0, label: "Warming up the narrator" });
    try {
      const tl = await synthesizeStory(s, voiceId, (p) =>
        setProgress({
          value: p.phase === "download" ? p.progress * 0.5 : p.phase === "speak" ? 0.5 + p.progress * 0.48 : 1,
          label: p.label,
        }),
      );
      setTimeline(tl);
      setVoicedWith(voiceId);
      setPhase("ready");
    } catch (err) {
      console.error(err);
      toast.error("Couldn't record the voice-over", {
        description: "Check your internet connection for the one-time voice download, then try again.",
      });
      setPhase(s ? "ready" : "idle");
    }
  };

  const generate = async () => {
    setPhase("writing");
    setProgress({ value: 0.05, label: "Writing a 30-second script" });
    setTimeline(null);
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setVideoUrl(null);
    try {
      const res = await writeScript({ data: { topic: topic.trim() } });
      if (res.error || !res.story) {
        toast.error(res.error ?? "Couldn't write the script.");
        setPhase(story ? "ready" : "idle");
        return;
      }
      setStory(res.story);
      if (!topic.trim()) setTopic(res.story.topic);
      await voice(res.story);
    } catch (err) {
      console.error(err);
      toast.error("Couldn't reach the script writer. Try again.");
      setPhase(story ? "ready" : "idle");
    }
  };

  const download = async () => {
    if (!story || !timeline) return;
    setPhase("exporting");
    setProgress({ value: 0, label: "Rendering your MP4" });
    const ac = new AbortController();
    exportAbort.current = ac;
    try {
      await fontsReady();
      const blob = await exportMp4(
        story,
        timeline,
        captionStyle,
        (p) => setProgress({ value: p, label: `Rendering your MP4 · ${Math.round(p * 100)}%` }),
        ac.signal,
      );
      const url = URL.createObjectURL(blob);
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      setVideoUrl(url);
      triggerDownload(url, story.title);
      toast.success("Your Short is ready!", { description: "The MP4 has been downloaded." });
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) {
        console.error(err);
        toast.error(err instanceof Error ? err.message : "Export failed");
      }
    } finally {
      exportAbort.current = null;
      setPhase("ready");
    }
  };

  const overlay = busy ? (
    <div className="absolute inset-0 flex items-end justify-center bg-ink/55 p-5 backdrop-blur-[2px]">
      <div className="paper-card w-full p-4">
        <div className="flex items-center gap-2 font-display text-sm uppercase">
          <Loader2 className="size-4 animate-spin" />
          {phase === "writing" ? "Writing script" : phase === "voicing" ? "Recording voice" : "Exporting video"}
        </div>
        <p className="mt-1 text-xs text-paper-muted">{progress.label}</p>
        <div className="mt-3 h-3 overflow-hidden rounded-full border-2 border-ink bg-paper">
          <div
            className={cn("h-full bg-primary transition-[width] duration-300", phase === "writing" && "animate-pulse")}
            style={{ width: `${Math.max(6, progress.value * 100)}%` }}
          />
        </div>
        {phase === "exporting" && (
          <button
            type="button"
            className="mt-3 text-xs font-semibold underline underline-offset-2"
            onClick={() => exportAbort.current?.abort()}
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  ) : null;

  return (
    <div className="mx-auto flex min-h-screen max-w-[1400px] flex-col px-4 pb-12 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3 py-5">
        <div className="flex items-center gap-3">
          <div className="flex size-11 -rotate-6 items-center justify-center rounded-lg border-2 border-ink bg-primary font-display text-xl text-primary-foreground shadow-hard">
            S
          </div>
          <div>
            <h1 className="font-display text-2xl leading-none tracking-tight">
              STICK<span className="text-primary">STORY</span>
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">Stickman history Shorts in one click</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 text-[11px] font-semibold uppercase tracking-wider">
          <span className="rounded-full border border-border px-3 py-1 text-muted-foreground">No paid voice APIs</span>
          <span className="rounded-full border border-border px-3 py-1 text-muted-foreground">Made in your browser</span>
          <span className="rounded-full bg-primary px-3 py-1 text-primary-foreground">100% free</span>
        </div>
      </header>

      <main className="grid flex-1 gap-6 lg:grid-cols-[minmax(300px,360px)_minmax(320px,420px)_minmax(300px,1fr)]">
        {/* ── Controls ── */}
        <section className="panel flex flex-col gap-6 p-5" aria-label="Video settings">
          <div>
            <label htmlFor="topic" className="font-display text-sm uppercase tracking-wide">
              1 · Topic
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id="topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !busy && generate()}
                placeholder="Leave empty and AI picks one"
                maxLength={160}
                className="h-11 min-w-0 flex-1 rounded-lg border-2 border-input bg-background px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary"
              />
              <Button
                variant="sticker"
                size="icon"
                className="h-11 w-11"
                aria-label="Random topic"
                onClick={() =>
                  setTopic(RANDOM_TOPICS[Math.floor(Math.random() * RANDOM_TOPICS.length)] ?? "")
                }
              >
                <Dices />
              </Button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {FEATURED_TOPICS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTopic(t)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs transition-colors",
                    topic === t
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-muted-foreground hover:border-foreground hover:text-foreground",
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="font-display text-sm uppercase tracking-wide">2 · Caption style</p>
            <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Caption style">
              {CAPTION_OPTIONS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  role="radio"
                  aria-checked={captionStyle === o.id}
                  onClick={() => setCaptionStyle(o.id)}
                  className={cn(
                    "flex flex-col items-start gap-2 rounded-lg border-2 p-3 text-left transition-all",
                    captionStyle === o.id
                      ? "border-primary bg-secondary"
                      : "border-border hover:border-muted-foreground",
                  )}
                >
                  <span className="caption-stroke font-caption text-xl leading-none">{o.sample}</span>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {o.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="font-display text-sm uppercase tracking-wide">3 · Narrator voice</p>
            <div className="mt-2 flex flex-col gap-1.5" role="radiogroup" aria-label="Narrator voice">
              {VOICES.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  role="radio"
                  aria-checked={voiceId === v.id}
                  onClick={() => setVoiceId(v.id)}
                  className={cn(
                    "flex items-center justify-between rounded-lg border-2 px-3 py-2 text-left text-sm transition-colors",
                    voiceId === v.id ? "border-primary bg-secondary" : "border-border hover:border-muted-foreground",
                  )}
                >
                  <span className="flex items-center gap-2">
                    <Mic className={cn("size-3.5", voiceId === v.id ? "text-primary" : "text-muted-foreground")} />
                    {v.label}
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground">{v.size}</span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Free open-source voices that run on your device. Downloaded once, then reused. Characters get
              their own pitch.
            </p>
          </div>

          <div className="mt-auto flex flex-col gap-2">
            <Button variant="hero" size="xl" onClick={generate} disabled={busy} className="w-full">
              {phase === "writing" || phase === "voicing" ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Wand2 />
              )}
              Generate video
            </Button>
          </div>
        </section>

        {/* ── Preview ── */}
        <section className="flex flex-col items-center gap-4" aria-label="Preview">
          <PreviewPlayer story={story} timeline={timeline} captionStyle={captionStyle} overlay={overlay} />
          <div className="flex w-full max-w-[400px] flex-col gap-2">
            <Button variant="hot" size="xl" disabled={!timeline || busy} onClick={download} className="w-full">
              <Download />
              Download MP4
            </Button>
            {story && voicedWith && voicedWith !== voiceId && !busy && (
              <Button variant="sticker" onClick={() => voice(story)} className="w-full">
                <RefreshCw />
                Re-record with new voice
              </Button>
            )}
            {videoUrl && story && !busy && (
              <button
                type="button"
                onClick={() => triggerDownload(videoUrl, story.title)}
                className="text-center text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
              >
                Download again
              </button>
            )}
          </div>
        </section>

        {/* ── Story ── */}
        <section className="panel flex min-h-0 flex-col gap-5 p-5" aria-label="Cast and script">
          {!story ? (
            <EmptyStory />
          ) : (
            <>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Now playing</p>
                <h2 className="mt-1 font-display text-2xl leading-tight">{story.title}</h2>
              </div>
              <div>
                <p className="font-display text-sm uppercase tracking-wide">Cast</p>
                <p className="text-xs text-muted-foreground">Costumes picked automatically from the story.</p>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  {story.characters.map((c) => (
                    <div key={c.id} className="paper-card overflow-hidden">
                      <div className="h-36 border-b-2 border-ink bg-paper">
                        <CharacterPortrait character={c} />
                      </div>
                      <div className="p-2.5">
                        <p className="font-display text-sm leading-tight">{c.name}</p>
                        <p className="text-[11px] leading-snug text-paper-muted">{c.role}</p>
                        <div className="mt-2 flex flex-wrap gap-1">
                          {characterAccessoryList(c).map((a) => (
                            <span
                              key={a}
                              className="rounded border border-ink px-1.5 py-px text-[10px] font-semibold uppercase"
                            >
                              {a.replace(/-/g, " ")}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="min-h-0">
                <p className="font-display text-sm uppercase tracking-wide">Script</p>
                <ol className="mt-3 flex flex-col gap-2">
                  {story.beats.map((b, i) => {
                    const speaker = story.characters.find((c) => c.id === b.speaker);
                    return (
                      <li key={i} className="rounded-lg border border-border bg-background/50 p-3">
                        <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider">
                          <span
                            className={cn(
                              "rounded px-1.5 py-px",
                              b.section === "hook"
                                ? "bg-primary text-primary-foreground"
                                : b.section === "cta"
                                  ? "bg-accent text-accent-foreground"
                                  : "bg-secondary text-secondary-foreground",
                            )}
                          >
                            {b.section}
                          </span>
                          <span className="text-muted-foreground">
                            {speaker ? speaker.name : "Narrator"} · {b.emotion} · {b.setting}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm leading-snug">{b.text}</p>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {[
                            b.time !== "day" ? b.time : null,
                            b.weather !== "clear" ? b.weather : null,
                            ...b.props,
                            b.focus ? `icon: ${b.focus}` : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")
                            .replace(/-/g, " ")}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}

function EmptyStory() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 py-10 text-center">
      <div className="animate-wobble flex size-14 items-center justify-center rounded-xl border-2 border-ink bg-primary text-primary-foreground shadow-hard">
        <Sparkles className="size-6" />
      </div>
      <div>
        <h2 className="font-display text-xl">Your cast & script show up here</h2>
        <p className="mx-auto mt-2 max-w-xs text-sm text-muted-foreground">
          Mention a Roman general and he gets a helmet and cape. A scientist gets glasses and a lab coat.
        </p>
      </div>
      <ol className="mt-2 flex flex-col gap-1.5 text-left text-sm text-muted-foreground">
        <li>
          <span className="highlighter font-semibold">1</span> Pick a topic
        </li>
        <li>
          <span className="highlighter font-semibold">2</span> Hit Generate
        </li>
        <li>
          <span className="highlighter font-semibold">3</span> Download the MP4
        </li>
      </ol>
    </div>
  );
}

function triggerDownload(url: string, title: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "short"}.mp4`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
