import { config } from "../config.js";
import { localStore } from "./local.js";
import { supabaseStore } from "./supabase.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toAsyncStore(impl: Record<string, (...args: any[]) => any>) {
  return new Proxy(impl, {
    get(target, prop: string) {
      const value = target[prop];
      if (typeof value !== "function") return value;
      return (...args: unknown[]) => Promise.resolve(value.apply(target, args));
    },
  }) as typeof localStore;
}

export const store = toAsyncStore(
  (config.demoMode ? localStore : supabaseStore) as Record<string, (...args: never[]) => unknown>,
);

export const isDemoMode = config.demoMode;
