"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Pause, Play, RotateCcw, Volume2, VolumeX, X } from "lucide-react";
import { useSpeech } from "@/hooks/useSpeech";
import { speech } from "@/lib/speechStore";
import { sceneById, type SceneId } from "@/data/scenes";

/** Subtitles (current sentence highlighted) and the host's voice controls. */
export default function SpeechBar({ scene, hidden }: { scene: SceneId; hidden: boolean }) {
  const s = useSpeech();
  if (hidden) return null;
  const lines = s.sentences;
  const showText = s.status !== "idle" && lines.length > 0;
  const clips = sceneById[scene].speech;
  const playing = s.status === "playing" || s.status === "loading"; // pausable between messages too
  const press = () => {
    if (s.status === "idle") speech.play(clips.length ? clips : ["welcome"]);
    else speech.toggle();
  };
  return (
    <div className="speech-bar" data-testid="speech-bar" data-status={s.status} data-clip={s.clip ?? ""}>
      <AnimatePresence>
        {showText && (
          <motion.div key="sub" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}
            className="pointer-events-auto mx-auto mb-2 max-w-2xl rounded-2xl border border-white/10 bg-ink/80 px-4 py-2.5 text-center text-sm leading-relaxed backdrop-blur-md md:text-base" aria-live="polite">
            {s.sentence > 0 && <span className="hidden text-cream/35 md:inline">{lines[s.sentence - 1]} </span>}
            <span className="font-medium text-gold-light" data-testid="subtitle">{lines[s.sentence]}</span>
            {lines[s.sentence + 1] && <span className="hidden text-cream/35 md:inline"> {lines[s.sentence + 1]}</span>}
            {s.status === "blocked" && <span className="block text-xs text-rose-soft">Tap play to hear the host.</span>}
          </motion.div>
        )}
      </AnimatePresence>
      <div className="pointer-events-auto mx-auto flex w-max items-center gap-1 rounded-full border border-gold/30 bg-ink/80 p-1 backdrop-blur-md">
        <button className="ctl w-auto gap-2 px-4 text-sm" onClick={press} aria-label={playing ? "Pause host" : "Play host"}>
          {playing ? <Pause size={16} /> : <Play size={16} />}<span>{playing ? "Pause" : "Host"}</span>
        </button>
        <button className="ctl" onClick={() => (s.clip ? speech.replay() : speech.play(clips.length ? clips : ["welcome"]))} aria-label="Replay host message"><RotateCcw size={16} /></button>
        <button className="ctl" onClick={() => speech.setMuted(!s.muted)} aria-label={s.muted ? "Unmute host" : "Mute host"} aria-pressed={s.muted}>
          {s.muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
        {s.status !== "idle" && <button className="ctl" onClick={() => speech.stop()} aria-label="Stop host"><X size={16} /></button>}
      </div>
    </div>
  );
}
