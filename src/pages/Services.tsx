import { usePages } from "../hub/pages";
import { Link } from "react-router-dom";
import { ArrowUpLeft } from "lucide-react";
import Seo from "../components/Seo";
import { PageIntro, ServiceIcon, StudioCta } from "../components/Studio";
import { useCatalog } from "../hub/catalog";
export default function Services() {
  const pages = usePages();
  const { services: SERVICES } = useCatalog();
  return (
    <>
      <Seo
        title="خدماتنا"
        path="/services"
        description="خدمات كود وورلد: المواقع والتطبيقات والبرامج والأنظمة والهوية البصرية والعروض التقديمية والفيديو والأبحاث والدعوات الرقمية."
      />
      <div className="container">
        <PageIntro title={pages.services.title[1]}>
          {pages.services.intro[1]}
        </PageIntro>
        <div className="service-editorial-list">
          {SERVICES.map((s) => (
            <section className="service-editorial" key={s.title}>
              <div className="service-heading">
                <ServiceIcon name={s.icon} />
                <h2>{s.title}</h2>
              </div>
              <div>
                <p>{s.description}</p>
                <ul>
                  {s.features.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </div>
              <Link
                className="service-request"
                to={`/contact?service=${encodeURIComponent(s.title)}`}
              >
                ناقش هذه الخدمة <ArrowUpLeft size={22} aria-hidden="true" />
              </Link>
            </section>
          ))}
        </div>
      </div>
      <StudioCta />
    </>
  );
}
