import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpLeft,
  ArrowRight,
  Check,
  Minus,
  Plus,
  ShoppingBag,
} from "lucide-react";
import { useCatalog, useTrack } from "./catalog";

export function LogoMotion() {
  useEffect(() => {
    const mark = document.querySelector<HTMLElement>(".brand-link");
    if (!mark || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const move = (e: PointerEvent) => {
      const box = mark.getBoundingClientRect();
      mark.style.setProperty(
        "--rx",
        (0.5 - (e.clientY - box.top) / box.height) * 42 + "deg",
      );
      mark.style.setProperty(
        "--ry",
        ((e.clientX - box.left) / box.width - 0.5) * 60 + "deg",
      );
    };
    const reset = () => {
      mark.style.removeProperty("--rx");
      mark.style.removeProperty("--ry");
    };
    mark.addEventListener("pointermove", move);
    mark.addEventListener("pointerleave", reset);
    return () => {
      mark.removeEventListener("pointermove", move);
      mark.removeEventListener("pointerleave", reset);
    };
  }, []);
  return null;
}
export function Estimate({ standalone = false }: { standalone?: boolean }) {
  const Heading = standalone ? "h1" : "h2";
  const { plans } = useCatalog();
  const [type, set] = useState(1),
    [count, qty] = useState(5),
    [dual, lang] = useState(false),
    [custom, extra] = useState(false);
  const track = useTrack();
  const index =
    type >= 2 ? type : dual || custom || (type === 1 && count > 5) ? 2 : type;
  const outside = type < 2 && index === 2;
  const customQuote =
    outside || !plans[index].unit || (index >= 2 && (dual || custom));
  const plan = plans[index];
  const brief =
    [
      "تصميم منفرد أو تعديل محدد",
      "موقع من " + count + " صفحات مع هوية",
      "إطلاق موقع وتطبيق وهوية",
      "متجر إلكتروني",
      "تطبيق جوال",
      "نظام إدارة",
    ][type] +
    (dual || type === 2 ? " بالعربية والإنجليزية" : " بلغة واحدة") +
    (custom ? " مع وظائف مخصصة" : "");
  return (
    <section className="cw-tool estimate" id="estimate">
      <div className="container section">
        <div>
          <Heading>كم يكلّف مشروعك؟</Heading>
          <p>حدّد احتياجك لتحصل على تقدير مبدئي بالريال القطري.</p>
          <label>
            نوع المشروع
            <select value={type} onChange={(e) => set(Number(e.target.value))}>
              <option value={0}>تصميم واحد أو تعديل محدد</option>
              <option value={1}>موقع تعريفي وهوية</option>
              {plans.slice(2).map((p, i) => (
                <option value={i + 2} key={i}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>
          {type === 1 && (
            <label>
              عدد صفحات الموقع <output>{count}</output>
              <input
                aria-label="عدد الصفحات"
                dir="ltr"
                type="range"
                min="1"
                max="15"
                value={count}
                onChange={(e) => qty(+e.target.value)}
              />
            </label>
          )}
          <label>
            <input
              type="checkbox"
              checked={dual}
              onChange={(e) => lang(e.target.checked)}
            />{" "}
            العربية والإنجليزية معًا
          </label>
          <label>
            <input
              type="checkbox"
              checked={custom}
              onChange={(e) => extra(e.target.checked)}
            />{" "}
            وظائف خاصة مثل الدفع أو الحجز
          </label>
        </div>
        <div className="estimate-result" aria-live="polite">
          <span>{outside ? "يتطلب عرض سعر" : plan.title}</span>
          <h3>
            {customQuote ? "سعر مخصص" : "ابتداءً من " + plan.price + " ر.ق"}
          </h3>
          <p>
            {customQuote
              ? "نراجع عدد الشاشات والوظائف المطلوبة قبل تحديد المدة والتكلفة."
              : plan.scope + " · " + plan.timeline + " · دعم " + plan.support}
          </p>
          <p>التقدير غير ملزم. الدومين والاستضافة والخدمات المدفوعة منفصلة.</p>
          <Link
            className="button button-gold"
            onClick={() => track("estimate")}
            to={
              "/contact?" +
              new URLSearchParams({
                service: outside ? "أخرى" : plan.title,
                brief: "أرغب بعرض سعر لمشروع " + brief,
              })
            }
          >
            اطلب عرض سعر <ArrowUpLeft size={18} />
          </Link>
        </div>
      </div>
    </section>
  );
}
const meals = [
  ["وجبة الدجاج", "أرز وخضار مشوية", 32],
  ["وجبة السلمون", "بطاطس وسلطة خضراء", 48],
  ["سلطة الحلوم", "جبنة مشوية وخضار", 26],
] as const;
export function Simulator({ standalone = false }: { standalone?: boolean }) {
  const Heading = standalone ? "h1" : "h2";
  const [page, set] = useState(0),
    [meal, pick] = useState(0),
    [count, qty] = useState(1);
  const track = useTrack();
  const [title, desc, price] = meals[meal];
  function reset() {
    set(0);
    qty(1);
  }
  return (
    <section className="cw-tool simulator" id="simulator">
      <div className="container section">
        <div>
          <Heading>جرّب التطبيق بنفسك.</Heading>
          <p>
            نموذج تفاعلي لمتجر وجبات. اختر وجبة، عدّل الكمية وشاهد ملخص الطلب
            داخل الهاتف.
          </p>
          <ol>
            {["تصفّح القائمة", "مراجعة السلّة", "تأكيد الطلب"].map((t, i) => (
              <li key={t} aria-current={i === page ? "step" : undefined}>
                <span aria-hidden="true">
                  {i < page ? <Check size={17} /> : "0" + (i + 1)}
                </span>
                {t}
              </li>
            ))}
          </ol>
          <p>الأسعار تجريبية. لا يتم إرسال طلب أو إجراء دفع.</p>
          <Link className="text-link" to="/contact?service=تطبيقات الجوال">
            ناقش فكرة تطبيقك <ArrowUpLeft size={18} />
          </Link>
        </div>
        <div className="sim-phone">
          <div className="sim-top">
            <ShoppingBag /> مطبخ اليوم
          </div>
          {page === 0 ? (
            <>
              <h3>اختر وجبتك</h3>
              {meals.map(([name, info, cost], i) => (
                <button
                  className="sim-row"
                  key={name}
                  onClick={() => {
                    pick(i);
                    set(1);
                    track("simulator");
                  }}
                >
                  <span>
                    {name}
                    <small>{info}</small>
                  </span>
                  <b>{cost} ر.ق</b>
                </button>
              ))}
            </>
          ) : page === 1 ? (
            <>
              <button className="sim-back" onClick={reset}>
                <ArrowRight size={18} /> القائمة
              </button>
              <h3>{title}</h3>
              <p>{desc}</p>
              <div className="sim-qty">
                <button
                  aria-label="زيادة"
                  disabled={count >= 10}
                  onClick={() => qty(count + 1)}
                >
                  <Plus />
                </button>
                {count}
                <button
                  aria-label="تقليل"
                  disabled={count === 1}
                  onClick={() => qty(count - 1)}
                >
                  <Minus />
                </button>
              </div>
              <strong aria-live="polite">الإجمالي {price * count} ر.ق</strong>
              <button className="button" onClick={() => set(2)}>
                تأكيد تجريبي
              </button>
            </>
          ) : (
            <>
              <Check size={46} />
              <h3>اكتملت التجربة</h3>
              <p>
                {title} × {count}
              </p>
              <strong>{price * count} ر.ق</strong>
              <button className="button" onClick={reset}>
                جرّب مرة أخرى
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
