"use client";

import { ArrowDown, BookOpenCheck, FlaskConical, Gauge, Map } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

export interface LessonStudySection {
  readonly id: string;
  readonly label: string;
}

interface LessonStudyNavigatorProps {
  readonly sections: readonly LessonStudySection[];
  readonly track: string;
  readonly modulePosition: string;
  readonly lessonPosition: string;
  readonly lab?: { readonly href: string; readonly label: string } | undefined;
}

export function LessonStudyNavigator({ sections, track, modulePosition, lessonPosition, lab }: LessonStudyNavigatorProps) {
  const [activeId, setActiveId] = useState(sections[0]?.id ?? "overview");
  const [readingProgress, setReadingProgress] = useState(0);
  const activeLabel = useMemo(
    () => sections.find((section) => section.id === activeId)?.label ?? sections[0]?.label,
    [activeId, sections]
  );

  useEffect(() => {
    const scrollRoot = document.querySelector<HTMLElement>(".workspace-main");
    if (!scrollRoot) return;

    const update = () => {
      const rootTop = scrollRoot.getBoundingClientRect().top;
      let nextId = sections[0]?.id ?? "overview";
      for (const section of sections) {
        const element = document.getElementById(section.id);
        if (element && element.getBoundingClientRect().top - rootTop <= 190) nextId = section.id;
      }

      const distance = scrollRoot.scrollHeight - scrollRoot.clientHeight;
      setActiveId(nextId);
      setReadingProgress(distance > 0 ? Math.min(100, Math.max(0, (scrollRoot.scrollTop / distance) * 100)) : 100);
    };

    update();
    scrollRoot.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      scrollRoot.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [sections]);

  return (
    <aside className="course-lesson-outline course-study-navigator" aria-label="Mapa da aula">
      <header>
        <span><Map size={11} /> MAPA DA AULA</span>
        <strong>{Math.round(readingProgress)}%</strong>
      </header>
      <div className="course-study-progress" aria-label={`${Math.round(readingProgress)}% da leitura percorrida`}>
        <i style={{ transform: `scaleX(${readingProgress / 100})` }} />
      </div>
      <nav>
        {sections.map((section, index) => (
          <a href={`#${section.id}`} data-active={section.id === activeId} aria-current={section.id === activeId ? "location" : undefined} key={section.id}>
            <small>{String(index + 1).padStart(2, "0")}</small>
            <span>{section.label}</span>
          </a>
        ))}
      </nav>
      <div className="course-study-position">
        <small>TRILHA</small><strong>{track}</strong>
        <small>MÓDULO</small><strong>{modulePosition}</strong>
        <small>AULA</small><strong>{lessonPosition}</strong>
      </div>
      <p><Gauge size={11} /><span>Agora: <strong>{activeLabel}</strong></span></p>
      <div className="course-study-actions">
        <a href="#practice"><BookOpenCheck size={12} /> Ir à prática <ArrowDown size={11} /></a>
        {lab ? <Link href={lab.href}><FlaskConical size={12} /> Abrir {lab.label}</Link> : null}
      </div>
    </aside>
  );
}
