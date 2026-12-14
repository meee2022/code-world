import { usePages } from "../hub/pages";
import { useSearchParams } from "react-router-dom";
import { useState } from "react";
import { Search } from "lucide-react";
import Seo from "../components/Seo";
import {
  PageIntro,
  ProjectTile,
  ProjectSkeletons,
  StudioCta,
} from "../components/Studio";
import { useProjects } from "../hooks/useProjects";

const searchable = (value: string) =>
  value
    .toLowerCase()
    .replace(/[\u0640\u064B-\u065F]/g, "")
    .replace(/[أإآ]/g, "ا")
    .trim();

export default function Portfolio() {
  const pages = usePages();
  const { projects, loading } = useProjects();
  const [params, setParams] = useSearchParams();
  const categories = ["الكل", ...new Set(projects.map((p) => p.category))];
  const active = params.get("category") || "الكل";
  const [query, setQuery] = useState("");
  const term = searchable(query);
  const filtered = projects.filter(
    (p) =>
      (active === "الكل" || p.category === active) &&
      (!term ||
        searchable(
          [p.titleAr, p.category, p.descriptionAr, p.slug].join(" "),
        ).includes(term)),
  );
  return (
    <>
      <Seo
        title="أعمالنا"
        path="/portfolio"
        description="اكتشف أعمال كود وورلد: مواقع وتطبيقات وهويات بصرية، مع صور المشاريع وتفاصيل تنفيذها."
      />
      <div className="container">
        <PageIntro title={pages.portfolio.title[1]}>
          {pages.portfolio.intro[1]}
        </PageIntro>
        <div className="portfolio-toolbar">
          <div
            className="filters"
            role="group"
            aria-label="تصفية الأعمال حسب المجال"
          >
            {categories.map((c) => (
              <button
                type="button"
                key={c}
                aria-pressed={active === c}
                onClick={() => {
                  const next = new URLSearchParams(params);
                  c === "الكل"
                    ? next.delete("category")
                    : next.set("category", c);
                  setParams(next);
                }}
              >
                {c}
              </button>
            ))}
          </div>
          <label className="work-search">
            <Search size={19} aria-hidden="true" />
            <input
              type="search"
              value={query}
              aria-label="ابحث في الأعمال"
              placeholder="ابحث في الأعمال…"
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <p aria-live="polite">
            {loading ? "جارٍ تحميل الأعمال…" : `${filtered.length} مشروع`}
          </p>
        </div>
        {loading ? (
          <ProjectSkeletons />
        ) : filtered.length ? (
          <div className="project-grid portfolio-grid">
            {filtered.map((p) => (
              <ProjectTile key={p._id} project={p} headingLevel="h2" />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h2>
              {term
                ? "لا توجد أعمال مطابقة للبحث."
                : "لا توجد أعمال في هذا التصنيف حاليًا."}
            </h2>
            <button
              className="button"
              onClick={() => {
                setQuery("");
                setParams({});
              }}
            >
              عرض كل الأعمال
            </button>
          </div>
        )}
      </div>
      <StudioCta />
    </>
  );
}
