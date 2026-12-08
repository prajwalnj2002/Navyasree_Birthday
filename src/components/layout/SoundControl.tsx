"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useAudio } from "@/hooks/useAudio";
import { useSpeech } from "@/hooks/useSpeech";
import { audio } from "@/lib/audioManager";
import { speech } from "@/lib/speechStore";

/** Sound settings: the background music and the host's voice, adjusted independently. */
export default function SoundControl() {
  const s = useAudio();
  const voice = useSpeech();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const on = s.started && !s.paused && !s.muted && s.music > 0;
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", away);
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("pointerdown", away); window.removeEventListener("keydown", key); };
  }, [open]);

  const row = (label: string, value: number, muted: boolean, onMute: () => void, onValue: (v: number) => void) => (
    <div className="mt-3">
      <p className="flex justify-between text-[0.65rem] uppercase tracking-[0.25em] text-cream/65"><span>{label}</span><span className="tabular-nums">{muted ? "muted" : `${Math.round(value * 100)}%`}</span></p>
      <div className="mt-1 flex items-center gap-2">
        <button className="ctl shrink-0 border border-gold/30" onClick={onMute} aria-label={`${muted ? "Unmute" : "Mute"} ${label.toLowerCase()}`} aria-pressed={muted}>
          {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
        <input className="range min-w-0 flex-1" type="range" min={0} max={1} step={0.05} value={value} aria-label={`${label} volume`} onChange={(e) => onValue(+e.target.value)} />
      </div>
    </div>
  );

  return (
    <div className="relative" ref={box}>
      <button className="sound-pill" data-on={on} data-testid="sound" aria-label="Sound settings" aria-expanded={open}
        onClick={() => { if (!s.started && !s.paused) audio.unlock(); setOpen((o) => !o); }}>
        {on ? <span className="eq" aria-hidden><i /><i /><i /></span> : <VolumeX size={15} />}
        <span>{on ? "Music on" : "Music off"}</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div className="sound-panel" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} role="dialog" aria-label="Sound settings">
            <div className="flex items-center gap-3">
              <button className="ctl shrink-0 bg-gold/20" onClick={() => (s.paused || !s.started ? audio.play() : audio.pause())} aria-label={s.paused || !s.started ? "Play music" : "Pause music"}>
                {s.paused || !s.started ? <Play size={17} /> : <Pause size={17} />}
              </button>
              <div><p className="font-display text-lg leading-tight text-gold-light">The Rose</p><p className="text-xs text-cream/60">Instrumental</p></div>
            </div>
            {s.missing && <p className="mt-2 text-xs text-rose-soft" role="alert">Music file not found in public/music/.</p>}
            {row("Music", s.music, s.muted, () => audio.setMuted(!s.muted), audio.setMusic)}
            {row("Host voice", s.voice, voice.muted, () => speech.setMuted(!voice.muted), (v) => { audio.setVoice(v); if (voice.muted) speech.setMuted(false); })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
