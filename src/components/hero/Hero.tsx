import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type RefObject,
} from "react";
import backgroundDark from "@/assets/images/background_dark.png";
import backgroundLight from "@/assets/images/background_light.png";
import heroPortrait from "@/assets/images/hero-portrait.png";
import { CURSOR_TRANSITION } from "../ui/FakeCursor";
import {
  completeIntro,
  introGate,
  introHandoff,
  isIntroRunning,
  setIntroStage,
} from "../../lib/intro";
import { useReducedMotion } from "../../lib/motion";
import * as sfx from "../../lib/sfx";

type CtaStage = "idle" | "draw" | "fill" | "label" | "done";
type HeroProps = { cursorRef: RefObject<HTMLDivElement | null> };

const NAME_TEXT = "I'm Rhen-Rhen Lumbo";
const DESC_TEXT =
  "I'm a freelance full-stack web developer in the Philippines. I build websites and booking systems for independent resorts, villas, and hotels.";
const CTA_TEXT = "Hire Me!";

const TITLE_LINES = ["Website", "Developer"] as const;
const TITLE_LABEL = "Website Developer";
const GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&*+=<>/";
const GLYPH_REFRESH_MS = 45;
const RESOLVE_START_MS = 420;
const RESOLVE_SPAN_MS = 860;

/**
 * Character decode for the headline. Writes text straight to the DOM so the
 * scramble never causes React renders. Each character keeps a hidden final
 * glyph underneath, so the line width never changes.
 */
function useDecodeTitle(lines: readonly string[], enabled: boolean) {
  const glyphRefs = useRef<(HTMLSpanElement | null)[][]>(lines.map(() => []));

  useLayoutEffect(() => {
    const items: {
      el: HTMLSpanElement;
      ch: string;
      lock: number;
      done: boolean;
    }[] = [];
    const total = lines.reduce((n, line) => n + line.length, 0);
    let index = 0;

    lines.forEach((line, lineIndex) => {
      line.split("").forEach((ch, charIndex) => {
        const el = glyphRefs.current[lineIndex]?.[charIndex];
        if (el) {
          items.push({
            el,
            ch,
            done: ch === " ",
            lock:
              RESOLVE_START_MS +
              (index / Math.max(total - 1, 1)) * RESOLVE_SPAN_MS,
          });
        }
        index += 1;
      });
    });

    if (items.length === 0) return;

    const settle = () => {
      for (const item of items) {
        if (item.el.textContent !== item.ch) item.el.textContent = item.ch;
      }
    };

    if (!enabled) {
      settle();
      return;
    }

    for (const item of items) {
      if (item.ch !== " ")
        item.el.textContent = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
    }

    let frame = 0;
    let lastSwap = -GLYPH_REFRESH_MS;
    let settled = false;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;

      if (elapsed - lastSwap >= GLYPH_REFRESH_MS) {
        lastSwap = elapsed;
        for (const item of items) {
          if (elapsed >= item.lock) {
            if (!item.done && item.ch !== " ") {
              item.done = true;
              sfx.lock((item.lock - RESOLVE_START_MS) / RESOLVE_SPAN_MS);
            }
            if (item.el.textContent !== item.ch) item.el.textContent = item.ch;
          } else if (item.ch !== " ") {
            item.el.textContent =
              GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          }
        }
        if (items.some((item) => !item.done)) sfx.scramble();
      }

      if (elapsed >= RESOLVE_START_MS + RESOLVE_SPAN_MS) {
        settled = true;
        settle();
        sfx.decoded();
        return;
      }

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      if (!settled) settle();
    };
  }, [enabled, lines]);

  return glyphRefs;
}

/** Box of the caret at the end of a live text layer, on its last line. */
function endOfTextRect(el: HTMLElement | null): DOMRect | null {
  if (!el) return null;
  const node = el.firstChild;
  if (node && node.nodeType === Node.TEXT_NODE) {
    const text = node as Text;
    try {
      const range = document.createRange();
      range.setStart(text, text.data.length);
      range.setEnd(text, text.data.length);
      const rect = range.getBoundingClientRect();
      if (rect.height > 0) return rect;
    } catch {
      /* fall through to the element box */
    }
  }
  return el.getBoundingClientRect();
}

