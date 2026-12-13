import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type RefObject,
} from "react";
import { Menu, X } from "lucide-react";
import { CURSOR_TRANSITION } from "../ui/FakeCursor";
import {
  completeIntro,
  introHandoff,
  isIntroRunning,
  releaseIntro,
  setIntroStage,
} from "../../lib/intro";
import { useReducedMotion } from "../../lib/motion";
import * as sfx from "../../lib/sfx";
import { audioGate } from "../../lib/sfx";

type NavItem = { id: string; label: string };
type NavbarProps = { cursorRef: RefObject<HTMLDivElement | null> };

/** Real section IDs, in page order. */
export const NAV_ITEMS: NavItem[] = [
  { id: "hero", label: "Hero" },
  { id: "about", label: "About" },
  { id: "stack", label: "Tech Stack" },
  { id: "recognition", label: "Recognition" },
  { id: "services", label: "Services" },
  { id: "process", label: "Process" },
  { id: "projects", label: "Projects" },
  { id: "gallery", label: "Gallery" },
  { id: "connect", label: "Connect" },
];

const scrollToSection = (id: string) => {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const nav = document.querySelector<HTMLElement>(".nb");
  const navH = nav ? nav.getBoundingClientRect().height : 0;
  const top = Math.max(
    0,
    window.scrollY + el.getBoundingClientRect().top - navH - 8,
  );
  window.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
  try {
    history.replaceState(null, "", `#${id}`);
  } catch {
    /* ignore */
  }
};

