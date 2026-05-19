import { config } from "../config.js";
import { localStore } from "./local.js";

export type Store = typeof localStore;

/** Unified store — local JSON for demo; extend with Supabase adapter in production */
export const store: Store = localStore;

export const isDemoMode = config.demoMode;
