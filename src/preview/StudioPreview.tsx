import { PlanShelf } from "../components/PlanShelf";
import { useRef, useState } from "react";

import { Link, useLocation } from "react-router-dom";

import { ArrowLeft, ArrowRight, ArrowUpLeft, Plus, Minus } from "lucide-react";
import Layout from "../components/Layout";

import { ServiceIcon, ProjectTile } from "../components/Studio";
import App from "../App";
import { useEffect } from "react";
import { useCatalog, useTrack } from "../hub/catalog";
import { PrivateView, Portal } from "../hub/Hub";
import { LogoMotion, Simulator, Estimate } from "../hub/Tools";
import { useProjects } from "../hooks/useProjects";
import "../index.css";
import "./preview.css";
import Lab from "./Lab";
import { Play, X, Smartphone, Monitor, Box, Calculator } from "lucide-react";
import "./cinema.css";
import { VideoGallery } from "./VideoGallery";
import "./surfaces.css";

import { useContent, type Content } from "./Editor";

function CodeScene() {
  const scene = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const layer = scene.current!;
    const hero = layer.parentElement!;
    const motion = matchMedia("(prefers-reduced-motion: no-preference) and (pointer: fine) and (min-width: 851px)");
    const move = (event: PointerEvent) => {
      if (!motion.matches || event.pointerType === "touch") return;
      const rect = hero.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      layer.style.setProperty("--pan", `${x * 24}px`);
      layer.style.setProperty("--rise", `${y * 18}px`);
      layer.style.setProperty("--turn", `${x * 3}deg`);
    };
    const reset = () => {
      for (const key of ["--pan", "--rise", "--turn"]) layer.style.removeProperty(key);
    };
    hero.addEventListener("pointermove", move);
    hero.addEventListener("pointerleave", reset);
    motion.addEventListener("change", reset);
    return () => {
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerleave", reset);
      motion.removeEventListener("change", reset);
    };
  }, []);
  return <div ref={scene} className="code-scene" aria-hidden="true" />;
}

