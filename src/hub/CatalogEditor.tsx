import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  catalog,
  connected,
  hub,
  storeLocal,
  useCatalog,
  type Catalog,
} from "./catalog";
import { Link } from "react-router-dom";

export function CatalogEditor({ token }: { token: string }) {
  const current = useCatalog();
  const remote = useQuery(
    hub.content,
    connected ? { topic: "catalog" } : "skip",
  );
  const publish = useMutation(hub.publish);
  const [data, set] = useState<Catalog | null>(null);
  const [revision, base] = useState(0);
  const [index, select] = useState(0);
  const [notice, say] = useState("");
  const draft = data ?? current;
  const service = index < draft.services.length;
  const record = service
    ? draft.services[index]
    : draft.plans[index - draft.services.length];
  function change(patch: object) {
    if (!data) base(remote?.revision ?? 0);
    const copy = structuredClone(draft);
    Object.assign(
      service
        ? copy.services[index]
        : copy.plans[index - draft.services.length],
      patch,
    );
    if (!service && "price" in patch && typeof patch.price === "string") {
      copy.plans[index - draft.services.length].unit = /^[0-9,]+$/.test(
        patch.price.trim(),
      )
        ? "ر.ق"
        : "";
    }
    set(copy);
    say("");
  }
  async function save() {
    if (!data) return;
    if (data.plans.some((p) => !p.price.trim()))
      return say("أدخل سعرًا أو اكتب حسب مشروعك.");
    if (
      data.plans
        .slice(0, 2)
        .some((p) => !/^([1-9]\d*|[1-9]\d{0,2}(,\d{3})+)$/.test(p.price))
    )
      return say("راجع الأسعار الرقمية.");
    if (
      [...data.plans, ...data.services].some(
        (p) =>
          !p.title.trim() ||
          !p.description.trim() ||
          p.features.some((f) => !f.trim()),
      )
    )
      return say("أكمل العناوين والوصف والمميزات.");
    try {
      if (connected)
        await publish({
          token,
          topic: "catalog",
          revision,
          json: JSON.stringify(data),
        });
      else storeLocal("catalog", data);
      say(connected ? "تم نشر التغييرات." : "تم الحفظ في المعاينة المحلية.");
      set(null);
    } catch {
      say("تعذر الحفظ. تحقق من الجلسة وحدّث البيانات قبل إعادة المحاولة.");
    }
  }
  return (
    <div className="hub-split">
      <div className="hub-list">
        {[...draft.services, ...draft.plans].map((r, i) => (
          <button key={i} aria-pressed={i === index} onClick={() => select(i)}>
            {r.title}
          </button>
        ))}
      </div>
      <div className="hub-paper" key={index}>
        <h2>{service ? "تحرير الخدمة" : "تحرير الباقة"}</h2>
        <label>
          الاسم
          <input
            value={record.title}
            maxLength={100}
            onChange={(e) => change({ title: e.target.value })}
          />
        </label>
        <label>
          الوصف
          <textarea
            value={record.description}
            onChange={(e) => change({ description: e.target.value })}
          />
        </label>
        {"price" in record && (
          <>
            <p>
              أدخل سعر البداية بالريال القطري، أو اكتب «حسب مشروعك» للباقة
              المخصّصة.
            </p>
            <div className="hub-pair">
              {(
                [
                  "price",
                  "scope",
                  "timeline",
                  "support",
                  "languages",
                  "priceNote",
                ] as const
              ).map((k, i) => (
                <label key={k}>
                  {
                    [
                      "السعر",
                      "النطاق",
                      "مدة التنفيذ",
                      "الدعم",
                      "اللغات",
                      "ملاحظة السعر",
                    ][i]
                  }
                  <input
                    value={record[k]}
                    onChange={(e) => change({ [k]: e.target.value })}
                  />
                </label>
              ))}
            </div>
            <details>
              <summary>تفاصيل التسليم والمراجعات</summary>
              {record.details.map((d, i) => (
                <label key={i}>
                  {d.title}
                  <textarea
                    value={d.text}
                    onChange={(e) =>
                      change({
                        details: record.details.map((v, j) =>
                          j === i ? { ...v, text: e.target.value } : v,
                        ),
                      })
                    }
                  />
                </label>
              ))}
            </details>
          </>
        )}
        <label>
          المميزات، كل ميزة في سطر
          <textarea
            rows={5}
            value={record.features.join("\n")}
            onChange={(e) => change({ features: e.target.value.split("\n") })}
          />
        </label>
        <p role="status">{notice}</p>
        <div className="hub-row">
          <button className="hub-primary" disabled={!data} onClick={save}>
            {connected ? "نشر التغييرات" : "حفظ محلي"}
          </button>
          <button
            onClick={() => {
              set(null);
              say("");
            }}
          >
            تراجع
          </button>
          <Link to={service ? "/services" : "/packages"} target="_blank">
            معاينة الصفحة
          </Link>
        </div>
      </div>
    </div>
  );
}
