import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import { motion } from "framer-motion";
import { gsap } from "gsap";
import { CursorArrow } from "../ui/FakeCursor";
import { projects, type Project } from "../../data/projects";
import { useReducedMotion } from "../../lib/motion";
import * as sfx from "../../lib/sfx";

type DeviceMode = "laptop" | "tablet" | "phone";
type DeviceConfig = {
  virtualWidth: number;
  maxWidth: number;
  widthRatio: number;
  aspectRatio: number;
  padding: number;
  frameRadius: string;
  screenRadius: string;
  clipPath: string;
};

const DEVICE_CONFIG: Record<DeviceMode, DeviceConfig> = {
  laptop: {
    virtualWidth: 1280,
    maxWidth: 980,
    widthRatio: 1,
    aspectRatio: 16 / 10,
    padding: 10,
    frameRadius: "18px 18px 3px 3px",
    screenRadius: "8px 8px 0px 0px",
    clipPath: "inset(0px round 8px 8px 0px 0px)",
  },
  tablet: {
    virtualWidth: 834,
    maxWidth: 460,
    widthRatio: 1,
    aspectRatio: 3 / 4,
    padding: 14,
    frameRadius: "34px 34px 34px 34px",
    screenRadius: "20px 20px 20px 20px",
    clipPath: "inset(0px round 20px 20px 20px 20px)",
  },
  phone: {
    virtualWidth: 390,
    maxWidth: 290,
    widthRatio: 0.82,
    aspectRatio: 9 / 19.5,
    padding: 9,
    frameRadius: "46px 46px 46px 46px",
    screenRadius: "37px 37px 37px 37px",
    clipPath: "inset(0px round 37px 37px 37px 37px)",
  },
};

const DEVICE_EASE = [0.65, 0, 0.25, 1] as const;

function useDeviceMode(containerRef: RefObject<HTMLElement | null>) {
  const [mode, setMode] = useState<DeviceMode>("laptop");
  const [containerWidth, setContainerWidth] = useState(0);
  const [isTouch, setIsTouch] = useState(false);

  useEffect(() => {
    const tabletQuery = window.matchMedia("(min-width: 640px) and (max-width: 1023px)");
    const phoneQuery = window.matchMedia("(max-width: 639px)");
    const touchQuery = window.matchMedia("(hover: none), (pointer: coarse)");
    const updateMode = () => {
      setMode(phoneQuery.matches ? "phone" : tabletQuery.matches ? "tablet" : "laptop");
      setIsTouch(touchQuery.matches);
    };
    updateMode();
    tabletQuery.addEventListener("change", updateMode);
    phoneQuery.addEventListener("change", updateMode);
    touchQuery.addEventListener("change", updateMode);

    const container = containerRef.current;
    if (!container) {
      return () => {
        tabletQuery.removeEventListener("change", updateMode);
        phoneQuery.removeEventListener("change", updateMode);
        touchQuery.removeEventListener("change", updateMode);
      };
    }

    const observer = new ResizeObserver((entries) => {
      setContainerWidth(entries[0]?.contentRect.width ?? 0);
    });
    observer.observe(container);
    return () => {
      observer.disconnect();
      tabletQuery.removeEventListener("change", updateMode);
      phoneQuery.removeEventListener("change", updateMode);
      touchQuery.removeEventListener("change", updateMode);
    };
  }, [containerRef]);

  return { mode, isTouch, containerWidth };
}

function projectDomain(project: Project) {
  return new URL(project.liveUrl).hostname;
}

function ProjectTabs({
  current,
  mode,
  onSelect,
  onKeyDown,
  buttonRefs,
}: {
  current: number;
  mode: DeviceMode;
  onSelect: (index: number) => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
  buttonRefs: RefObject<HTMLButtonElement[]>;
}) {
  return (
    <div
      className={`pj-tabs${mode === "phone" ? " pj-tabs-outside" : ""}`}
      role="tablist"
      aria-label="Projects"
    >
      {projects.map((project, index) => (
        <button
          key={project.id}
          type="button"
          role="tab"
          ref={(element) => {
            if (element) buttonRefs.current[index] = element;
          }}
          onClick={() => onSelect(index)}
          onKeyDown={onKeyDown}
          aria-selected={index === current}
          aria-controls="pj-project-panel"
          id={`pj-tab-${project.id}`}
          tabIndex={index === current ? 0 : -1}
        >
          {project.name}
        </button>
      ))}
    </div>
  );
}

