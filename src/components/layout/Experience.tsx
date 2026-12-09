"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { MotionConfig } from "framer-motion";
import { Play } from "lucide-react";
import Atmosphere from "@/components/effects/Atmosphere";
import BackgroundVideo from "@/components/effects/BackgroundVideo";
import { GalleryProvider } from "@/components/gallery/GalleryContext";
import HostStage from "@/components/host/HostStage";
import SpeechBar from "@/components/host/SpeechBar";
import Navigation, { goTo } from "./Navigation";
import Welcome from "@/components/scenes/Welcome";
import BirthdayHero from "@/components/scenes/BirthdayHero";
import Childhood from "@/components/scenes/Childhood";
import GrowingYears from "@/components/scenes/GrowingYears";
import Portraits from "@/components/scenes/Portraits";
import Celebrations from "@/components/scenes/Celebrations";
import Travel from "@/components/scenes/Travel";
import Wishes from "@/components/scenes/Wishes";
import Finale from "@/components/scenes/Finale";
import CinematicSurprise from "@/components/scenes/CinematicSurprise";
import { useCalm, useIsMobile } from "@/hooks/useDevice";
import { speech } from "@/lib/speechStore";
import { audio } from "@/lib/audioManager";
import { useSpeech } from "@/hooks/useSpeech";
import { useAudio } from "@/hooks/useAudio";
import { sceneById, scenes, type SceneId } from "@/data/scenes";

/** quiet time on the opening scene before the host begins */
const OPENING_PAUSE = 7000;

