import { useTrack } from "../hub/catalog";
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Play, X, ArrowUpLeft } from "lucide-react";
import { ProjectActions } from "../components/Studio";
import type { AgencyProject } from "../../shared/projects";

export function VideoGallery({ children }: { children: React.ReactNode }) {
  const track = useTrack();
  const [film, set] = useState<AgencyProject | null>(null);
  const [error, failed] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <ProjectActions.Provider
      value={(p) =>
        p.videoUrl ? (
          <button
            className="film-link"
            aria-label={"شاهد فيديو " + p.titleAr}
            onClick={() => {
              failed(false);
              track("film", p.slug);
              set(p);
              ref.current?.showModal();
            }}
          >
            <Play size={17} />
            شاهد الفيديو
          </button>
        ) : null
      }
    >
      {children}
      <dialog
        className="cw-film"
        ref={ref}
        aria-label="فيديو المشروع"
        onClose={() => set(null)}
      >
        {film && (
          <>
            <header>
              <bdi>{film.titleAr}</bdi>
              <button
                aria-label="إغلاق الفيديو"
                onClick={() => ref.current?.close()}
              >
                <X />
              </button>
            </header>
            {error ? (
              <p role="alert">
                تعذّر تشغيل الفيديو.{" "}
                <button onClick={() => failed(false)}>حاول مرة أخرى</button>
              </p>
            ) : (
              <video
                controls
                playsInline
                autoPlay
                muted
                src={film.videoUrl!}
                poster={film.imageUrl || undefined}
                aria-label={film.titleAr}
                onError={() => failed(true)}
              />
            )}
            <Link
              onClick={() => ref.current?.close()}
              to={"/portfolio/" + (film.slug || film._id)}
            >
              تفاصيل المشروع <ArrowUpLeft size={18} />
            </Link>
          </>
        )}
      </dialog>
    </ProjectActions.Provider>
  );
}
