"use client";
import { useSyncExternalStore } from "react";
import { speech } from "@/lib/speechStore";

export const useSpeech = () => useSyncExternalStore(speech.subscribe, speech.get, speech.getServer);
