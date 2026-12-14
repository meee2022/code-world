import { usePages } from "../hub/pages";
import {
  ArrowLeft,
  ArrowUpLeft,
  Monitor,
  Smartphone,
  PenTool,
  Presentation,
  Clapperboard,
  Mail,
  Code2,
  BookOpen,
  Layers3,
  LayoutGrid,
  MessagesSquare,
  ShieldCheck,
  Package,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { createContext, useContext } from "react";
import type { AgencyProject } from "../../shared/projects";

export const ProjectActions = createContext<
  ((project: AgencyProject) => React.ReactNode) | null
>(null);

export function ServiceIcon({ name }: { name: string }) {
  const Icon =
    {
      web: Monitor,
      app: Smartphone,
      brand: PenTool,
      slides: Presentation,
      video: Clapperboard,
      invite: Mail,
      sys: Code2,
      research: BookOpen,
    }[name] ?? Monitor;
  return <Icon size={25} strokeWidth={1.5} aria-hidden="true" />;
}
function PageMark() {
  const { pathname } = useLocation();
  const Mark =
    (
      {
        "/services": Layers3,
        "/packages": Package,
        "/portfolio": LayoutGrid,
        "/about": Code2,
        "/contact": MessagesSquare,
      } as Record<string, typeof Code2>
    )[pathname] ?? ShieldCheck;
  return (
    <svg
      className="page-mark"
      viewBox="0 0 500 240"
      fill="none"
      aria-hidden="true"
    >
      {[0, 1].map((side) => (
        <g
          key={side}
          transform={side ? "translate(500 0) scale(-1 1)" : undefined}
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i} transform={`translate(0 ${i * 20})`}>
              <path
                d="M0 8 H85 L157 80 H204"
                stroke="currentColor"
                opacity=".3"
              />
              <circle
                cx={104 + i * 10}
                cy={27 + i * 10}
                r="3"
                fill="currentColor"
              />
            </g>
          ))}
        </g>
      ))}
      {[0, 1, 2].map((i) => (
        <rect
          key={i}
          x="190"
          y="60"
          width="120"
          height="120"
          rx="24"
          transform={`translate(0 ${12 - i * 12}) rotate(45 250 120)`}
          fill={i === 2 ? "var(--maroon)" : "var(--wine-shadow)"}
          stroke="currentColor"
          strokeOpacity={i === 2 ? 1 : 0.55}
        />
      ))}
      <Mark x="215" y="73" width="70" height="70" strokeWidth={1.2} />
    </svg>
  );
}
export function PageIntro({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="page-intro">
      <PageMark />
      <h1>{title}</h1>
      <p>{children}</p>
    </div>
  );
}
export function ProjectTile({
  project,
  large = false,
  headingLevel = "h3",
}: {
  project: AgencyProject;
  large?: boolean;
  headingLevel?: "h2" | "h3";
}) {
  const Heading = headingLevel;
  const actions = useContext(ProjectActions);
  return (
    <article className={`project-tile ${large ? "project-tile-large" : ""}`}>
      <div
        className={`project-image ${project.phone ? "project-image-phone" : ""}`}
      >
        {project.imageUrl ? (
          <img
            src={project.imageUrl}
            alt={`واجهة ${project.titleAr}`}
            loading="lazy"
            decoding="async"
            width={1200}
            height={800}
          />
        ) : (
          <div className="project-image-empty">
            <ServiceIcon name="web" />
            <span>{project.titleAr}</span>
          </div>
        )}
      </div>
      <div className="project-caption">
        <span className="project-category">{project.category}</span>
        <Heading className="project-title">
          <Link to={`/portfolio/${project.slug || project._id}`}>
            <bdi>{project.titleAr.split(" — ")[0]}</bdi>
          </Link>
        </Heading>
        <span className="project-open" aria-hidden="true">
          <ArrowUpLeft size={22} strokeWidth={1.4} aria-hidden="true" />
        </span>
        <p>{project.descriptionAr}</p>
      </div>
      {actions?.(project)}
    </article>
  );
}
export function ProjectSkeletons({ selected = false }: { selected?: boolean }) {
  return (
    <div
      className={selected ? "selected-grid" : "project-grid portfolio-grid"}
      role="status"
    >
      <div
        className={
          selected ? "skeleton-project project-tile-large" : "skeleton-project"
        }
      />
      <div className="skeleton-project" />
      {selected && <div className="skeleton-project" />}
      <span className="sr-only">جارٍ تحميل الأعمال…</span>
    </div>
  );
}
/** Brand signature: thin gold arcs, repeated on dark sections. */
export function GoldCurves({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`gold-curves ${className}`}
      viewBox="0 0 600 220"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      {[0, 14, 28, 42].map((o) => (
        <path
          key={o}
          d={`M0 ${200 - o} C 160 ${60 - o}, 380 ${40 - o}, 600 ${110 - o}`}
          stroke="currentColor"
          strokeWidth="1.2"
        />
      ))}
    </svg>
  );
}

/** Laptop with an optional phone overlapping it; images are real project screens. */
export function DeviceStage({
  laptop,
  phone,
  label,
  priority = false,
}: {
  laptop: string;
  phone?: string;
  label: string;
  priority?: boolean;
}) {
  return (
    <div className="device-stage">
      <div className="device-laptop">
        <div className="device-screen">
          <img
            src={laptop}
            alt={`واجهة ${label} على الكمبيوتر`}
            width={1366}
            height={850}
            // React 18 only passes the lowercase attribute through.
            {...(priority ? ({ fetchpriority: "high" } as object) : {})}
            loading={priority ? undefined : "lazy"}
          />
        </div>
        <div className="device-base" />
      </div>
      {phone && (
        <div className="device-phone">
          <img
            src={phone}
            alt={`واجهة ${label} على الجوال`}
            width={540}
            height={1099}
            loading={priority ? undefined : "lazy"}
          />
        </div>
      )}
    </div>
  );
}

export function StudioCta() {
  const pages = usePages();
  return (
    <section className="studio-cta">
      <GoldCurves className="cta-curves" />
      <div className="container cta-inner">
        <div>
          <h2>{pages.common.cta[1]}</h2>
          <p>{pages.common.body[1]}</p>
        </div>
        <Link className="button button-cream" to="/contact">
          {pages.common.button[1]} <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <img
          src="/cw-globe-ondark.svg"
          alt=""
          className="cta-mark"
          width={330}
          height={330}
          aria-hidden="true"
        />
      </div>
    </section>
  );
}
