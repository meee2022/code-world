import { usePages } from "../hub/pages";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Target,
  Layers3,
  MessagesSquare,
  ScanEye,
} from "lucide-react";
import Seo from "../components/Seo";
import { PageIntro, StudioCta } from "../components/Studio";
import { useProjects } from "../hooks/useProjects";
import { CR_NUMBER, LEGAL_NAME_AR } from "../data/site";
export default function About() {
  const pages = usePages();
  const { projects, loading } = useProjects();
  return (
    <>
      <Seo
        title="من نحن"
        path="/about"
        description="تعرّف على كود وورلد: نجمع فهم الفكرة والتصميم والتطوير لبناء حضور رقمي يعكس قيمة مشروعك."
      />
      <div className="container">
        <PageIntro title={pages.about.title[1]}>
          {pages.about.intro[1]}
        </PageIntro>
        <section className="about-manifesto">
          <div>
            <h2>{pages.about.statement[1]}</h2>
            <p>{pages.about.mission[1]}</p>
            <p>{pages.about.place[1]}</p>
            <p className="about-legal">
              شركة مسجّلة رسميًا في قطر باسم «{LEGAL_NAME_AR}»، سجل تجاري رقم{" "}
              <bdi>{CR_NUMBER}</bdi>.
            </p>
            <Link className="text-link" to="/portfolio">
              شاهد ذلك في أعمالنا <ArrowLeft size={19} aria-hidden="true" />
            </Link>
          </div>
          <div className="about-brand">
            <img
              src="/cw-globe-ondark.svg"
              alt="شعار كود وورلد"
              width={280}
              height={280}
            />
            <span>{pages.common.slogan[1]}</span>
          </div>
        </section>
        <section className="section">
          <div className="section-heading">
            <h2>{pages.about.values[1]}</h2>
          </div>
          <div className="values-grid">
            {[
              {
                t: pages.about.value1[1],
                d: pages.about.desc1[1],
              },
              {
                t: pages.about.value2[1],
                d: pages.about.desc2[1],
              },
              {
                t: pages.about.value3[1],
                d: pages.about.desc3[1],
              },
              {
                t: pages.about.value4[1],
                d: pages.about.desc4[1],
              },
            ].map((v, index) => {
              const Icon = [Target, Layers3, MessagesSquare, ScanEye][index];
              return (
                <div key={v.t}>
                  <Icon size={30} strokeWidth={1.5} aria-hidden="true" />
                  <h3>{v.t}</h3>
                  <p>{v.d}</p>
                </div>
              );
            })}
          </div>
        </section>
        <section className="about-proof">
          <div>
            <h2>{pages.about.work[1]}</h2>
            <p>{pages.about.proof[1]}</p>
          </div>
          {!loading && projects.length > 0 && (
            <p className="proof-note">
              استكشف {projects.length} مشروعًا في{" "}
              {new Set(projects.map((p) => p.category)).size} مجالات.
            </p>
          )}
          <Link className="button button-outline" to="/portfolio">
            استكشف الأعمال <ArrowLeft size={19} aria-hidden="true" />
          </Link>
        </section>
      </div>
      <StudioCta />
    </>
  );
}
