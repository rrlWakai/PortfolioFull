import { useCallback, useEffect, useRef, useState } from "react";
import { ThemeToggle } from "./components/ui/ThemeToggle";
import { SoundToggle } from "./components/ui/SoundToggle";
import { SoundGate } from "./components/ui/SoundGate";
import { FakeCursor } from "./components/ui/FakeCursor";
import { Navbar } from "./components/nav/Navbar";
import { HeroSection } from "./components/hero/Hero";
import { ProcessSection } from "./components/process/ProcessSection";
import { ServicesSection } from "./components/services/ServicesSection";
import { AboutSection } from "./components/about/AboutSection";
import { TechStackSection } from "./components/tech-stack/TechStackSection";
import { RecognitionSection } from "./components/recognition/RecognitionSection";
import { ProjectsSection } from "./components/projects/ProjectsSection";
import { GallerySection } from "./components/gallery/GallerySection";
import { ConnectSection } from "./components/connect/ConnectSection";
import { CertificationsPage } from "./components/certifications/CertificationsPage";
import { TechStackPage } from "./components/tech-stack/TechStackPage";
import { ContentPage } from "./components/pages/ContentPage";
import { getSeoRoute, getStructuredData, normalizePath, SITE_URL } from "./data/seo";
import { useReducedMotion } from "./lib/motion";

function SeoManager({ path }: { path: string }) {
  const route = getSeoRoute(path);

  useEffect(() => {
    document.title = route.title;

    const setMeta = (selector: string, attribute: "name" | "property", key: string, value: string) => {
      let tag = document.head.querySelector<HTMLMetaElement>(selector);
      if (!tag) {
        tag = document.createElement("meta");
        tag.setAttribute(attribute, key);
        document.head.appendChild(tag);
      }
      tag.content = value;
    };

    const canonicalUrl = `${SITE_URL}${route.path === "/" ? "/" : route.path}`;
    setMeta('meta[name="description"]', "name", "description", route.description);
    setMeta('meta[property="og:type"]', "property", "og:type", "website");
    setMeta('meta[property="og:title"]', "property", "og:title", route.title);
    setMeta('meta[property="og:description"]', "property", "og:description", route.description);
    setMeta('meta[property="og:url"]', "property", "og:url", canonicalUrl);
    setMeta('meta[name="twitter:card"]', "name", "twitter:card", "summary_large_image");
    setMeta('meta[name="twitter:title"]', "name", "twitter:title", route.title);
    setMeta('meta[name="twitter:description"]', "name", "twitter:description", route.description);

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    const structuredData = document.getElementById("site-structured-data");
    if (structuredData) {
      structuredData.textContent = JSON.stringify(getStructuredData(path));
    }
  }, [path, route]);

  return null;
}

type AppProps = { initialPath?: string };

export default function App({ initialPath }: AppProps) {
  const cursorRef = useRef<HTMLDivElement>(null);
  const [path, setPath] = useState(
    initialPath ?? (typeof window !== "undefined" ? window.location.pathname : "/"),
  );
  const [navigationVersion, setNavigationVersion] = useState(0);
  const currentPath = normalizePath(path);
  const isCertificationsPage = currentPath === "/certifications";
  const isTechStackPage = currentPath === "/tech-stack";
  const isHomePage = currentPath === "/";
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const handlePopState = () => {
      setPath(window.location.pathname);
      setNavigationVersion((version) => version + 1);
    };
    const handleHashChange = () => {
      setNavigationVersion((version) => version + 1);
    };
    window.addEventListener("popstate", handlePopState);
    window.addEventListener("hashchange", handleHashChange);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, []);

  const navigate = useCallback((to: string) => {
    window.history.pushState(null, "", to);
    setPath(window.location.pathname);
    setNavigationVersion((version) => version + 1);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  useEffect(() => {
    if (!isHomePage || typeof window === "undefined") return
    if (!window.location.hash) return
    const frame = window.requestAnimationFrame(() => {
      const id = decodeURIComponent(window.location.hash.slice(1))
      const target = document.getElementById(id)
      if (!target) return
      const navHeight = document.querySelector<HTMLElement>(".nb")?.getBoundingClientRect().height ?? 0
      const top = Math.max(0, window.scrollY + target.getBoundingClientRect().top - navHeight - 8)
      window.scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [isHomePage, reduceMotion, path, navigationVersion])

  return (
    <div>
      <SeoManager path={currentPath} />
      <SoundToggle />
      <ThemeToggle />
      {isCertificationsPage ? (
        <CertificationsPage onNavigateHome={() => navigate("/")} />
      ) : isTechStackPage ? (
        <TechStackPage
          onNavigateHome={() => navigate("/")}
          onNavigateSection={() => navigate("/#stack")}
          onNavigateProject={(id) => navigate(`/projects/${id}/`)}
        />
      ) : isHomePage ? (
        <>
          <SoundGate />
          <Navbar cursorRef={cursorRef} />
          <main>
            <HeroSection cursorRef={cursorRef} />
            <AboutSection />
            <TechStackSection onNavigateToTechStack={() => navigate("/tech-stack/")} />
            <RecognitionSection onNavigateToCertifications={() => navigate("/certifications/")} />
            <ServicesSection />
            <ProcessSection />
            <ProjectsSection />
            <GallerySection />
            <ConnectSection />
          </main>
          <FakeCursor cursorRef={cursorRef} className="intro-cursor hr-cursor" />
        </>
      ) : (
        <ContentPage path={currentPath} />
      )}
    </div>
  );
}
