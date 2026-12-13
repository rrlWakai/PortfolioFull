import { useCallback, useEffect, useRef, useState } from "react";
import { isIntroRunning } from "../../lib/intro";
import { useReducedMotion } from "../../lib/motion";
import {
  audioNeedsGesture,
  releaseAudioGate,
  setSfxEnabled,
} from "../../lib/sfx";

type GatePhase = "idle" | "show" | "leaving" | "gone";

export const SoundGate = () => {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<GatePhase>("idle");
  const primaryRef = useRef<HTMLButtonElement>(null);
  const chosenRef = useRef(false);
  const releaseTimerRef = useRef<number | null>(null);
  const goneTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (reduce || !isIntroRunning() || !audioNeedsGesture()) {
      releaseAudioGate();
      setPhase("gone");
      return;
    }
    setPhase("show");
  }, [reduce]);

  useEffect(() => {
    if (phase === "show") primaryRef.current?.focus();
  }, [phase]);

  const choose = useCallback((withSound: boolean) => {
    if (chosenRef.current) return;
    chosenRef.current = true;
    setSfxEnabled(withSound);
    setPhase("leaving");
    releaseTimerRef.current = window.setTimeout(
      releaseAudioGate,
      withSound ? 320 : 120,
    );
    goneTimerRef.current = window.setTimeout(() => setPhase("gone"), 900);
  }, []);

  useEffect(() => {
    if (phase !== "show") return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        choose(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [choose, phase]);

  useEffect(
    () => () => {
      if (chosenRef.current) releaseAudioGate();
      if (releaseTimerRef.current !== null) {
        window.clearTimeout(releaseTimerRef.current);
      }
      if (goneTimerRef.current !== null) {
        window.clearTimeout(goneTimerRef.current);
      }
    },
    [],
  );

  if (phase === "idle" || phase === "gone") return null;

  return (
    <div
      className={`sfx-gate${phase === "leaving" ? " is-leaving" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="Sound preference"
    >
      <div className="sfx-gate-content">
        <p className="sfx-gate-kicker">Rhen-Rhen Lumbo</p>
        <p className="sfx-gate-copy">Best experienced with sound on.</p>
        <div className="sfx-gate-actions">
          <button
            ref={primaryRef}
            className="sfx-gate-button sfx-gate-button-primary"
            type="button"
            onClick={() => choose(true)}
          >
            Enter with sound
          </button>
          <button
            className="sfx-gate-button"
            type="button"
            onClick={() => choose(false)}
          >
            Enter silent
          </button>
        </div>
      </div>
    </div>
  );
};
