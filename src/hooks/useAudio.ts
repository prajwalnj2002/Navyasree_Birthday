"use client";
import { useSyncExternalStore } from "react";
import { audio } from "@/lib/audioManager";

export const useAudio = () => useSyncExternalStore(audio.subscribe, audio.get, audio.getServer);