function ScaledPreview({
  project,
  mode,
  isTouch,
  touchEnabled,
  onEnableTouch,
  viewRef,
}: {
  project: Project;
  mode: DeviceMode;
  isTouch: boolean;
  touchEnabled: boolean;
  onEnableTouch: () => void;
  viewRef: RefObject<HTMLDivElement | null>;
}) {
  const [viewSize, setViewSize] = useState({ width: 0, height: 0 });
  const [iframeFailed, setIframeFailed] = useState(false);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  const pointerStartRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const pointerMovedRef = useRef(false);
  const config = DEVICE_CONFIG[mode];

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const observer = new ResizeObserver(([entry]) => {
      setViewSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      });
    });
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setIframeFailed(false);
    setIframeLoaded(false);
  }, [project.liveUrl]);

  const scale = viewSize.width > 0 ? viewSize.width / config.virtualWidth : 1;
  const iframeHeight = viewSize.height > 0 ? viewSize.height / scale : 0;
  const fallback = !project.embedAllowed || iframeFailed;

  const handlePointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    pointerStartRef.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
    };
    pointerMovedRef.current = false;
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const start = pointerStartRef.current;
    if (!start || start.id !== event.pointerId) return;
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) {
      pointerMovedRef.current = true;
    }
  };

  const handlePointerCancel = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (pointerStartRef.current?.id !== event.pointerId) return;
    pointerStartRef.current = null;
    pointerMovedRef.current = true;
  };

  const handleShieldClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    const wasSwipe = event.detail > 0 && pointerMovedRef.current;
    pointerStartRef.current = null;
    pointerMovedRef.current = false;
    if (!wasSwipe) onEnableTouch();
  };

  return (
    <div
      className={`pj-view${mode === "phone" ? " pj-view-phone" : ""}`}
      id="pj-project-panel"
      ref={(element) => {
        viewportRef.current = element;
        viewRef.current = element;
      }}
      role="tabpanel"
      tabIndex={0}
      aria-labelledby={`pj-tab-${project.id}`}
      aria-label={`${project.name} project preview`}
    >
      {fallback ? (
        <div className="pj-live-fallback" role="status">
          <p>Live website preview unavailable</p>
          <h4>{project.name}</h4>
          <a href={project.liveUrl} target="_blank" rel="noopener noreferrer">
            Open Live Website
          </a>
        </div>
      ) : (
        <>
          <div className={`pj-live-wrap${iframeLoaded ? " is-loaded" : ""}`}>
            <iframe
              src={project.liveUrl}
              title={`${project.name} live website preview`}
              loading="lazy"
              className="pj-live-frame"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              tabIndex={isTouch && !touchEnabled ? -1 : 0}
              style={{
                width: config.virtualWidth,
                height: iframeHeight,
                transform: `scale(${scale})`,
              }}
              onLoad={() => setIframeLoaded(true)}
              onError={() => setIframeFailed(true)}
            />
            {!iframeLoaded && (
              <div className="pj-live-loading" aria-live="polite">
                Loading {project.name}
              </div>
            )}
          </div>
          {isTouch && !touchEnabled && (
            <button
              type="button"
              className="pj-touch-shield"
              aria-label="Interact with website preview"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerCancel={handlePointerCancel}
              onClick={handleShieldClick}
            />
          )}
        </>
      )}
    </div>
  );
}