function Cinema({ content }: { content: Content }) {
  const { projects, loading } = useProjects();
  const visual = projects.find(
    (p) => p.slug === content.visual && !p.phone && p.imageUrl,
  );
  const list = content.projects.flatMap((slug) =>
    projects.filter((p) => p.slug === slug && p.imageUrl && p.videoUrl),
  );
  const [offset, setOffset] = useState(0);
  const [film, setFilm] = useState("");
  const active = projects.find((p) => (p.slug || p._id) === film && p.videoUrl);
  const dialog = useRef<HTMLDialogElement>(null);
  const track = useTrack();
  const play = (slug: string) => {
    track("film", slug);
    setFilm(slug);
    dialog.current?.showModal();
  };
  const [mobile, setMobile] = useState(false);
  const phones = projects.filter((p) => p.phone && p.imageUrl);
  const cards = (mobile || !list.length) && phones.length ? phones : list;
  const shift = (delta: number) =>
    setOffset((i) => (i + delta + cards.length) % cards.length);
  return (
    <div className="cinema">
      <section className={visual ? "premiere project-hero" : "premiere"}>
        {!visual && <CodeScene />}
        <div className="container">
          <div className="pitch">
            <h1 className="reveal">
              {content.first}
              <br />
              {content.second} <span className="gold-word">{content.gold}</span>
            </h1>
            <p className="reveal reveal-2">{content.description}</p>
            <div className="watch reveal reveal-3">
              <Link className="button button-gold" to="/contact">
                {content.action} <ArrowUpLeft size={20} />
              </Link>
              {content.showFilm && list.length > 0 && (
                <button onClick={() => play(list[0].slug!)}>
                  <span>
                    <Play size={15} fill="currentColor" />
                  </span>
                  شاهد أعمالنا
                </button>
              )}
            </div>
          </div>
          {visual && (
            <Link className="hero-shot" to={"/portfolio/" + visual.slug}>
              <img src={visual.imageUrl!} alt={visual.titleAr} />
            </Link>
          )}
        </div>
      </section>
      <nav className="hub-shortcuts" aria-label="تجارب تفاعلية">
        {content.showLab &&
          projects.some(
            (p) =>
              p.imageUrl &&
              ["adrenaline-healthy", "nafahat", "inventory-erp"].includes(
                p.slug || "",
              ),
          ) && (
            <button
              className="lab-jump"
              onClick={() =>
                document.getElementById("lab")?.scrollIntoView()
              }
            >
              <Box size={20} />
              عرض ثلاثي الأبعاد
            </button>
          )}
        <Link to="/simulator">
          <Smartphone size={20} /> جرّب التطبيق
        </Link>
        <Link to="/estimate">
          <Calculator size={20} /> احسب التكلفة
        </Link>
      </nav>
      <section className="container collection">
        <div className="collection-head">
          <h2>{content.gallery}</h2>
          <Link to="/portfolio">
            كل الأعمال <ArrowLeft size={18} />
          </Link>
          {cards.length > 1 && (
            <div>
              <button onClick={() => shift(-1)} aria-label="السابق">
                <ArrowRight />
              </button>
              <button onClick={() => shift(1)} aria-label="التالي">
                <ArrowLeft />
              </button>
            </div>
          )}
        </div>
        {phones.length > 0 && list.length > 0 && (
          <div className="view-choice" role="group" aria-label="نوع العرض">
            <button
              aria-pressed={!mobile}
              onClick={() => {
                setMobile(false);
                setOffset(0);
              }}
            >
              <Monitor size={18} />
              واجهات الويب
            </button>
            <button
              aria-pressed={mobile}
              onClick={() => {
                setMobile(true);
                setOffset(0);
              }}
            >
              <Smartphone size={18} />
              واجهات الجوال
            </button>
          </div>
        )}
        {loading ? (
          <p role="status">جارٍ تحميل الأعمال…</p>
        ) : !cards.length ? (
          <Link className="text-link" to="/portfolio">
            استكشف المعرض <ArrowLeft size={18} />
          </Link>
        ) : (
          <div className="stills" aria-live="polite">
            {cards.slice(0, 3).map((_, i) => {
              const p = cards[(offset + i) % cards.length];
              return (
                <div className="showcase-item" key={p._id}>
                  <ProjectTile project={p} />
                  {p.videoUrl && (
                    <button
                      className="film-link"
                      onClick={() => play(p.slug || p._id)}
                      aria-label={"شاهد فيديو " + p.titleAr}
                    >
                      <Play size={16} />
                      شاهد الفيديو
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
      {content.showPackages && <PlanShelf title={content.packages} />}
      {content.showLab && <Lab />}
      <dialog
        ref={dialog}
        aria-label="عرض المشاريع"
        onClose={() => setFilm("")}
      >
        {active && (
          <>
            <div>
              <Link to={"/portfolio/" + (active.slug || active._id)}>
                <bdi>{active.titleAr}</bdi>
                <ArrowUpLeft size={18} />
              </Link>
              <button
                onClick={() => dialog.current?.close()}
                aria-label="إغلاق"
              >
                <X />
              </button>
            </div>
            <video
              key={film}
              controls
              playsInline
              autoPlay
              muted
              poster={active.imageUrl!}
              src={active.videoUrl!}
            />
            <div>
              {active.phone ? (
                <Link to={"/portfolio/" + (active.slug || active._id)}>
                  تفاصيل المشروع <ArrowUpLeft size={18} />
                </Link>
              ) : (
                list.map((item, i) => (
                  <button
                    key={item._id}
                    aria-pressed={film === item.slug}
                    aria-label={item.titleAr}
                    onClick={() => {
                      track("film", item.slug!);
                      setFilm(item.slug!);
                    }}
                  >
                    {number(i + 1)}
                  </button>
                ))
              )}
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}

const selection = [
  "pulse",
  "radda",
  "adrenaline-healthy",
  "inventory-erp",
  "nada-makeup",
];
const number = (i: number) => String(i).padStart(2, "0");

function Gallery() {
  const { projects, loading } = useProjects();
  const slides = selection.flatMap((slug) =>
    projects.filter((p) => p.slug === slug && p.imageUrl),
  );
  const [index, setIndex] = useState(0);
  const start = useRef<number | null>(null);
  const current = slides.length ? index % slides.length : 0;
  const project = slides[current];
  const move = (delta: number) =>
    setIndex((i) => (i + slides.length + delta) % slides.length);
  return (
    <section className="exhibit" aria-label="أعمال مختارة">
      <div className="vault" aria-hidden="true" />
      {project ? (
        <>
          <div
            className="screen"
            onTouchStart={(e) => (start.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (start.current === null) return;
              const diff = e.changedTouches[0].clientX - start.current;
              if (Math.abs(diff) > 60) move(diff > 0 ? 1 : -1);
              start.current = null;
            }}
          >
            <img
              key={project._id}
              alt={project.titleAr}
              width="1366"
              height="850"
              src={
                project.slug === "pulse"
                  ? "/previews/pulse.jpg"
                  : project.imageUrl!
              }
            />
          </div>
          <div className="exhibit-bar">
            <Link aria-live="polite" to={"/portfolio/" + project.slug}>
              <bdi>{project.titleAr}</bdi>
              <ArrowUpLeft size={19} />
            </Link>
            {slides.length > 1 && (
              <div className="exhibit-controls">
                <button aria-label="المشروع السابق" onClick={() => move(-1)}>
                  <ArrowRight size={19} />
                </button>
                <span dir="ltr">
                  {number(current + 1)} / {number(slides.length)}
                </span>
                <button aria-label="المشروع التالي" onClick={() => move(1)}>
                  <ArrowLeft size={19} />
                </button>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="waiting" role="status">
          {loading ? (
            "جارٍ تحميل الأعمال…"
          ) : (
            <Link to="/portfolio">استكشف المعرض</Link>
          )}
        </div>
      )}
    </section>
  );
}

function Offerings({ title }: { title: string }) {
  const { services: SERVICES } = useCatalog();
  const [open, setOpen] = useState(-1);
  return (
    <section className="offerings">
      <div className="container section spread">
        <div>
          <h2>{title}</h2>
          <Link to="/services">
            كل الخدمات <ArrowLeft size={20} />
          </Link>
        </div>
        <div>
          {SERVICES.map((service, i) => (
            <div key={service.icon} className="offering">
              <h3>
                <button
                  aria-expanded={open === i}
                  aria-controls={"service-" + i}
                  onClick={() => setOpen(open === i ? -1 : i)}
                >
                  <ServiceIcon name={service.icon} />
                  {service.title}
                  {open === i ? <Minus /> : <Plus />}
                </button>
              </h3>
              <div hidden={open !== i} id={"service-" + i}>
                <p>{service.description}</p>
                <ul>
                  {service.features.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
                <Link
                  to={"/contact?service=" + encodeURIComponent(service.title)}
                >
                  ناقش هذه الخدمة <ArrowUpLeft size={18} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Preview() {
  const { pathname } = useLocation();
  const content = useContent();

  const track = useTrack();
  useEffect(() => {
    if (pathname === "/") track("visit");
    if (pathname.startsWith("/portfolio/"))
      track("project", pathname.split("/")[2]);
    window.scrollTo(0, 0);
  }, [pathname]);
  if (pathname === "/hub" || pathname === "/hub/") return <PrivateView />;
  if (pathname === "/client") return <Portal />;
  if (pathname === "/editor" || pathname === "/editor/")
    return <PrivateView editor />;
  if (pathname === "/simulator")
    return (
      <Layout>
        <Simulator standalone />
      </Layout>
    );
  if (pathname === "/estimate")
    return (
      <Layout>
        <Estimate standalone />
      </Layout>
    );
  if (pathname !== "/")
    return (
      <VideoGallery>
        <App />
      </VideoGallery>
    );
  return (
    <Layout>
      <div className="edition">
        <LogoMotion />
        {new URLSearchParams(window.location.search).has("classic") ? (
          <div className="container opening">
            <div className="intro-copy">
              <h1>
                نكتب الكود.
                <br />
                ونبني عالمك.
              </h1>
              <p>
                مواقع وتطبيقات وأنظمة وهويات بصرية، نصممها ونبنيها من الفكرة إلى
                الإطلاق، بالعربية والإنجليزية.
              </p>
              <div className="entry-links">
                <Link className="button" to="/contact">
                  {content.action} <ArrowUpLeft size={20} />
                </Link>
                <Link className="text-link" to="/portfolio">
                  اكتشف أعمالنا <ArrowLeft size={19} />
                </Link>
              </div>
            </div>
            <Gallery />
          </div>
        ) : (
          <Cinema content={content} />
        )}
        {new URLSearchParams(location.search).has("classic") &&
          content.showPackages && <PlanShelf title={content.packages} />}
        {content.showServices && <Offerings title={content.services} />}
        <Simulator />
        {content.showPackages && <Estimate />}
      </div>
    </Layout>
  );
}
