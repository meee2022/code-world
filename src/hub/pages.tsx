import { useState, useEffect } from "react";
import { useMutation, useQuery } from "convex/react";
import { Link } from "react-router-dom";
import { connected, hub, local, preview, storeLocal } from "./catalog";
import { pageDefaults } from "../../shared/pages";

type Pages = typeof pageDefaults;
type Section = keyof Pages;
const sections: Record<Section, [string, string]> = {
  about: ["من نحن", "/about"],
  services: ["الخدمات", "/services"],
  portfolio: ["الأعمال", "/portfolio"],
  plans: ["الباقات", "/packages"],
  faq: ["الأسئلة الشائعة", "/packages"],
  contact: ["التواصل", "/contact"],
  common: ["التذييل ودعوة التواصل", "/"],
};
export function usePages(): Pages {
  const row = useQuery(hub.content, connected ? { topic: "pages" } : "skip");
  const [value, set] = useState(() =>
    preview && !connected ? local("pages", pageDefaults) : pageDefaults,
  );
  useEffect(() => {
    if (!preview || connected) return;
    const update = () => set(local("pages", pageDefaults));
    window.addEventListener("cw-change", update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener("cw-change", update);
      window.removeEventListener("storage", update);
    };
  }, []);
  return row ? JSON.parse(row.json) : value;
}
export function PagesEditor({ token }: { token: string }) {
  const pages = usePages();
  const row = useQuery(hub.content, connected ? { topic: "pages" } : "skip");
  const publish = useMutation(hub.publish);
  const [draft, set] = useState<Pages | null>(null);
  const [rev, base] = useState(0);
  const [section, choose] = useState<Section>("about");
  const [message, say] = useState("");
  const [busy, wait] = useState(false);
  const working = draft ?? pages;
  const current = working[section];
  function edit(k: string, text: string) {
    if (!draft) base(row?.revision ?? 0);
    const group: Record<string, string[]> = current;
    set({ ...working, [section]: { ...current, [k]: [group[k][0], text] } });
    say("");
  }
  async function save() {
    if (!draft) return;
    if (
      Object.values(draft).some((group) =>
        Object.values(group as Record<string, string[]>).some(
          (pair) => !pair[1].trim(),
        ),
      )
    )
      return say("أكمل الحقول الفارغة قبل الحفظ.");
    wait(true);
    try {
      if (connected)
        await publish({
          topic: "pages",
          token,
          revision: rev,
          json: JSON.stringify(draft),
        });
      else storeLocal("pages", draft);
      set(null);
      say(connected ? "تم نشر التعديلات." : "حُفظت التعديلات في هذا المتصفح.");
    } catch {
      say("تعذّر الحفظ. قد توجد نسخة أحدث، راجع التغييرات وحاول مجددًا.");
    } finally {
      wait(false);
    }
  }
  if (connected && row === undefined)
    return <p role="status">جارٍ تحميل المحتوى…</p>;
  return (
    <div className="hub-split">
      <div className="hub-list">
        {(Object.keys(sections) as Section[]).map((s) => (
          <button
            key={s}
            aria-pressed={section === s}
            onClick={() => choose(s)}
          >
            {sections[s][0]}
          </button>
        ))}
      </div>
      <div className="hub-paper">
        <h2>{sections[section][0]}</h2>
        {section === "faq" && (
          <p>
            يظهر سعر الخدمة المفردة تلقائيًا في مكان <bdi>{"{price}"}</bdi>.
          </p>
        )}
        {Object.entries(current as Record<string, string[]>).map(
          ([k, [label, text]]) => (
            <label key={section + k}>
              {label}
              <textarea
                rows={
                  (pageDefaults[section] as Record<string, string[]>)[k][1]
                    .length > 85
                    ? 4
                    : 2
                }
                maxLength={2000}
                value={text}
                onChange={(e) => edit(k, e.target.value)}
              />
            </label>
          ),
        )}
        <div className="hub-row">
          <button
            className="hub-primary"
            disabled={busy || !draft}
            onClick={save}
          >
            {connected ? "نشر التعديلات" : "حفظ محلي"}
          </button>
          <button
            disabled={busy || !draft}
            onClick={() => {
              set(null);
              say("");
            }}
          >
            تراجع
          </button>
          <Link to={sections[section][1]} target="_blank">
            عرض الصفحة ↖
          </Link>
        </div>
        <p role="status">{message}</p>
      </div>
    </div>
  );
}
