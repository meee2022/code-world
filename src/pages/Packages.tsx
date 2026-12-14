import { usePages } from "../hub/pages";
import { useState, useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowUpLeft, Check, X, Plus, Minus, Calculator } from "lucide-react";
import Seo from "../components/Seo";
import { PageIntro, StudioCta } from "../components/Studio";

import { PlanCards, PlanPrice, PlanArt } from "../components/PlanShelf";
import { useCatalog } from "../hub/catalog";
export default function Packages() {
  const pages = usePages();
  const { plans: PACKAGES } = useCatalog();
  const FAQS = Object.keys(pages.faq)
    .filter((k) => k.startsWith("q"))
    .map((_, i) => ({
      q: pages.faq[("q" + i) as keyof typeof pages.faq][1].replace(
        "{price}",
        PACKAGES[0].price,
      ),
      a: pages.faq[("a" + i) as keyof typeof pages.faq][1],
    }));

  const [params, setParams] = useSearchParams();
  const target = Number(params.get("plan") ?? -1);
  const plan = PACKAGES[target];
  const group = Number(
    params.get("group") ?? (plan ? Math.floor(target / 3) : -1),
  );
  const filter = group === 0 || group === 1 ? group : -1;
  const dialog = useRef<HTMLDialogElement>(null);
  function close() {
    const next = new URLSearchParams(params);
    next.delete("plan");
    setParams(next, { replace: true, preventScrollReset: true });
  }
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (plan && !node.open) {
      node.showModal();
      node.scrollTop = 0;
    }
    if (!plan && node.open) node.close();
  }, [target, plan]);
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <Seo
        title="الباقات والأسعار"
        path="/packages"
        description="قارن باقات كود وورلد: المخرجات، المراجعات، مدة التنفيذ والدعم، والتكاليف المنفصلة. اختر الباقة التي تناسب مشروعك."
      />
      <div className="container">
        <PageIntro title={pages.plans.title[1]}>
          {pages.plans.intro[1]}
        </PageIntro>
        <header className="plan-intro">
          <div className="plan-filter" role="group" aria-label="تصفية الباقات">
            {["الكل", "الخدمات والأعمال", "الحلول التقنية"].map((name, i) => (
              <button
                key={name}
                aria-pressed={filter === i - 1}
                onClick={() =>
                  setParams(i === 0 ? {} : { group: String(i - 1) })
                }
              >
                {name}
              </button>
            ))}
          </div>
          <Link className="text-link" to="/estimate">
            <Calculator size={19} />
            احسب تكلفة مشروعك
          </Link>
        </header>
        <PlanCards
          plans={PACKAGES}
          group={filter}
          details={(i) =>
            setParams(
              { group: String(filter), plan: String(i) },
              { preventScrollReset: true },
            )
          }
        />
        <dialog
          className="plan-dialog"
          ref={dialog}
          aria-labelledby="plan-dialog-title"
          onCancel={(e) => {
            e.preventDefault();
            close();
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          {plan && (
            <div>
              <header>
                <button aria-label="إغلاق التفاصيل" onClick={close}>
                  <X />
                </button>
                <h2 id="plan-dialog-title">{plan.title}</h2>
                <PlanArt index={target} />
              </header>
              <div className="plan-info">
                <PlanPrice plan={plan} />
                <p>{plan.priceNote}</p>
                <dl>
                  {[
                    ["حجم التسليم", plan.scope],
                    ["اللغات", plan.languages],
                    ["التنفيذ", plan.timeline],
                    ["الدعم", plan.support],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
                <h3>ماذا تشمل الباقة؟</h3>
                <ul>
                  {plan.features.map((f) => (
                    <li key={f}>
                      <Check size={17} />
                      {f}
                    </li>
                  ))}
                </ul>
                {plan.details.map((d) => (
                  <details key={d.title}>
                    <summary>{d.title}</summary>
                    <p>{d.text}</p>
                  </details>
                ))}
              </div>
              <footer>
                <Link
                  className="button"
                  to={"/contact?package=" + encodeURIComponent(plan.title)}
                >
                  اطلب عرض سعر <ArrowUpLeft size={18} />
                </Link>
              </footer>
            </div>
          )}
        </dialog>{" "}
        <p className="pricing-note">
          الأسعار بالريال القطري وهي أسعار بداية. تُعتمد التكلفة والمدة النهائية
          حسب نطاق مشروعك وجاهزية المحتوى. الدومين والاستضافة منفصلان.
        </p>
        <details className="package-agreement plan-agreement">
          <summary>ما الذي نحدّده قبل بدء المشروع؟</summary>
          <p>
            عرض السعر يوضح لك المخرجات والحدود، لتعرف ما ستستلمه وما تحتاج إلى
            تجهيزه.
          </p>
          <dl>
            <div>
              <dt>حجم العمل</dt>
              <dd>
                عدد الصفحات واللغات أو شاشات التطبيق، والخصائص والتصاميم وصيغ
                التسليم.
              </dd>
            </div>
            <div>
              <dt>المحتوى المطلوب</dt>
              <dd>
                النصوص والصور والشعار، ومسؤولية تجهيز المحتوى وأي ترجمة مطلوبة.
              </dd>
            </div>
            <div>
              <dt>التكاليف المنفصلة</dt>
              <dd>
                الدومين والاستضافة، وأي اشتراكات أو تراخيص وخدمات خارجية يحتاجها
                المشروع.
              </dd>
            </div>
            <div>
              <dt>الجدول والمتابعة</dt>
              <dd>
                موعد البداية والتسليم، وآلية المراجعات وحدود الدعم وقنوات
                التواصل.
              </dd>
            </div>
          </dl>
        </details>
        <section className="faq-section section">
          <div>
            <h2>أسئلة قبل البداية.</h2>
            <p>تفاصيل تساعدك على اختيار الخطوة المناسبة.</p>
            <Link className="text-link" to="/contact">
              لديك سؤال آخر؟ <ArrowUpLeft size={18} aria-hidden="true" />
            </Link>
          </div>
          <div>
            {FAQS.map((f, i) => (
              <div className="faq-item" key={f.q}>
                <h3>
                  <button
                    type="button"
                    aria-expanded={open === i}
                    aria-controls={`faq-${i}`}
                    onClick={() => setOpen(open === i ? null : i)}
                  >
                    {f.q}
                    {open === i ? (
                      <Minus size={19} aria-hidden="true" />
                    ) : (
                      <Plus size={19} aria-hidden="true" />
                    )}
                  </button>
                </h3>
                <div id={`faq-${i}`} hidden={open !== i}>
                  <p>{f.a}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
      <StudioCta />
    </>
  );
}