export const ProjectsSection = () => {
  const [current, setCurrent] = useState(0);
  const [typedUrl, setTypedUrl] = useState("");
  const [progressWidth, setProgressWidth] = useState(0);
  const [progressOpacity, setProgressOpacity] = useState(0);
  const [viewOpacity, setViewOpacity] = useState(0);
  const [viewIn, setViewIn] = useState(false);
  const [touchEnabled, setTouchEnabled] = useState(false);
  const reduceMotion = useReducedMotion();

  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const progRef = useRef<HTMLDivElement>(null);
  const curRef = useRef<HTMLDivElement>(null);
  const btnsRef = useRef<HTMLButtonElement[]>([]);
  const modeRef = useRef<DeviceMode>("laptop");
  const currentRef = useRef(0);
  const autoDemoRef = useRef(true);
  const startedRef = useRef(false);
  const { mode, isTouch, containerWidth } = useDeviceMode(stageRef);
  const config = DEVICE_CONFIG[mode];

  modeRef.current = mode;
  currentRef.current = current;
  const clearTimer = (timerRef: { current: ReturnType<typeof setTimeout> | undefined }) => {
    if (timerRef.current !== undefined) {
      clearTimeout(timerRef.current);
      timerRef.current = undefined;
    }
  };
  const typerRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const demoTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const swapTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const progressTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const startTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cursorClickTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const animationFrameRef = useRef<number | undefined>(undefined);
  const gsapContextRef = useRef<gsap.Context | null>(null);

  const stopAutoDemo = useCallback(() => {
    autoDemoRef.current = false;
    clearTimer(demoTimerRef);
    clearTimer(cursorClickTimerRef);
    if (curRef.current) curRef.current.style.opacity = "0";
  }, []);

  const setTab = useCallback(
    (index: number) => {
      const nextIndex = (index + projects.length) % projects.length;
      const project = projects[nextIndex];
      setCurrent(nextIndex);
      sfx.swap();
      setTouchEnabled(false);

      if (typerRef.current !== undefined) clearInterval(typerRef.current);
      const modeForUrl = modeRef.current;
      const text = modeForUrl === "phone" ? projectDomain(project) : project.address;
      if (reduceMotion) {
        setTypedUrl(text);
      } else {
        setTypedUrl("");
        let character = 0;
        typerRef.current = setInterval(() => {
          character += 1;
          setTypedUrl(text.slice(0, character));
          sfx.tick();
          if (character >= text.length && typerRef.current !== undefined) {
            clearInterval(typerRef.current);
            typerRef.current = undefined;
          }
        }, 24);
      }

      setProgressWidth(0);
      setProgressOpacity(1);
      progRef.current?.style.setProperty("transition", "none");
      progRef.current?.style.setProperty("width", "0");
      if (animationFrameRef.current !== undefined) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      animationFrameRef.current = requestAnimationFrame(() => {
        animationFrameRef.current = requestAnimationFrame(() => {
          progRef.current?.style.setProperty(
            "transition",
            "width .75s cubic-bezier(.3,.7,.2,1)",
          );
          setProgressWidth(100);
          clearTimer(progressTimerRef);
          progressTimerRef.current = setTimeout(() => setProgressOpacity(0), 850);
        });
      });

      setViewIn(false);
      setViewOpacity(reduceMotion ? 1 : 0);
      clearTimer(swapTimerRef);
      swapTimerRef.current = setTimeout(
        () => {
          viewRef.current?.scrollTo(0, 0);
          setViewIn(true);
          setViewOpacity(1);
          swapTimerRef.current = undefined;
        },
        reduceMotion ? 0 : 350,
      );
    },
    [reduceMotion],
  );

  useEffect(() => {
    if (typerRef.current !== undefined) clearInterval(typerRef.current);
    const projectForMode = projects[currentRef.current];
    const text = mode === "phone" ? projectDomain(projectForMode) : projectForMode.address;
    if (reduceMotion) {
      setTypedUrl(text);
      return;
    }
    setTypedUrl("");
    let character = 0;
    typerRef.current = setInterval(() => {
      character += 1;
      setTypedUrl(text.slice(0, character));
      sfx.tick();
      if (character >= text.length && typerRef.current !== undefined) {
        clearInterval(typerRef.current);
        typerRef.current = undefined;
      }
    }, 24);
    return () => {
      if (typerRef.current !== undefined) clearInterval(typerRef.current);
      typerRef.current = undefined;
    };
  }, [mode, reduceMotion]);

  const selectTab = useCallback(
    (index: number) => {
      stopAutoDemo();
      setTab(index);
    },
    [setTab, stopAutoDemo],
  );

  const moveCursor = useCallback((element: HTMLElement) => {
    if (!curRef.current || !frameRef.current) return;
    const screen = frameRef.current.getBoundingClientRect();
    const rect = element.getBoundingClientRect();
    curRef.current.style.transform = `translate(${rect.left - screen.left + rect.width * 0.55}px,${rect.top - screen.top + rect.height * 0.55}px)`;
  }, []);

  const demo = useCallback(() => {
    if (!autoDemoRef.current) return;
    const order = [0, 1, 2, 0];
    let stepIndex = 0;

    if (curRef.current && frameRef.current && modeRef.current === "laptop") {
      const bounds = frameRef.current.getBoundingClientRect();
      curRef.current.style.transition = "none";
      curRef.current.style.transform = `translate(${bounds.width * 0.6}px,${bounds.height * 0.7}px)`;
      void curRef.current.offsetWidth;
      curRef.current.style.transition = "";
      curRef.current.style.opacity = "1";
    }

    const step = () => {
      if (!autoDemoRef.current) return;
      const button = btnsRef.current[order[stepIndex]];
      if (button && modeRef.current === "laptop") moveCursor(button);
      demoTimerRef.current = setTimeout(() => {
        demoTimerRef.current = undefined;
        if (!autoDemoRef.current) return;
        if (curRef.current && modeRef.current === "laptop") {
          curRef.current.classList.add("k");
          sfx.click();
          clearTimer(cursorClickTimerRef);
          cursorClickTimerRef.current = setTimeout(() => {
            curRef.current?.classList.remove("k");
            cursorClickTimerRef.current = undefined;
          }, 160);
        }
        setTab(order[stepIndex]);
        stepIndex += 1;
        if (stepIndex < order.length) {
          demoTimerRef.current = setTimeout(step, 3600);
        } else {
          demoTimerRef.current = setTimeout(() => {
            if (curRef.current) curRef.current.style.opacity = "0";
            demoTimerRef.current = undefined;
          }, 1800);
        }
      }, 1100);
    };

    step();
  }, [moveCursor, setTab]);

  const start = useCallback(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    const frame = frameRef.current;
    const stage = stageRef.current;
    if (frame && stage) {
      const startMode = modeRef.current;
      const context = gsap.context(() => {
        if (reduceMotion) {
          gsap.set(frame, { autoAlpha: 1, y: 0, rotateX: 0 });
        } else if (startMode === "laptop") {
          gsap.set(frame, {
            autoAlpha: 0,
            y: 0,
            rotateX: 86,
            transformOrigin: "50% 100%",
          });
          gsap.to(frame, {
            autoAlpha: 1,
            rotateX: 0,
            duration: 1.8,
            ease: "power2.out",
          });
        } else {
          gsap.fromTo(
            frame,
            { autoAlpha: 0, y: 22 },
            { autoAlpha: 1, y: 0, duration: 0.72, ease: "power2.out" },
          );
        }
      }, stage);
      gsapContextRef.current = context;
    }

    setTab(0);
    if (!reduceMotion) {
      startTimerRef.current = setTimeout(() => {
        startTimerRef.current = undefined;
        if (autoDemoRef.current) demo();
      }, modeRef.current === "laptop" ? 2600 : 900);
    } else {
      autoDemoRef.current = false;
    }
  }, [demo, reduceMotion, setTab]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          start();
        } else {
          setTouchEnabled(false);
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(stage);
    return () => observer.disconnect();
  }, [start]);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const events = ["pointerenter", "pointerdown", "focusin", "touchstart", "wheel"];
    const stopDemo = () => stopAutoDemo();
    events.forEach((event) => frame.addEventListener(event, stopDemo, { passive: true }));
    return () => {
      events.forEach((event) => frame.removeEventListener(event, stopDemo));
    };
  }, [stopAutoDemo]);

  useEffect(
    () => () => {
      if (typerRef.current !== undefined) clearInterval(typerRef.current);
      clearTimer(demoTimerRef);
      clearTimer(swapTimerRef);
      clearTimer(progressTimerRef);
      clearTimer(startTimerRef);
      clearTimer(cursorClickTimerRef);
      if (animationFrameRef.current !== undefined) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      gsapContextRef.current?.revert();
    },
    [],
  );

  const project = projects[current];
  const availableWidth = Math.max(0, containerWidth);
  const width = Math.min(config.maxWidth, availableWidth * config.widthRatio);
  const height = width / config.aspectRatio;

  useEffect(() => {
    if (!isTouch) setTouchEnabled(false);
  }, [isTouch]);

  useEffect(() => {
    if (!isTouch || !touchEnabled) return;
    const onOutsidePointerDown = (event: PointerEvent) => {
      const frame = frameRef.current;
      if (frame && event.target instanceof Node && !frame.contains(event.target)) {
        setTouchEnabled(false);
      }
    };
    document.addEventListener("pointerdown", onOutsidePointerDown, true);
    return () => {
      document.removeEventListener("pointerdown", onOutsidePointerDown, true);
    };
  }, [isTouch, touchEnabled]);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const direction = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!direction) return;
    event.preventDefault();
    const focusedIndex = btnsRef.current.indexOf(event.currentTarget);
    const baseIndex = focusedIndex >= 0 ? focusedIndex : currentRef.current;
    const next = (baseIndex + direction + projects.length) % projects.length;
    selectTab(next);
    btnsRef.current[next]?.focus();
  };

  return (
    <section className="wrap pj" id="projects">
      <header>
        <h2>Projects</h2>
        <p>
          Three live web projects. Explore each website directly inside the
          interactive browser.
        </p>
      </header>
      <div className={`pj-stage pj-stage-${mode}`} ref={stageRef}>
        <div className={`pj-device-column pj-device-column-${mode}`}>
          <motion.div
            className={`pj-device-frame pj-device-frame-${mode}`}
            key="device-frame"
            ref={frameRef}
            animate={{
              width: `${width}px`,
              height: `${height}px`,
              padding: `${config.padding}px`,
              borderRadius: config.frameRadius,
            }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : { duration: 0.9, ease: DEVICE_EASE }
            }
          >
            {mode === "phone" && (
              <ProjectTabs
                key="phone-tabs"
                current={current}
                mode={mode}
                onSelect={selectTab}
                onKeyDown={onKeyDown}
                buttonRefs={btnsRef}
              />
            )}
            <motion.div
              className={`pj-screen pj-screen-${mode}`}
              key="device-screen"
              animate={{
                borderRadius: config.screenRadius,
                clipPath: config.clipPath,
              }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { duration: 0.9, ease: DEVICE_EASE }
              }
            >
              <div className="pj-notch" key="device-notch" aria-hidden="true">
                <i />
              </div>
              {mode !== "phone" && (
                <ProjectTabs
                  key="screen-tabs"
                  current={current}
                  mode={mode}
                  onSelect={selectTab}
                  onKeyDown={onKeyDown}
                  buttonRefs={btnsRef}
                />
              )}
              <div
                className={`pj-bar${mode === "phone" ? " pj-bar-phone" : ""}`}
                key="device-bar"
              >
                <div className="pj-url" aria-label="Project website address">
                  {typedUrl}
                </div>
                <div
                  className="pj-prog"
                  ref={progRef}
                  style={{
                    width: `${progressWidth}%`,
                    opacity: progressOpacity,
                  }}
                />
              </div>
              <div
                className={`pj-view-transition${viewIn ? " in" : ""}`}
                style={{ opacity: viewOpacity }}
                key="device-view"
              >
                <ScaledPreview
                  project={project}
                  mode={mode}
                  isTouch={isTouch}
                  touchEnabled={touchEnabled}
                  onEnableTouch={() => {
                    stopAutoDemo();
                    setTouchEnabled(true);
                  }}
                  viewRef={viewRef}
                />
              </div>
              {mode === "laptop" && (
                <div className="pj-cur" ref={curRef} aria-hidden="true" key="device-cursor">
                  <CursorArrow />
                </div>
              )}
            </motion.div>
          </motion.div>
          <motion.div
            className="pj-deck"
            animate={{
              opacity: mode === "laptop" ? 1 : 0,
              height: mode === "laptop" ? 16 : 0,
            }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.45 }}
            aria-hidden="true"
          />
        </div>
        <div className="pj-info" aria-live="polite">
          <div>
            <h3>{project.name}</h3>
            <p>{project.description}</p>
          </div>
          <div>
            <ul>
              {project.stack.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <a href={project.liveUrl} target="_blank" rel="noopener noreferrer">
              Open live site
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