export const Navbar = ({ cursorRef }: NavbarProps) => {
  const reduce = useReducedMotion();
  const rootRef = useRef<HTMLElement>(null);
  const linksRef = useRef<HTMLUListElement>(null);
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const liveRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const burgerLiveRef = useRef<HTMLSpanElement>(null);

  const [active, setActive] = useState("hero");
  const [open, setOpen] = useState(false);

  const go = useCallback((e: MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    setOpen(false);
    setActive(id);
    sfx.swap();
    scrollToSection(id);
  }, []);

  // Active section follows the scroll position, not the click history.
  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const atPageEnd =
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 2;
      let current = atPageEnd
        ? NAV_ITEMS[NAV_ITEMS.length - 1].id
        : NAV_ITEMS[0].id;
      if (!atPageEnd) {
        const activeLine = Math.max(
          140,
          (rootRef.current?.getBoundingClientRect().bottom ?? 0) + 24,
        );
        for (const item of NAV_ITEMS) {
          const el = document.getElementById(item.id);
          if (el && el.getBoundingClientRect().top <= activeLine) {
            current = item.id;
          }
        }
      }
      setActive((prev) => (prev === current ? prev : current));
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Mobile panel: Escape closes it and the page does not scroll behind it.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Build the background first, then write the Navbar and construct its toggle.
  useEffect(() => {
    if (reduce) {
      NAV_ITEMS.forEach((item, i) => {
        const el = liveRefs.current[i];
        if (el) el.textContent = item.label;
        el?.parentElement?.classList.add("is-typed");
        linkRefs.current[i]?.classList.add("is-typed");
      });
      if (burgerLiveRef.current) burgerLiveRef.current.textContent = "Menu";
      cursorRef.current?.classList.remove("is-down", "is-caret");
      completeIntro();
      return;
    }
    if (!isIntroRunning()) return;

    const timers = new Set<ReturnType<typeof setTimeout>>();
    const intervals = new Set<ReturnType<typeof setInterval>>();
    const pending = new Set<() => void>();
    let cancelled = false;
    let audioGateReady = false;
    let resizePending = false;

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

    const typeInto = (
      el: HTMLElement | null,
      text: string,
      step: number,
      onCharacter?: (element: HTMLElement) => void,
    ) =>
      new Promise<void>((resolve) => {
        if (!el) {
          resolve();
          return;
        }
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
          el.textContent = text.slice(0, i);
          sfx.key();
          onCharacter?.(el);
          if (i >= text.length) {
            finish();
          }
        }, step);
        intervals.add(id);
        pending.add(finish);
      });

    const positionCaret = (el: HTMLElement | null) => {
      const cursor = cursorRef.current;
      if (!el || !cursor) return;
      const node = el.firstChild;
      let rect = el.getBoundingClientRect();
      if (node?.nodeType === Node.TEXT_NODE) {
        const range = document.createRange();
        const end = node.textContent?.length ?? 0;
        range.setStart(node, end);
        range.setEnd(node, end);
        const textRect = range.getBoundingClientRect();
        if (textRect.height > 0) rect = textRect;
      }
      cursor.style.setProperty(
        "--caret-h",
        `${Math.max(rect.height * 0.84, 10)}px`,
      );
      cursor.style.transform = `translate(${rect.right}px,${rect.top + rect.height * 0.1}px)`;
    };

    // A resize invalidates the measured area, so finish the intro honestly.
    const finishNow = () => {
      if (cancelled) return;
      if (!audioGateReady) {
        resizePending = true;
        return;
      }
      resizePending = false;
      cancelled = true;
      window.removeEventListener("resize", finishNow);
      pending.forEach((finish) => finish());
      NAV_ITEMS.forEach((item, i) => {
        const el = liveRefs.current[i];
        if (el) el.textContent = item.label;
        el?.parentElement?.classList.add("is-typed");
        el?.parentElement?.classList.remove("is-typing");
        linkRefs.current[i]?.classList.add("is-typed");
        linkRefs.current[i]?.classList.remove("hit");
      });
      if (burgerLiveRef.current) burgerLiveRef.current.textContent = "Menu";
      const cursor = cursorRef.current;
      cursor?.classList.remove("is-down", "is-caret");
      if (
        cursor &&
        window.matchMedia("(min-width: 901px) and (pointer: fine)").matches
      ) {
        introHandoff.x = window.innerWidth * 0.72;
        introHandoff.y = Math.max(110, window.innerHeight * 0.28);
        cursor.style.transition = "none";
        cursor.style.transform = `translate(${introHandoff.x}px,${introHandoff.y}px)`;
        cursor.style.opacity = "1";
      } else if (cursor) {
        cursor.style.opacity = "0";
      }
      setIntroStage("handoff");
      releaseIntro();
    };

    const root = rootRef.current;
    const links = linksRef.current;
    const cursor = cursorRef.current;
    const themeToggle = document.querySelector<HTMLButtonElement>(".theme");
    const cinematic =
      !!root &&
      !!links &&
      !!cursor &&
      !!themeToggle &&
      window.matchMedia("(min-width: 901px) and (pointer: fine)").matches;
    window.addEventListener("resize", finishNow);

    // Start empty only when the animation will really run. If it fails, the
    // labels that React rendered stay visible.
    if (cinematic) {
      NAV_ITEMS.forEach((_, i) => {
        const el = liveRefs.current[i];
        if (el) el.textContent = "";
      });
    }
    if (!cinematic && burgerLiveRef.current) burgerLiveRef.current.textContent = "";

    const run = async () => {
      try {
        await audioGate;
        if (cancelled) return;
        audioGateReady = true;
        if (resizePending) {
          finishNow();
          return;
        }
        await wait(250);
        if (cancelled) return;
        setIntroStage("background");
        sfx.build();
        if (cinematic && cursor) {
          cursor.style.transition = "none";
          cursor.style.transform = `translate(${window.innerWidth + 24}px,${window.innerHeight * 0.32}px)`;
          cursor.style.opacity = "1";
          void cursor.offsetWidth;
          cursor.style.transition = CURSOR_TRANSITION;
          await wait(60);
          if (cancelled) return;
          cursor.style.transform = `translate(${window.innerWidth * 0.24}px,${window.innerHeight * 0.34}px)`;
          await wait(900);
          if (cancelled) return;
        } else {
          await wait(1000);
          if (cancelled) return;
        }

        setIntroStage("navbar-writing");
        if (!cinematic) {
          await typeInto(burgerLiveRef.current, "Menu", 42);
          if (cancelled) return;
        } else if (root && links && cursor && themeToggle) {
          const moveTransition =
            "transform .42s cubic-bezier(.22,1,.36,1), opacity .45s ease";
          cursor.style.transition = moveTransition;
          for (let i = 0; i < NAV_ITEMS.length; i += 1) {
            if (cancelled) return;
            const link = linkRefs.current[i];
            if (link) {
              const rect = link.getBoundingClientRect();
              cursor.style.transition = moveTransition;
              cursor.style.transform = `translate(${rect.left}px,${rect.top + 2}px)`;
              link.classList.add("hit");
              const timer = setTimeout(() => link.classList.remove("hit"), 420);
              timers.add(timer);
            }
            await wait(260);
            if (cancelled) return;
            const typeBox = liveRefs.current[i]?.parentElement;
            typeBox?.classList.add("is-typing");
            cursor.classList.add("is-caret");
            cursor.style.transition = "opacity .2s ease";
            await typeInto(liveRefs.current[i], NAV_ITEMS[i].label, 18, (el) =>
              positionCaret(el),
            );
            if (cancelled) return;
            cursor.classList.remove("is-caret");
            typeBox?.classList.remove("is-typing");
            typeBox?.classList.add("is-typed");
            link?.classList.add("is-typed");
          }
          if (cancelled) return;

          const toggleRect = themeToggle.getBoundingClientRect();
          cursor.style.transition = moveTransition;
          cursor.style.transform = `translate(${toggleRect.left + 4}px,${toggleRect.top + toggleRect.height / 2}px)`;
          await wait(480);
          if (cancelled) return;
        }

        setIntroStage("toggle");
        if (cinematic && cursor) {
          cursor.classList.add("is-down");
          sfx.click();
          await wait(100);
          if (cancelled) return;
          cursor.classList.remove("is-down");
          await wait(520);
          if (cancelled) return;
          introHandoff.x = window.innerWidth * 0.72;
          introHandoff.y = Math.max(110, window.innerHeight * 0.28);
          cursor.style.transform = `translate(${introHandoff.x}px,${introHandoff.y}px)`;
          await wait(500);
          if (cancelled) return;
        } else {
          await wait(600);
          if (cancelled) return;
        }
        setIntroStage("handoff");
      } catch (error) {
        console.error(
          "Intro Navbar construction failed; continuing with completed controls.",
          error,
        );
        NAV_ITEMS.forEach((item, i) => {
          const el = liveRefs.current[i];
          if (el) el.textContent = item.label;
          el?.parentElement?.classList.add("is-typed");
          el?.parentElement?.classList.remove("is-typing");
          linkRefs.current[i]?.classList.add("is-typed");
        });
        if (burgerLiveRef.current) burgerLiveRef.current.textContent = "Menu";
        cursorRef.current?.classList.remove("is-down", "is-caret");
        setIntroStage("toggle");
        setIntroStage("handoff");
      } finally {
        if (!cancelled) {
          window.removeEventListener("resize", finishNow);
          releaseIntro();
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
      window.removeEventListener("resize", finishNow);
      timers.forEach(clearTimeout);
      intervals.forEach(clearInterval);
      timers.clear();
      intervals.clear();
    };
  }, [reduce]);

  return (
    <>
      <header className="nb" ref={rootRef}>
        <div className="nb-in">
          <nav aria-label="Primary navigation">
            <ul className="nb-links" ref={linksRef}>
              {NAV_ITEMS.map((item, i) => (
                <li key={item.id}>
                  <a
                    className={`nb-link${active === item.id ? " is-active" : ""}`}
                    href={`#${item.id}`}
                    ref={(el) => {
                      linkRefs.current[i] = el;
                    }}
                    aria-current={active === item.id ? "location" : undefined}
                    onClick={(e) => go(e, item.id)}
                  >
                    <span className="sr">{item.label}</span>
                    <span className="nb-type" aria-hidden="true">
                      <span className="nb-ghost">{item.label}</span>
                      <span
                        className="nb-live"
                        ref={(el) => {
                          liveRefs.current[i] = el;
                        }}
                      >
                        {item.label}
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <button
            className="nb-burger"
            type="button"
            aria-expanded={open}
            aria-controls="site-nav-panel"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? (
              <X size={18} strokeWidth={1.75} />
            ) : (
              <Menu size={18} strokeWidth={1.75} />
            )}
            <span className="nb-burger-label" ref={burgerLiveRef}>
              Menu
            </span>
          </button>
        </div>

      </header>

      <nav
        className={`nb-panel${open ? " is-open" : ""}`}
        id="site-nav-panel"
        aria-label="Mobile navigation"
      >
        <ul>
          {NAV_ITEMS.map((item) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                aria-current={active === item.id ? "location" : undefined}
                onClick={(e) => go(e, item.id)}
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
};
