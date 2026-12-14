import { connected, hub } from "../hub/catalog";
import { useQuery, useMutation } from "convex/react";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  ArrowDown,
  Monitor,
  Smartphone,
  ExternalLink,
  Save,
} from "lucide-react";
import { useProjects } from "../hooks/useProjects";
import Logo from "../components/Logo";
import "./editor.css";

const key = "codeworld.preview.home.v1";
import { defaults } from "../../shared/home";
export type Content = typeof defaults;
function read(): Content {
  try {
    const value = {
      ...defaults,
      ...JSON.parse(localStorage.getItem(key) || "null"),
    };
    if (
      value &&
      Object.entries(defaults).every(
        ([k, v]) => typeof value[k] === typeof v,
      ) &&
      Array.isArray(value.projects) &&
      value.projects.every((s: unknown) => typeof s === "string")
    )
      return value;
  } catch {
    /* Storage may be unavailable in private mode. */
  }
  return defaults;
}
export function useContent() {
  const remote = useQuery(hub.content, connected ? { topic: "home" } : "skip");
  const [content, set] = useState(() => (connected ? defaults : read()));
  useEffect(() => {
    if (remote && window.self === window.top) set(JSON.parse(remote.json));
  }, [remote]);
  useEffect(() => {
    const update = () => {
      if (!connected) set(read());
    };
    const live = (event: Event) => set((event as CustomEvent<Content>).detail);
    window.addEventListener("storage", update);
    window.addEventListener("cw-draft", live);
    return () => {
      window.removeEventListener("storage", update);
      window.removeEventListener("cw-draft", live);
    };
  }, []);
  return content;
}

