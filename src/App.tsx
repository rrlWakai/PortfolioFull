import { useCallback, useEffect, useRef, useState } from "react";
import { ThemeToggle } from "./components/ui/ThemeToggle";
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

export default function App() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const [path, setPath] = useState(window.location.pathname);
  const currentPath = path.replace(/\/+$/, "") || "/";
  const isCertificationsPage = currentPath === "/certifications";

  useEffect(() => {
    const handlePopState = () => setPath(window.location.pathname);
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const navigate = useCallback((to: string) => {
    window.history.pushState(null, "", to);
    setPath(window.location.pathname);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  return (
    <div>
      <ThemeToggle />
      {isCertificationsPage ? (
        <CertificationsPage onNavigateHome={() => navigate("/")} />
      ) : (
        <>
          <Navbar cursorRef={cursorRef} />
          <HeroSection cursorRef={cursorRef} />
          <AboutSection />
          <TechStackSection />
          <RecognitionSection onNavigateToCertifications={() => navigate("/certifications")} />
          <ServicesSection />
          <ProcessSection />
          <ProjectsSection />
          <GallerySection />
          <ConnectSection />
          <FakeCursor cursorRef={cursorRef} className="intro-cursor hr-cursor" />
        </>
      )}
    </div>
  );
}
