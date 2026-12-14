import { PlanShelf } from "../components/PlanShelf";
import { ArrowLeft, ArrowUpLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { sortPortfolioProjects } from "../../shared/projects";
import Seo from "../components/Seo";
import {
  DeviceStage,
  GoldCurves,
  ProjectTile,
  ProjectSkeletons,
  ServiceIcon,
  StudioCta,
} from "../components/Studio";
import { useProjects } from "../hooks/useProjects";
import { SERVICES } from "../data/site";

// Real project screens for the big service cards; the rest show as compact cards.
const SERVICE_SHOTS: Record<string, string> = {
  web: "/previews/marasi.jpg",
  app: "/previews/naf-home.jpg",
  sys: "/previews/qedu.jpg",
  brand: "/previews/watad.webp",
};

const STEPS = [
  {
    t: "نفهم مشروعك",
    d: "نتعرف على الفكرة والجمهور والأولويات ونحدد نطاق العمل.",
  },
  { t: "نصمّم التجربة", d: "نرتب المحتوى ونبني لغة بصرية تعكس هوية مشروعك." },
  { t: "نطوّر ونختبر", d: "نحول التصميم إلى منتج ونراجع التجربة على الأجهزة." },
  {
    t: "نطلق ونتابع",
    d: "نسلّم المشروع ونتابع معك حسب نطاق الدعم المتفق عليه.",
  },
];

export default function Home() {
  const { projects, loading } = useProjects();
  const selected = sortPortfolioProjects([
    ...projects.filter((p) => p.featured),
    ...projects.filter((p) => !p.featured),
  ]).slice(0, 3);
  // Round down so the claim is always true.
  const done = loading ? 40 : Math.max(5, Math.floor(projects.length / 5) * 5);
  const big = SERVICES.filter((s) => SERVICE_SHOTS[s.icon]);
  const small = SERVICES.filter((s) => !SERVICE_SHOTS[s.icon]);
  const contactFor = (title: string) =>
    `/contact?service=${encodeURIComponent(title)}`;

  return (
    <>
      <Seo
        title="كود وورلد"
        path="/"
        description="كود وورلد في قطر. برامج ومواقع وتطبيقات وفيديو وأبحاث وعروض تقديمية وهوية بصرية، من الفكرة إلى الإطلاق."
      />

      <section className="hero-dark" aria-labelledby="hero-title">
        <GoldCurves className="hero-curves" />
        <div className="container hero-grid">
          <div className="hero-copy reveal">
            <span className="eyebrow">شركة قطرية للحلول الرقمية والبرمجية</span>
            <h1 id="hero-title">
              نكتب الكود.
              <br />
              ونبني <span className="gold-word">عالمك.</span>
            </h1>
            <p>
              مواقع وتطبيقات وأنظمة وهويات بصرية، نصممها ونبنيها من الفكرة إلى
              الإطلاق، بالعربية والإنجليزية.
            </p>
            <div className="hero-actions">
              <Link className="button button-gold" to="/contact">
                ابدأ مشروعك <ArrowUpLeft size={21} aria-hidden="true" />
              </Link>
              <Link className="text-link text-link-light" to="/portfolio">
                اكتشف أعمالنا <ArrowLeft size={19} aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="hero-visual reveal reveal-2">
            <DeviceStage
              laptop="/previews/adrenaline-gym.png"
              phone="/previews/darkfit-m.jpg"
              label="مشاريع كود وورلد"
              priority
            />
          </div>
        </div>
        <div className="container">
          <dl className="hero-stats reveal reveal-3">
            <div>
              <dt>مشروع منفّذ</dt>
              <dd dir="ltr">+{done}</dd>
            </div>
            <div>
              <dt>خدمات تحت سقف واحد</dt>
              <dd>{SERVICES.length}</dd>
            </div>
            <div>
              <dt>بالعربية والإنجليزية</dt>
              <dd>لغتان</dd>
            </div>
            <div>
              <dt>نخدم قطر والخليج</dt>
              <dd>الدوحة</dd>
            </div>
          </dl>
        </div>
      </section>

      <section
        className="home-work section container"
        aria-labelledby="home-work-title"
      >
        <div className="section-heading">
          <div>
            <span className="eyebrow eyebrow-dark">أعمالنا</span>
            <h2 id="home-work-title">عوالم بنيناها لعملائنا.</h2>
            <p>أفكار مختلفة. عناية واحدة بكل تفصيلة.</p>
          </div>
          <Link className="text-link" to="/portfolio">
            كل الأعمال <ArrowLeft size={19} aria-hidden="true" />
          </Link>
        </div>
        {loading ? (
          <ProjectSkeletons selected />
        ) : selected.length ? (
          <div className="selected-grid">
            {selected.map((p, i) => (
              <ProjectTile key={p._id} project={p} large={i === 0} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p>تواصل معنا للاطلاع على الأعمال المناسبة لمشروعك.</p>
            <Link to="/contact" className="text-link">
              تواصل معنا <ArrowLeft size={18} />
            </Link>
          </div>
        )}
      </section>

      <PlanShelf />
      <section className="services-dark" aria-labelledby="services-title">
        <GoldCurves className="services-curves" />
        <div className="container section">
          <div className="section-heading section-heading-light">
            <div>
              <span className="eyebrow">خدماتنا</span>
              <h2 id="services-title">كل ما هو تقني، في عالم واحد.</h2>
              <p>
                نجمع التصميم والتقنية والمحتوى في تجربة متناسقة، تبدأ بفهم
                مشروعك.
              </p>
            </div>
            <Link className="text-link text-link-light" to="/services">
              تفاصيل الخدمات <ArrowLeft size={19} aria-hidden="true" />
            </Link>
          </div>
          <div className="service-cards">
            {big.map((s) => (
              <Link
                key={s.title}
                to={contactFor(s.title)}
                className={`service-card${s.icon === "app" ? " service-card-phone" : ""}`}
              >
                <span className="service-shot">
                  <img
                    src={SERVICE_SHOTS[s.icon]}
                    alt=""
                    loading="lazy"
                    width={1366}
                    height={850}
                  />
                </span>
                <span className="service-body">
                  <span className="icon-orb">
                    <ServiceIcon name={s.icon} />
                  </span>
                  <strong>{s.title}</strong>
                  <span className="service-desc">{s.description}</span>
                  <span className="service-more">
                    ناقش هذه الخدمة <ArrowUpLeft size={18} aria-hidden="true" />
                  </span>
                </span>
              </Link>
            ))}
          </div>
          <div className="service-mini">
            {small.map((s) => (
              <Link key={s.title} to={contactFor(s.title)}>
                <span className="icon-orb">
                  <ServiceIcon name={s.icon} />
                </span>
                <span>
                  <strong>{s.short}</strong>
                  <span>{s.features.slice(0, 2).join(" · ")}</span>
                </span>
                <ArrowUpLeft size={20} aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="showcase section" aria-labelledby="showcase-title">
        <div className="container showcase-grid">
          <div className="showcase-visual">
            <DeviceStage
              laptop="/previews/adrenaline-food.png"
              phone="/previews/adrenaline-m.jpg"
              label="Adrenaline"
            />
          </div>
          <div className="showcase-copy">
            <span className="eyebrow eyebrow-dark">مشروع مختار</span>
            <h2 id="showcase-title">
              منصة <bdi>Adrenaline</bdi> للوجبات الصحية.
            </h2>
            <p>
              موقع طلب واشتراك بخطط غذائية ذكية وحاسبة سعرات وتوصيل يومي داخل
              قطر، بواجهة عربية تعمل على الجوال والكمبيوتر.
            </p>
            <ul className="showcase-points">
              <li>خطط غذائية حسب الهدف</li>
              <li>حاسبة سعرات واشتراكات</li>
              <li>لوحة إدارة للطلبات والتوصيل</li>
            </ul>
            <div className="hero-actions">
              <Link className="button" to="/portfolio/adrenaline-healthy">
                تفاصيل المشروع <ArrowUpLeft size={20} aria-hidden="true" />
              </Link>
              <a
                className="text-link"
                href="https://adrenalinehealthy.com/"
                target="_blank"
                rel="noopener noreferrer"
              >
                زيارة الموقع <ArrowLeft size={19} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <section
        className="approach-band section"
        aria-labelledby="approach-title"
      >
        <div className="container approach">
          <div>
            <span className="eyebrow eyebrow-dark">طريقتنا</span>
            <h2 id="approach-title">
              فكرة واضحة.
              <br />
              تنفيذ يليق بها.
            </h2>
            <p>
              نستمع أولًا، نضع الطريق معك، ثم نحول التفاصيل إلى تجربة يمكنك
              رؤيتها واستخدامها.
            </p>
            <Link className="text-link" to="/about">
              من نحن <ArrowLeft size={19} aria-hidden="true" />
            </Link>
          </div>
          <ol className="step-cards">
            {STEPS.map((s, i) => (
              <li key={s.t}>
                <span className="process-number" dir="ltr">
                  0{i + 1}
                </span>
                <h3>{s.t}</h3>
                <p>{s.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <StudioCta />
    </>
  );
}
