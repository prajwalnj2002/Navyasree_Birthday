"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Maximize, Pause, Play, RotateCcw, Volume2, VolumeX, X } from "lucide-react";
import SceneShell from "@/components/layout/SceneShell";
import Atmosphere from "@/components/effects/Atmosphere";
import { CINEMATIC_VIDEO } from "@/lib/assets";
import { speech } from "@/lib/speechStore";
import { useSpeech } from "@/hooks/useSpeech";
import CinemaBackdrop from "@/components/cinema/CinemaBackdrop";
import FeedbackForm from "@/components/feedback/FeedbackForm";
import { useFeedback } from "@/components/feedback/useFeedback";
import { useCalm, useIsMobile } from "@/hooks/useDevice";

export type CinemaPhase = "closed" | "curtain" | "video" | "ended";
type Props = { active: boolean; onCinema: (open: boolean) => void; onReplayAll: () => void; onEnding?: (ending: boolean) => void };

const clock = (s: number) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");

export default function CinematicSurprise({ active, onCinema, onReplayAll, onEnding }: Props) {
  const s = useSpeech();
  const calm = useCalm();
  const mobile = useIsMobile();
  const [unlocked, setUnlocked] = useState(false); // button shown
  const [phase, setPhase] = useState<CinemaPhase>("closed");
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  const [time, setTime] = useState({ now: 0, total: 0 });
  const [volume, setVolume] = useState(0.9);
  const [muted, setMuted] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const [ratio, setRatio] = useState(16 / 9);
  const shell = useRef<HTMLDivElement>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const timer = useRef<number>(undefined);
  const feedback = useFeedback();
  const introducing = s.clip === "surprise" && s.status !== "idle";

  // the button appears only once the host has finished his introduction
  useEffect(() => { if (s.finished.includes("surprise")) setUnlocked(true); }, [s.finished]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // once the video has finished, and with the music still off, the host says a few last words
  useEffect(() => { if (phase === "ended") speech.play(["ending"]); }, [phase]);
  const farewell = s.clip === "ending" && s.status !== "idle";

  // tells the page when the closing screen is showing, so the 3D host can stand on it
  useEffect(() => {
    onEnding?.(phase === "ended");
    return () => onEnding?.(false);
  }, [phase, onEnding]);

  const startVideo = useCallback(() => {
    const v = video.current;
    if (!v) return;
    speech.stop();
    v.currentTime = 0;
    setPhase("video");
    v.play().catch(() => setPlaying(false)); // the large play button covers refusal
  }, []);

  const watch = () => {
    const v = video.current;
    if (!v || phaseRef.current !== "closed") return;
    speech.stop();
    onCinema(true);
    setError(!!v.error);
    if (v.error) v.load();
    setPhase("curtain");
    phaseRef.current = "curtain";
    // Unlock audible playback inside the tap itself (required by iPhone), then hold on the first frame behind the curtain.
    v.muted = muted;
    v.volume = volume;
    v.play().then(() => { if (phaseRef.current === "curtain") { v.pause(); v.currentTime = 0; } }).catch(() => {});
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(startVideo, calm ? 150 : 2600);
  };

  const close = useCallback(() => {
    speech.stop();
    window.clearTimeout(timer.current);
    video.current?.pause();
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    setPhase("closed");
    onCinema(false);
  }, [onCinema]);

  const toggle = () => {
    const v = video.current;
    if (!v || error) return;
    if (v.paused) v.play().catch(() => {}); else v.pause();
  };
  const replay = () => { window.clearTimeout(timer.current); startVideo(); };
  const fullscreen = () => {
    const el = shell.current, v = video.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (el?.requestFullscreen) el.requestFullscreen().catch(() => v?.webkitEnterFullscreen?.());
    else v?.webkitEnterFullscreen?.(); // iPhone Safari
  };

  const open = phase !== "closed";
  useEffect(() => {
    if (!open) return;
    document.documentElement.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.fullscreenElement) close();
      // never steal the space bar from someone writing a message
      if (e.key === " " && phase === "video" && !(e.target as HTMLElement).closest("button, input, textarea")) { e.preventDefault(); toggle(); }
    };
    window.addEventListener("keydown", key);
    return () => { document.documentElement.style.overflow = ""; window.removeEventListener("keydown", key); };
  });

  return (
    <SceneShell id="surprise" className="flex flex-col items-center justify-end !pb-[9.5rem]">
      {unlocked && (
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <Atmosphere effects={{ petals: 10, hearts: 10 }} density={mobile ? 0.5 : 1} calm={calm} paused={!active || open} />
        </div>
      )}
      <motion.div className="relative z-20 flex min-h-[24svh] w-full flex-col items-center justify-end text-center" animate={{ opacity: open ? 0 : 1 }}>
        <p className="text-xs uppercase tracking-[0.42em] text-gold">One last gift</p>
        <h2 className="mt-1 font-display text-3xl text-cream md:text-5xl">A Cinematic Surprise</h2>
        <div className="mt-4 flex min-h-[5.5rem] flex-col items-center justify-center">
          {unlocked ? (
            <motion.button data-testid="watch" className="cine-btn" onClick={watch} initial={{ opacity: 0, scale: 0.6, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              whileHover={calm ? undefined : { scale: 1.05 }} whileTap={{ scale: 0.96 }} transition={{ type: "spring", bounce: 0.4, duration: 1 }}>
              <span className="cine-sweep" aria-hidden />
              <Play size={20} fill="currentColor" /><span>WATCH YOUR CINEMATIC VIDEO</span>
              {[0, 1, 2, 3].map((k) => <i key={k} className={`cine-heart cine-heart-${k}`} aria-hidden>♥</i>)}
            </motion.button>
          ) : (
            <>
              <p className="text-sm text-cream/70">{introducing ? "Your host has something to tell you…" : "Your host will introduce your surprise."}</p>
              <div className="mt-2 flex gap-2">
                {!introducing && <button className="btn-outline" onClick={() => speech.play(["surprise"])}><Play size={14} />Hear the introduction</button>}
                <button className="px-3 py-2 text-xs text-cream/55 underline underline-offset-4" onClick={() => { speech.stop(); setUnlocked(true); }}>Skip introduction</button>
              </div>
            </>
          )}
        </div>
      </motion.div>

      {/* The player stays mounted (and never reloads) so the visitor's tap can start it with sound. */}
      <div ref={shell} className={`cinema ${open ? "cinema-open" : ""}`} data-testid="cinema" data-phase={phase} role="dialog" aria-modal={open} aria-label="Cinematic video" aria-hidden={!open} inert={!open}>
        {(phase === "curtain" || phase === "video") && <CinemaBackdrop video={video} mobile={mobile} calm={calm} />}

        <div className="cine-stage" style={{ "--ar": ratio } as CSSProperties}>
        <div className={`cine-frame ${phase === "ended" ? "cine-frame-off" : ""}`} data-testid="cine-frame">
        <video ref={video} id="cinematic-video" className="absolute inset-0 h-full w-full object-contain transition-opacity duration-[1600ms]" style={{ opacity: phase === "ended" ? 0 : 1 }}
          src={CINEMATIC_VIDEO} preload={unlocked ? "metadata" : "none"} playsInline
          onClick={() => phase === "video" && toggle()}
          onPlaying={() => { setPlaying(true); setLoading(false); setError(false); }}
          onPause={() => setPlaying(false)}
          onWaiting={() => setLoading(true)} onCanPlay={() => setLoading(false)}
          onLoadStart={() => unlocked && setLoading(true)} onLoadedMetadata={(e) => { const v = e.currentTarget; setLoading(false); setTime({ now: 0, total: v.duration }); if (v.videoWidth) setRatio(v.videoWidth / v.videoHeight); }}
          onTimeUpdate={(e) => setTime({ now: e.currentTarget.currentTime, total: e.currentTarget.duration })}
          onVolumeChange={(e) => { setVolume(e.currentTarget.volume); setMuted(e.currentTarget.muted); }}
          onEnded={() => { if (phaseRef.current !== "video") return; if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); setPhase("ended"); }}
          onError={() => { setError(true); setLoading(false); }} />
        </div>
        </div>

        {phase === "video" && (loading && !error) && <Loader2 className="absolute left-1/2 top-1/2 -ml-6 -mt-6 h-12 w-12 animate-spin text-gold" aria-label="Loading video" />}
        {phase === "video" && !playing && !loading && !error && (
          <button className="cine-btn absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" onClick={toggle}><Play size={20} fill="currentColor" />PLAY</button>
        )}
        {error && open && phase !== "curtain" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center" role="alert">
            <p className="font-display text-2xl text-gold-light">The video couldn’t be loaded.</p>
            <p className="mt-2 max-w-md text-sm text-cream/70">Expected file: <code>public/video/Navya cinematic 4k .mp4</code> (note the space before “.mp4”). It should be an H.264 MP4.</p>
            <button className="btn-outline mt-4" onClick={() => { setError(false); video.current?.load(); startVideo(); }}>Try again</button>
          </div>
        )}

        {phase === "video" && (
          <div className="cine-controls">
            <button className="ctl" onClick={toggle} aria-label={playing ? "Pause video" : "Play video"}>{playing ? <Pause size={18} /> : <Play size={18} />}</button>
            <span className="w-20 text-center text-xs tabular-nums">{clock(time.now)} / {clock(time.total)}</span>
            <input aria-label="Seek" type="range" min={0} max={time.total || 0} step={0.1} value={Math.min(time.now, time.total || 0)} onChange={(e) => { if (video.current) video.current.currentTime = +e.target.value; }} className="range min-w-0 flex-1" />
            <button className="ctl" onClick={() => { if (video.current) video.current.muted = !video.current.muted; }} aria-label={muted ? "Unmute video" : "Mute video"}>{muted ? <VolumeX size={18} /> : <Volume2 size={18} />}</button>
            <input aria-label="Volume" type="range" min={0} max={1} step={0.05} value={muted ? 0 : volume} onChange={(e) => { const v = video.current; if (v) { v.volume = +e.target.value; v.muted = +e.target.value === 0; } }} className="range hidden w-24 sm:block" />
            <button className="ctl" onClick={replay} aria-label="Restart video"><RotateCcw size={18} /></button>
            <button className="ctl" onClick={fullscreen} aria-label="Full screen" data-testid="fullscreen"><Maximize size={18} /></button>
          </div>
        )}

        <AnimatePresence>
          {phase === "ended" && (
            <motion.div key="end" className="ending absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.8, delay: 0.5 }} data-testid="ending">
              <div className="pointer-events-none absolute inset-0"><Atmosphere effects={{ gold: 46, petals: 20, hearts: 14, stars: 50 }} density={mobile ? 0.5 : 1} calm={calm} /></div>
              <div className="absolute inset-0 overflow-y-auto overscroll-contain" data-testid="ending-scroll">
                <div className="ending-page">
                  <motion.h2 className="gold-shimmer ending-title" initial={{ opacity: 0, y: 24, scale: 0.93 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.8, duration: 1.2 }}>HAPPY BIRTHDAY NAVYASREE</motion.h2>
                  <motion.p className="ending-line font-script text-cream" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2, duration: 0.9 }}>“May your future be brighter than your dreams.”</motion.p>
                  <motion.p className="ending-line ending-line-2 font-display italic text-rose-soft" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5, duration: 0.9 }}>“Keep smiling, keep growing and keep shining.”</motion.p>
                  <div className="ending-host" data-testid="ending-host" data-status={farewell ? s.status : "idle"} aria-live="polite">
                    {farewell ? (
                      <>
                        <p data-testid="ending-subtitle">{s.sentences[s.sentence]}</p>
                        <button className="ctl" onClick={() => speech.toggle()} aria-label={s.status === "paused" || s.status === "blocked" ? "Play host" : "Pause host"}>
                          {s.status === "paused" || s.status === "blocked" ? <Play size={15} /> : <Pause size={15} />}
                        </button>
                        <button className="ctl" onClick={() => speech.setMuted(!s.muted)} aria-label={s.muted ? "Unmute host" : "Mute host"} aria-pressed={s.muted}>
                          {s.muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                        </button>
                      </>
                    ) : (
                      <button className="px-3 py-2 text-xs text-cream/60 underline underline-offset-4" onClick={() => speech.play(["ending"])}>Hear your host’s last words</button>
                    )}
                  </div>
                  <motion.div className="ending-actions" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2, duration: 0.7 }}>
                    <button className="cine-btn" onClick={replay}><Play size={16} fill="currentColor" />REPLAY CINEMATIC VIDEO</button>
                    <button className="btn-outline justify-center" onClick={() => { close(); onReplayAll(); }}><RotateCcw size={16} />REPLAY ENTIRE CELEBRATION</button>
                  </motion.div>
                  <div className="ending-wishes"><FeedbackForm form={feedback} /></div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {open && (
          <>
            <div className={`curtain curtain-left ${phase === "curtain" ? "curtain-parting" : "curtain-gone"}`} aria-hidden />
            <div className={`curtain curtain-right ${phase === "curtain" ? "curtain-parting" : "curtain-gone"}`} aria-hidden />
            <button className="ctl absolute right-3 top-3 z-20 bg-black/60" onClick={close} aria-label="Close cinema"><X /></button>
          </>
        )}
      </div>
    </SceneShell>
  );
}