export function Editor({
  token,
  initial,
  revision,
}: {
  token: string;
  initial?: Content;
  revision: number;
}) {
  const publish = useMutation(hub.publish);
  const rev = useRef(revision);
  const [saved, setSaved] = useState(() =>
    connected ? (initial ?? defaults) : read(),
  );
  const [draft, set] = useState(saved);
  const [phone, setPhone] = useState(false);
  const [notice, say] = useState("");
  const [section, select] = useState(0);
  const frame = useRef<HTMLIFrameElement>(null);
  const { projects, loading } = useProjects();
  const choices = projects.filter(
    (p) => p.slug && p.imageUrl && p.videoUrl && !p.phone,
  );
  const dirty = JSON.stringify(saved) !== JSON.stringify(draft);
  const change = (patch: Partial<Content>) => {
    set({ ...draft, ...patch });
    say("");
  };
  function render() {
    const win = frame.current?.contentWindow;
    win?.dispatchEvent(new CustomEvent("cw-draft", { detail: draft }));
  }
  useEffect(render, [draft]);
  function scroll() {
    const win = frame.current?.contentWindow;
    if (!win) return;
    const el = win.document.querySelector(
      [
        ".premiere",
        ".collection",
        draft.showPackages
          ? ".plan-shelf"
          : draft.showLab
            ? "#lab"
            : ".offerings",
      ][section],
    );
    win.scrollTo({
      top: el
        ? el.getBoundingClientRect().top + win.scrollY - 82
        : win.document.body.scrollHeight,
      behavior: "instant",
    });
  }
  useEffect(scroll, [
    section,
    phone,
    draft.showLab,
    draft.showServices,
    draft.showPackages,
  ]);
  function field(
    k: Exclude<
      keyof Content,
      "projects" | "showServices" | "showPackages" | "showFilm" | "showLab"
    >,
    label: string,
    max = 45,
  ) {
    return (
      <label>
        {label}
        {k === "description" ? (
          <textarea
            rows={4}
            maxLength={180}
            value={draft[k]}
            onChange={(e) => change({ [k]: e.target.value })}
          />
        ) : (
          <input
            maxLength={max}
            value={draft[k]}
            onChange={(e) => change({ [k]: e.target.value })}
          />
        )}
      </label>
    );
  }
  function toggle(
    k: "showServices" | "showPackages" | "showFilm" | "showLab",
    label: string,
  ) {
    return (
      <label className="ed-switch">
        <input
          type="checkbox"
          checked={draft[k]}
          onChange={(e) => change({ [k]: e.target.checked })}
        />
        {label}
      </label>
    );
  }
  function move(i: number, delta: number) {
    const next = draft.projects.slice();
    const j = i + delta;
    [next[i], next[j]] = [next[j], next[i]];
    change({ projects: next });
  }
  async function save() {
    if (Object.values(draft).some((v) => typeof v === "string" && !v.trim()))
      return say("أكمل الحقول الفارغة قبل الحفظ.");
    try {
      if (connected)
        rev.current = await publish({
          token,
          topic: "home",
          revision: rev.current,
          json: JSON.stringify(draft),
        });
      else localStorage.setItem(key, JSON.stringify(draft));
      setSaved(draft);
      say(connected ? "تم النشر." : "تم الحفظ في هذا المتصفح فقط.");
    } catch {
      say("تعذر الحفظ. راجع الجلسة وأعد تحميل أحدث نسخة.");
    }
  }
  return (
    <main className="cw-editor">
      <header>
        <Logo size={17} />
        <h1>تحرير الرئيسية</h1>
        <a href={connected ? "/hub" : "#/hub"}>مركز الإدارة</a>
        <a
          href={connected ? "/" : "./preview.html"}
          target="_blank"
          rel="noopener"
        >
          فتح المعاينة <ExternalLink size={17} />
        </a>
      </header>
      <aside>
        <nav aria-label="أجزاء الصفحة">
          {["المقدمة", "الأعمال", "الأقسام"].map((s, i) => (
            <button
              key={s}
              aria-pressed={section === i}
              onClick={() => select(i)}
            >
              {s}
            </button>
          ))}
        </nav>
        <div className="ed-fields" key={section}>
          {section === 0 ? (
            <>
              <label>
                صورة الواجهة
                <select
                  value={draft.visual}
                  onChange={(e) => change({ visual: e.target.value })}
                >
                  <option value="brand">الرسم الزجاجي لكود وورلد</option>
                  {projects
                    .filter((p) => p.slug && p.imageUrl && !p.phone)
                    .map((p) => (
                      <option key={p._id} value={p.slug}>
                        {p.titleAr}
                      </option>
                    ))}
                </select>
              </label>
              {field("label", "التعريف بالشركة", 60)}
              {field("first", "السطر الأول", 24)}
              <div className="ed-pair">
                {field("second", "السطر الثاني", 16)}
                {field("gold", "النص الذهبي", 16)}
              </div>
              {field("description", "وصف الشركة")}
              {field("action", "زر التواصل", 22)}
              {toggle("showFilm", "إظهار زر شاهد أعمالنا")}
            </>
          ) : section === 1 ? (
            <>
              {field("gallery", "عنوان المعرض")}
              <p>
                رتّب واجهات الويب. يبدأ عرض الفيديو بالمشروع الأول. تظهر واجهات
                الجوال تلقائيًا من المعرض.
              </p>
              {loading ? (
                <p>جارٍ تحميل المشاريع…</p>
              ) : (
                draft.projects.map((slug, i) => (
                  <div className="ed-project" key={slug}>
                    <select
                      aria-label={"المشروع " + (i + 1)}
                      value={slug}
                      onChange={(e) =>
                        change({
                          projects: draft.projects.map((s, j) =>
                            j === i ? e.target.value : s,
                          ),
                        })
                      }
                    >
                      {!choices.some((p) => p.slug === slug) && (
                        <option value={slug}>مشروع غير متاح</option>
                      )}
                      {choices.map((p) => (
                        <option
                          key={p._id}
                          value={p.slug}
                          disabled={
                            p.slug !== slug && draft.projects.includes(p.slug!)
                          }
                        >
                          {p.titleAr}
                        </option>
                      ))}
                    </select>
                    <button
                      disabled={!i}
                      aria-label="تقديم"
                      onClick={() => move(i, -1)}
                    >
                      <ArrowUp size={18} />
                    </button>
                    <button
                      disabled={i === draft.projects.length - 1}
                      aria-label="تأخير"
                      onClick={() => move(i, 1)}
                    >
                      <ArrowDown size={18} />
                    </button>
                  </div>
                ))
              )}
            </>
          ) : (
            <>
              {toggle("showLab", "عرض التجربة ثلاثية الأبعاد")}
              {toggle("showServices", "عرض الخدمات")}
              {field("services", "عنوان الخدمات")}
              {toggle("showPackages", "عرض الباقات")}
              {field("packages", "عنوان الباقات")}
              <p>
                هذه التغييرات تخص الرئيسية فقط. تظل صفحات الخدمات والباقات متاحة
                من القائمة.
              </p>
            </>
          )}
        </div>
        <footer>
          <p role="status">
            {notice ||
              (dirty
                ? "تعديلات غير محفوظة"
                : connected
                  ? "النسخة المتصلة"
                  : "معاينة محلية لا تؤثر على الموقع المنشور")}
          </p>
          <div>
            <button className="ed-save" onClick={save}>
              <Save size={17} />
              {connected ? "نشر" : "حفظ محلي"}
            </button>
            <button
              disabled={!dirty}
              onClick={() => {
                set(saved);
                say("");
              }}
            >
              تراجع
            </button>
            <button
              onClick={() => {
                set(defaults);
                say("تمت استعادة التصميم في المسودة.");
              }}
            >
              الافتراضي
            </button>
          </div>
        </footer>
      </aside>
      <section>
        <div className="ed-bar">
          <strong>معاينة مباشرة</strong>
          <button aria-pressed={!phone} onClick={() => setPhone(false)}>
            <Monitor size={18} />
            كمبيوتر
          </button>
          <button aria-pressed={phone} onClick={() => setPhone(true)}>
            <Smartphone size={18} />
            جوال
          </button>
        </div>
        <iframe
          ref={frame}
          title="معاينة الصفحة الرئيسية"
          className={phone ? "ed-phone" : ""}
          src="./preview.html?embedded"
          onLoad={() => {
            render();
            scroll();
          }}
        />
      </section>
    </main>
  );
}