export default function Experience() {
  const [active, setActive] = useState<SceneId>("welcome");
  const [hostReady, setHostReady] = useState(false);
  const [cinema, setCinema] = useState(false);
  const [ending, setEnding] = useState(false);
  const [viewing, setViewing] = useState(false);
  const [round, setRound] = useState(0);
  const announced = useRef(new Set<SceneId>());
  /** the opening greeting is given, or deliberately passed over, once per visit */
  const greeted = useRef(false);
  const where = useRef(active);
  where.current = active;
  /** the scene whose narration is due but has not really started yet (for instance because the browser refused sound) */
  const due = useRef<SceneId | null>(null);
  const cinemaOn = useRef(false);
  const mobile = useIsMobile();
  const calm = useCalm();
  const s = useSpeech();
  const sound = useAudio();

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id as SceneId)),
      { rootMargin: "-48% 0px -48% 0px" },
    );
    scenes.forEach((c) => { const el = document.getElementById(c.id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [round]);

  // The host speaks about the scene she has settled on, once per visit. What belongs to a scene she has left
  // stops. The short wait means small or passing scrolls neither interrupt nor start anything.
  useEffect(() => {
    if (cinema) return;
    const t = setTimeout(() => {
      const cfg = sceneById[active];
      const now = speech.get();
      const belongs = now.clip !== null && (active === "welcome" ? now.clip === "welcome" : cfg.speech.includes(now.clip));
      if (now.status !== "idle" && !belongs) speech.stop();
      if (active !== "welcome") greeted.current = true; // she moved on: the greeting is over or passed
      if (!cfg.speech.length || announced.current.has(active)) return;
      // already under way, or paused by the visitor: it counts as given and is never queued a second time
      if (belongs && now.status !== "idle" && now.status !== "blocked") { announced.current.add(active); return; }
      due.current = active; // counts as given only once it is really playing, so a refused or failed start is tried again
      if (belongs && now.status === "blocked") speech.toggle();
      else speech.enqueue(cfg.speech);
    }, 900);
    return () => clearTimeout(t);
  }, [active, cinema, round]);

  // a scene's narration counts as given once it is really playing
  useEffect(() => {
    if (s.status !== "playing" || !s.clip || !sceneById[where.current].speech.includes(s.clip)) return;
    announced.current.add(where.current);
    if (due.current === where.current) due.current = null;
  }, [s.status, s.clip]);

  // The page opens at the beginning, and the music is asked to start straight away.
  useEffect(() => {
    window.history.scrollRestoration = "manual";
    window.scrollTo({ top: 0, behavior: "instant" });
    audio.autostart();
    const patience = setTimeout(() => setHostReady(true), 20000); // a very slow model must not silence the greeting
    return () => clearTimeout(patience);
  }, []);

  // Seven seconds after the opening scene is ready, the host greets her. Re-renders leave the countdown alone.
  useEffect(() => {
    if (!hostReady) return;
    const t = setTimeout(() => {
      if (greeted.current) return;
      greeted.current = true;
      if (where.current === "welcome" && speech.get().status === "idle") speech.play(["welcome"]);
    }, OPENING_PAUSE);
    return () => clearTimeout(t);
  }, [hostReady, round]);

  // started by hand from the host controls: that was the greeting
  useEffect(() => { if (s.clip === "welcome") greeted.current = true; }, [s.clip]);

  // Browsers allow sound only after an interaction, so the first one starts whatever was held back.
  useEffect(() => {
    const touch = () => { audio.unlock(); speech.prime(); };
    // runs after the page's own click handlers, so a button that already dealt with the host is respected
    const resume = () => {
      const st = speech.get().status;
      if (st === "blocked") speech.toggle();
      // narration that was due on this scene but never started: the first deliberate tap lets it begin
      else if (st === "idle" && !cinemaOn.current && due.current && due.current === where.current && !announced.current.has(due.current)) speech.play(sceneById[due.current].speech);
    };
    const early = ["pointerup", "touchend", "keyup"] as const, late = ["click", "keyup"] as const;
    early.forEach((e) => window.addEventListener(e, touch));
    late.forEach((e) => window.addEventListener(e, resume));
    return () => { early.forEach((e) => window.removeEventListener(e, touch)); late.forEach((e) => window.removeEventListener(e, resume)); };
  }, []);

  const explore = () => {
    audio.unlock(); // inside the tap, as browsers require
    greeted.current = true;
    if (speech.get().clip === "welcome") speech.stop();
    goTo("birthday");
  };
  const needsTap = active === "welcome" && ((sound.blocked && !sound.started) || s.status === "blocked");
  const onReady = useCallback(() => setHostReady(true), []);

  const onCinema = useCallback((open: boolean) => { if (open) speech.stop(); audio.setCinema(open); setCinema(open); }, []);

  const replayAll = useCallback(() => {
    speech.reset();
    audio.restart(); // inside the visitor's click
    announced.current.clear();
    due.current = null;
    greeted.current = false;
    setCinema(false);
    window.scrollTo({ top: 0, behavior: "instant" });
    setActive("welcome");
    setRound((r) => r + 1); // remounts the scenes so every reveal plays again
  }, []);

  const density = mobile ? 0.5 : 1;
  const cfg = sceneById[active];
  cinemaOn.current = cinema;
  return (
    <MotionConfig reducedMotion="user">
      <BackgroundVideo scene={active} suspended={cinema} />
      <div className="pointer-events-none fixed inset-0 -z-10 transition-opacity duration-1000" style={{ opacity: cinema ? 0 : 1 }}>
        <Atmosphere effects={cfg.effects} density={density} calm={calm} paused={cinema || viewing} />
      </div>
      <GalleryProvider onToggle={setViewing}>
        <Navigation active={active} hidden={cinema} />
        <main key={round} className="transition-opacity duration-700" style={{ opacity: cinema ? 0 : 1 }}>
          <Welcome onExplore={explore} />
          <BirthdayHero />
          <Childhood />
          <GrowingYears />
          <Portraits />
          <Celebrations />
          <Travel />
          <Wishes />
          <Finale onReplay={replayAll} />
        </main>
        {/* outside the fading <main> so the cinema overlay stays fully opaque */}
        <CinematicSurprise key={`cine-${round}`} active={active === "surprise"} onCinema={onCinema} onReplayAll={replayAll} onEnding={setEnding} />
        <HostStage scene={active} hidden={(cinema && !ending) || viewing} ending={ending} onReady={onReady} />
        <SpeechBar scene={active} hidden={cinema || viewing} />
        {needsTap && !cinema && (
          // the window's click handler does the starting
          <button className="tap-begin" data-testid="tap-to-begin" onClick={() => audio.unlock()}>
            <Play size={16} fill="currentColor" aria-hidden />
            <span><strong>Tap to Begin</strong><small>for the music and your host</small></span>
          </button>
        )}
      </GalleryProvider>
    </MotionConfig>
  );
}