export const HeroSection = ({ cursorRef }: HeroProps) => {
  const reduce = useReducedMotion();
  const ctaRef = useRef<HTMLAnchorElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const titleSelectionRef = useRef<HTMLDivElement>(null);
  const portraitRef = useRef<HTMLImageElement>(null);
  const nameRef = useRef<HTMLParagraphElement>(null);
  const descRef = useRef<HTMLParagraphElement>(null);
  const nameLiveRef = useRef<HTMLSpanElement>(null);
  const descLiveRef = useRef<HTMLSpanElement>(null);
  const ctaBoxRef = useRef({ w: 0, h: 0 });
  // Reduced motion starts complete, so the first frame already has the content.
  const [nameText, setNameText] = useState(reduce ? NAME_TEXT : "");
  const [descText, setDescText] = useState(reduce ? DESC_TEXT : "");
  const [ctaText, setCtaText] = useState(reduce ? CTA_TEXT : "");
  const [ctaStage, setCtaStage] = useState<CtaStage>(reduce ? "done" : "idle");
  const [ctaSize, setCtaSize] = useState<{ w: number; h: number } | null>(null);
  const [titleEnabled, setTitleEnabled] = useState(false);

  const glyphRefs = useDecodeTitle(TITLE_LINES, titleEnabled);

  // The outline must follow the real pill, so its box is measured, not guessed.
  useLayoutEffect(() => {
    const el = ctaRef.current;
    if (!el) return;

    const measure = () => {
      const r = el.getBoundingClientRect();
      ctaBoxRef.current = { w: r.width, h: r.height };
      setCtaSize((prev) =>
        prev &&
        Math.abs(prev.w - r.width) < 0.5 &&
        Math.abs(prev.h - r.height) < 0.5
          ? prev
          : { w: r.width, h: r.height },
      );
    };

    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Continue the Navbar's single cursor timeline through the Hero.
  useEffect(() => {
    let cancelled = false;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const intervals = new Set<ReturnType<typeof setInterval>>();
    const pending = new Set<() => void>();
    const frames = new Set<number>();

    const showFinal = () => {
      setTitleEnabled(false);
      setNameText(NAME_TEXT);
      setDescText(DESC_TEXT);
      setCtaText(CTA_TEXT);
      setCtaStage("done");
      if (cursorRef.current) {
        cursorRef.current.classList.remove("is-down", "is-caret");
        cursorRef.current.style.transition = "none";
        cursorRef.current.style.opacity = "0";
      }
      completeIntro();
    };

    if (reduce || !isIntroRunning()) {
      showFinal();
      return;
    }

    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        let id: ReturnType<typeof setTimeout>;
        const done = () => {
          clearTimeout(id);
          timers.delete(id);
          pending.delete(done);
          resolve();
        };
        id = setTimeout(done, ms);
        timers.add(id);
        pending.add(done);
      });

    let current: { target: HTMLElement | null; dx: number; dy: number } | null =
      null;

    const place = (target: HTMLElement | null, dx: number, dy: number) => {
      const cursor = cursorRef.current;
      if (!cursor || !target) return;
      current = { target, dx, dy };
      const r = target.getBoundingClientRect();
      cursor.style.transform = `translate(${r.left + dx}px,${r.top + dy}px)`;
      sfx.whoosh(650, 0.8);
    };

    const placePoint = (x: number, y: number) => {
      const cursor = cursorRef.current;
      if (!cursor) return;
      current = null;
      cursor.style.transform = `translate(${x}px,${y}px)`;
    };

    // The pointer becomes a caret: the arrow shrinks away, a bar blinks.
    const setCaret = (on: boolean) => {
      const cursor = cursorRef.current;
      if (!cursor) return;
      cursor.classList.toggle("is-caret", on);
      // A caret must track every character, so it never eases behind the text.
      cursor.style.transition = on ? "opacity .45s ease" : CURSOR_TRANSITION;
    };

    const followCaret = (el: HTMLElement | null) => {
      if (cancelled) return;
      let frame = 0;
      frame = requestAnimationFrame(() => {
        frames.delete(frame);
        const cursor = cursorRef.current;
        const rect = endOfTextRect(el);
        if (!cursor || !rect) return;
        cursor.style.setProperty(
          "--caret-h",
          `${Math.max(rect.height * 0.84, 10)}px`,
        );
        placePoint(rect.left, rect.top + rect.height * 0.1);
      });
      frames.add(frame);
    };

    const press = async () => {
      const cursor = cursorRef.current;
      if (!cursor) return;
      cursor.classList.add("is-down");
      sfx.click();
      await wait(110);
      if (cancelled) return;
      cursor.classList.remove("is-down");
    };

    const type = (
      text: string,
      step: number,
      set: (value: string) => void,
      live: HTMLElement | null,
      caret: boolean,
    ) =>
      new Promise<void>((resolve) => {
        let i = 0;
        let id: ReturnType<typeof setInterval>;
        const finish = () => {
          clearInterval(id);
          intervals.delete(id);
          pending.delete(finish);
          resolve();
        };
        id = setInterval(() => {
          i += 1;
          set(text.slice(0, i));
          if (text[i - 1] !== " ") {
            if (text.length > 40) sfx.tick();
            else sfx.key();
          }
          if (caret) followCaret(live);
          if (i >= text.length) {
            finish();
          }
        }, step);
        intervals.add(id);
        pending.add(finish);
      });

    // A resize moves every target, so the pointer jumps to the new place at once.
    const onResize = () => {
      const cursor = cursorRef.current;
      if (!current || !cursor) return;
      cursor.style.transition = "none";
      place(current.target, current.dx, current.dy);
      void cursor.offsetWidth;
      cursor.style.transition = CURSOR_TRANSITION;
    };
    window.addEventListener("resize", onResize);

    const cinematic = window.matchMedia(
      "(min-width: 901px) and (pointer: fine)",
    ).matches;

    const enter = () => {
      const cursor = cursorRef.current;
      if (!cursor) return;
      if (introHandoff.x === null || introHandoff.y === null) {
        placePoint(window.innerWidth * 0.62, window.innerHeight * 0.5);
      }
      cursor.style.transition = CURSOR_TRANSITION;
      cursor.style.opacity = "1";
    };

    const run = async () => {
      try {
        await introGate;
        if (cancelled) return;

        if (cinematic) {
          enter();
          await wait(100);
          if (cancelled) return;
          placePoint(window.innerWidth * 0.24, window.innerHeight * 0.34);
        }

        setIntroStage("portrait");
        sfx.build();
        if (cinematic) {
          place(portraitRef.current, -8, 16);
          await wait(220);
          if (cancelled) return;
          await press();
          if (cancelled) return;
          const title = titleRef.current;
          const selection = titleSelectionRef.current;
          const cursor = cursorRef.current;
          if (title && selection && cursor) {
            const rect = title.getBoundingClientRect();
            const left = Math.max(8, rect.left - 10);
            const top = Math.max(8, rect.top - 10);
            const right = Math.min(window.innerWidth - 8, rect.right + 10);
            const bottom = Math.min(window.innerHeight - 8, rect.bottom + 10);

            selection.style.left = `${left}px`;
            selection.style.top = `${top}px`;
            selection.style.width = "0px";
            selection.style.height = "0px";
            selection.style.transition = "none";
            selection.classList.add("is-visible");
            placePoint(left, top);
            await wait(420);
            if (cancelled) return;

            cursor.classList.add("is-down");
            sfx.click();
            await wait(110);
            if (cancelled) return;
            selection.style.transition =
              "width .78s cubic-bezier(.22,1,.36,1), height .78s cubic-bezier(.22,1,.36,1), opacity .2s ease";
            cursor.style.transition =
              "transform .78s cubic-bezier(.22,1,.36,1), opacity .45s ease";
            void selection.offsetWidth;
            sfx.select(780);
            selection.style.width = `${Math.max(0, right - left)}px`;
            selection.style.height = `${Math.max(0, bottom - top)}px`;
            placePoint(right, bottom);
            await wait(780);
            if (cancelled) return;

            cursor.classList.remove("is-down");
            await wait(160);
            if (cancelled) return;
            selection.classList.remove("is-visible");
            await wait(240);
            if (cancelled) return;
            selection.style.transition = "";
            selection.style.width = "0px";
            selection.style.height = "0px";
            cursor.style.transition = CURSOR_TRANSITION;
          }
        } else {
          await wait(500);
          if (cancelled) return;
        }
        setIntroStage("title");
        setTitleEnabled(true);
        await wait(1280);
        if (cancelled) return;

        setIntroStage("name");
        setNameText("");
        if (cinematic) {
          place(nameRef.current, -2, 4);
          await wait(240);
          if (cancelled) return;
          await press();
          if (cancelled) return;
          setCaret(true);
        }
        await type(
          NAME_TEXT,
          Math.max(20, Math.floor(700 / NAME_TEXT.length)),
          setNameText,
          nameLiveRef.current,
          cinematic,
        );
        if (cancelled) return;
        if (cinematic) {
          await wait(180);
          if (cancelled) return;
          setCaret(false);
        }

        setIntroStage("description");
        if (cinematic) {
          place(descRef.current, -2, 6);
          await wait(300);
          if (cancelled) return;
          await press();
          if (cancelled) return;
          setCaret(true);
        }

        await type(
          DESC_TEXT,
          Math.max(8, Math.floor(1400 / DESC_TEXT.length)),
          setDescText,
          descLiveRef.current,
          cinematic,
        );
        if (cancelled) return;
        if (cinematic) {
          await wait(220);
          if (cancelled) return;
          setCaret(false);
        }

        setIntroStage("cta");
        setCtaStage("idle");
        if (cinematic) {
          place(ctaRef.current, -10, 4);
          await wait(420);
          if (cancelled) return;
          await press();
          if (cancelled) return;
        }

        setCtaStage("draw");
        sfx.build();
        if (cinematic) {
          const cursor = cursorRef.current;
          const { w, h } = ctaBoxRef.current;
          if (cursor) {
            cursor.style.transition =
              "transform .45s cubic-bezier(.4,0,.25,1), opacity .45s ease";
            place(ctaRef.current, w + 10, -10);
          }
          await wait(430);
          if (cancelled) return;
          if (cursor) place(ctaRef.current, w + 16, h + 14);
          await wait(380);
          if (cancelled) return;
          await press();
          if (cancelled) return;
          await wait(140);
          if (cancelled) return;
        } else {
          await wait(430);
          if (cancelled) return;
        }

        setCtaStage("fill");
        sfx.swap();
        await wait(520);
        if (cancelled) return;

        setCtaStage("label");
        await type(CTA_TEXT, 52, setCtaText, null, false);
        if (cancelled) return;
        setCtaStage("done");

        if (cinematic) {
          await wait(120);
          if (cancelled || !cursorRef.current) return;
          cursorRef.current.style.transition = "opacity .5s ease";
          cursorRef.current.style.opacity = "0";
          await wait(500);
          if (cancelled) return;
        }
        sfx.complete();
        completeIntro();
      } catch (error) {
        if (cancelled) return;
        console.error(
          "Intro Hero construction failed; completing remaining content.",
          error,
        );
        setTitleEnabled(false);
        setNameText(NAME_TEXT);
        setDescText(DESC_TEXT);
        setCtaText(CTA_TEXT);
        setCtaStage("done");
        if (cursorRef.current) {
          cursorRef.current.classList.remove("is-down", "is-caret");
          cursorRef.current.style.opacity = "0";
        }
        titleSelectionRef.current?.classList.remove("is-visible");
        completeIntro();
      }
    };

    void run();

    return () => {
      cancelled = true;
      window.removeEventListener("resize", onResize);
      titleSelectionRef.current?.classList.remove("is-visible");
      cursorRef.current?.classList.remove("is-down", "is-caret");
      pending.forEach((finish) => finish());
      frames.forEach(cancelAnimationFrame);
      timers.clear();
      intervals.clear();
      frames.clear();
    };
  }, [reduce, cursorRef]);

  // Warm the other theme background after first paint, so a switch never flashes.
  useEffect(() => {
    if (typeof requestIdleCallback === "function") {
      requestIdleCallback(() => {
        const img = new Image();
        img.src = backgroundLight;
        img.decode?.().catch(() => {});
      });
    }
  }, []);

  const handleCtaClick = useCallback(
    (e: MouseEvent<HTMLAnchorElement>) => {
      e.preventDefault();
      const target = document.getElementById("connect");
      if (target)
        target.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    },
    [reduce],
  );

  return (
    <section className="hr" id="hero" ref={sectionRef}>
      <div className="hr-bg" aria-hidden="true">
        <img
          className="dark"
          src={backgroundDark}
          alt=""
          width={2661}
          height={1331}
          fetchPriority="high"
          decoding="async"
        />
        <img
          className="light"
          src={backgroundLight}
          alt=""
          width={2661}
          height={1331}
          fetchPriority="low"
          decoding="async"
        />
      </div>

      <h1 className="hr-title" ref={titleRef} aria-label={TITLE_LABEL}>
        {TITLE_LINES.map((line, lineIndex) => (
          <span className="hr-line" key={line} aria-hidden="true">
            {line.split("").map((ch, charIndex) => (
              <span className="hr-ch" key={`${lineIndex}-${charIndex}`}>
                <span className="hr-ch-base">{ch}</span>
                <span
                  className="hr-ch-glyph"
                  ref={(el) => {
                    const grid = glyphRefs.current;
                    if (!grid[lineIndex]) grid[lineIndex] = [];
                    grid[lineIndex][charIndex] = el;
                  }}
                >
                  {ch}
                </span>
              </span>
            ))}
          </span>
        ))}
      </h1>
      <div
        className="hr-title-selection"
        ref={titleSelectionRef}
        aria-hidden="true"
      />

      <img
        className="hr-portrait"
        ref={portraitRef}
        src={heroPortrait}
        alt="Portrait of Rhen-Rhen Lumbo, freelance full-stack web developer in the Philippines"
        width={1774}
        height={887}
        fetchPriority="high"
        decoding="async"
      />

      <p className="hr-name" ref={nameRef}>
        <span className="sr">{NAME_TEXT}</span>
        <span className="hr-type" aria-hidden="true">
          <span className="hr-type-ghost">{NAME_TEXT}</span>
          <span className="hr-type-live" ref={nameLiveRef}>
            {nameText}
          </span>
        </span>
      </p>

      <div className="hr-foot">
        <p className="hr-desc" ref={descRef}>
          <span className="sr">{DESC_TEXT}</span>
          <span className="hr-type" aria-hidden="true">
            <span className="hr-type-ghost">{DESC_TEXT}</span>
            <span className="hr-type-live" ref={descLiveRef}>
              {descText}
            </span>
          </span>
        </p>
        <a
          className="hr-cta"
          data-stage={ctaStage}
          ref={ctaRef}
          href="#connect"
          onClick={(e) =>
            handleCtaClick(e as React.MouseEvent<HTMLAnchorElement>)
          }
        >
          {ctaSize ? (
            <svg
              className="hr-cta-outline"
              viewBox={`0 0 ${ctaSize.w} ${ctaSize.h}`}
              aria-hidden="true"
              focusable="false"
            >
              <rect
                x="0.75"
                y="0.75"
                width={Math.max(ctaSize.w - 1.5, 0)}
                height={Math.max(ctaSize.h - 1.5, 0)}
                rx={Math.max((ctaSize.h - 1.5) / 2, 0)}
                pathLength={1}
              />
            </svg>
          ) : null}
          <span className="hr-cta-fill" aria-hidden="true" />
          <span className="sr">{CTA_TEXT}</span>
          <span className="hr-cta-label" aria-hidden="true">
            <span className="hr-type">
              <span className="hr-type-ghost">{CTA_TEXT}</span>
              <span className="hr-type-live">{ctaText}</span>
            </span>
          </span>
        </a>
      </div>
    </section>
  );
};
