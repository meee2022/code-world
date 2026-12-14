import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowUpLeft } from "lucide-react";
import { useCatalog, type Catalog } from "../hub/catalog";
import "./planShelf.css";

export const groups = ["الخدمات والأعمال", "المتاجر والتطبيقات والأنظمة"];
export function PlanArt({ index }: { index: number }) {
  return (
    <div
      className="plan-art"
      aria-hidden="true"
      style={{
        backgroundPosition:
          (index % 3) * 50 + "% " + (index < 3 ? 0 : 100) + "%",
      }}
    />
  );
}
export function PlanPrice({ plan: p }: { plan: Catalog["plans"][number] }) {
  return (
    <strong className="plan-cost">
      {p.unit ? (
        <>
          <small>من</small> <bdi>{p.price}</bdi> <small>{p.unit}</small>
        </>
      ) : (
        p.price
      )}
    </strong>
  );
}
export function PlanCards({
  plans,
  group,
  details,
}: {
  plans: Catalog["plans"];
  group: number;
  details?: (i: number) => void;
}) {
  return (
    <div className="plan-cards">
      {plans.map((p, i) => {
        if (group !== -1 && Math.floor(i / 3) !== group) return null;
        const label = "تفاصيل " + p.title;
        return (
          <article key={i} className={p.featured ? "plan-signature" : ""}>
            <div className="plan-studio">
              <PlanArt index={i} />
            </div>
            <div className="plan-body">
              <h3>{p.title}</h3>
              <p>{p.description}</p>
              <PlanPrice plan={p} />
              {details && (
                <dl className="plan-terms">
                  <div>
                    <dt>التنفيذ</dt>
                    <dd>{p.timeline}</dd>
                  </div>
                  <div>
                    <dt>الدعم</dt>
                    <dd>{p.support}</dd>
                  </div>
                </dl>
              )}
              <div className="plan-actions">
                {details ? (
                  <button
                    aria-haspopup="dialog"
                    aria-label={label}
                    onClick={() => details(i)}
                  >
                    التفاصيل <ArrowLeft size={16} />
                  </button>
                ) : (
                  <Link to={"/packages?plan=" + i} aria-label={label}>
                    التفاصيل <ArrowLeft size={16} />
                  </Link>
                )}
                <Link
                  to={"/contact?package=" + encodeURIComponent(p.title)}
                  aria-label={"طلب عرض سعر " + p.title}
                >
                  اطلب عرض سعر <ArrowUpLeft size={17} />
                </Link>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
export function PlanShelf({
  title = "اختر نقطة البداية.",
}: {
  title?: string;
}) {
  const [group, set] = useState(1);
  const { plans } = useCatalog();
  return (
    <section className="plan-shelf" aria-labelledby="plan-title">
      <div className="container section">
        <div className="plan-heading">
          <div>
            <span className="eyebrow eyebrow-dark">باقات كود وورلد</span>
            <h2 id="plan-title">{title}</h2>
          </div>
          <Link to="/packages" className="text-link">
            قارن كل الباقات <ArrowLeft size={18} />
          </Link>
        </div>
        <div role="group" aria-label="فئة الباقة" className="plan-filter">
          {groups.map((name, i) => (
            <button
              key={name}
              aria-pressed={group === i}
              onClick={() => set(i)}
            >
              {name}
            </button>
          ))}
        </div>
        <PlanCards plans={plans} group={group} />
      </div>
    </section>
  );
}
