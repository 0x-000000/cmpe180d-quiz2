import { createContext, useContext, useSyncExternalStore } from "react";

export const MotionRunning = createContext(true);
export const useMotionRunning = () => useContext(MotionRunning);

const preference = "(prefers-reduced-motion: reduce)";
function subscribe(listener) {
  const media = window.matchMedia(preference);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}
export function useSystemReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(preference).matches,
    () => true,
  );
}
