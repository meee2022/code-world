import { PagesEditor } from "./pages";
import { FileText } from "lucide-react";
import { useState, useEffect } from "react";
import { useMutation, useQuery } from "convex/react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { makeFunctionReference, type FunctionReturnType } from "convex/server";
import {
  Users,
  ChartColumn,
  CalendarClock,
  Layers,
  Monitor,
  ArrowUpLeft,
} from "lucide-react";
import { connected, hub, local, storeLocal, type Count } from "./catalog";
import { CatalogEditor } from "./CatalogEditor";
import { api } from "../../convex/_generated/api";
import { stages, daysLeft } from "../../shared/work";
import type { Id } from "../../convex/_generated/dataModel";
import { useProjects } from "../hooks/useProjects";
import Logo from "../components/Logo";
import { Editor } from "../preview/Editor";
import "./hub.css";
import { hubTabs } from "../admin/navigation";

type Data = FunctionReturnType<typeof hub.overview>;
type Client = NonNullable<FunctionReturnType<typeof hub.portal>>;
type Lead = Data["leads"][number];
const fresh = {
  name: "",
  project: "",
  stage: 0,
  follow: "",
  note: "",
  update: "",
  file: "",
  invoice: undefined as Id<"agencyDocuments"> | undefined,
  source: undefined as Id<"agencyContactRequests"> | undefined,
};
type Draft = typeof fresh;
const date = (days: number) =>
  new Date(Date.now() + 10800000 + days * 86400000).toISOString().slice(0, 10);
const sample = {
  ...fresh,
  name: "عميل تجريبي",
  project: "متجر الوجبات",
  stage: 3,
  follow: date(2),
  update: "اكتمل تصميم صفحات المتجر. نعمل حاليًا على ربط سلّة الطلبات.",
  _id: "demo",
  shared: true,
  updated: 0,
  _creationTime: 0,
} as Lead;
const demo = (): Data => ({
  leads: local("leads", [sample]),
  sites: [],
  invoices: [],
  renewals: local("renewals", [
    {
      name: "استضافة المتجر التجريبي",
      due: date(6),
      _id: "hosting",
      _creationTime: 0,
    },
    {
      name: "صيانة التطبيق التجريبي",
      due: date(19),
      _id: "app",
      _creationTime: 0,
    },
  ] as Data["renewals"]),
  events: local("events", []),
});
const validate = makeFunctionReference<"query", { token: string }, boolean>(
  "adminAuth:validate",
);
export function PrivateView({ editor = false }: { editor?: boolean }) {
  const [params] = useSearchParams();
  const index = Math.max(0, hubTabs.indexOf(params.get("tab") ?? ""));
  const returnTo = editor ? "editor" : hubTabs[index];
  const token = connected
    ? localStorage.getItem("afkar_admin_token") || ""
    : "";
  const valid = useQuery(validate, token ? { token } : "skip");
  const home = useQuery(
    hub.content,
    connected && editor ? { topic: "home" } : "skip",
  );
  if (connected && (!valid || (editor && home === undefined)))
    return (
      <div className="hub hub-access container section">
        <Logo size={22} />
        {!token || valid === false ? (
          <>
            <h1>{editor ? "تحرير الرئيسية" : "مركز الإدارة"}</h1>
            <a
              className="button hub-primary"
              href={"/admin?returnTo=" + returnTo}
            >
              تسجيل دخول الإدارة
            </a>
          </>
        ) : (
          "جارٍ تحميل اللوحة…"
        )}
      </div>
    );
  return editor ? (
    <Editor
      token={token}
      initial={home ? JSON.parse(home.json) : undefined}
      revision={home?.revision ?? 0}
    />
  ) : (
    <Hub token={token} />
  );
}

function Hub({ token }: { token: string }) {
  const remote = useQuery(hub.overview, connected ? { token } : "skip");
  const leads = useQuery(api.contact.list, connected ? { token } : "skip");
  const [sandbox, refresh] = useState(demo);
  const [params, setParams] = useSearchParams();
  const tab = Math.max(0, hubTabs.indexOf(params.get("tab") ?? "clients"));
  const data = remote ?? sandbox;
  const alerts =
    [...data.sites, ...data.renewals].filter((x) => daysLeft(x.due) <= 30)
      .length +
    data.leads.filter((l) => l.stage < 5 && daysLeft(l.follow) <= 1).length;
  useEffect(() => {
    if (connected) return;
    const reload = () => refresh(demo());
    window.addEventListener("storage", reload);
    window.addEventListener("cw-change", reload);
    return () => {
      window.removeEventListener("storage", reload);
      window.removeEventListener("cw-change", reload);
    };
  }, []);
  const titles = [
    "متابعة العملاء",
    "الخدمات والباقات",
    "التجديدات والمتابعة",
    "تحليلات الموقع",
    "محتوى الصفحات",
  ];
  const icons = [Users, Layers, CalendarClock, ChartColumn, FileText];
  if (connected && !remote) return <p>جارٍ تحميل البيانات…</p>;
  return (
    <main className="hub hub-workspace">
      <header>
        <div className="container hub-row">
          <Link to="/">
            <Logo size={18} />
          </Link>
          <strong>مركز الإدارة</strong>
          {connected && <a href="/admin">الإدارة الرئيسية</a>}
          <Link to="/editor">
            تحرير الرئيسية <Monitor size={18} />
          </Link>
          <Link to="/" target="_blank">
            الموقع <ArrowUpLeft size={18} />
          </Link>
        </div>
      </header>
      <div className="container hub-main">
        {!connected && (
          <p className="hub-demo">
            نسخة تجريبية على هذا المتصفح. استخدم بيانات وهمية فقط.
          </p>
        )}
        <nav aria-label="أقسام مركز الإدارة">
          {titles.map((t, i) => {
            const Icon = icons[i];
            return (
              <button
                key={i}
                aria-pressed={i === tab}
                onClick={() => {
                  setParams(i ? { tab: hubTabs[i] } : {});
                  if (!connected) refresh(demo());
                }}
              >
                <Icon size={19} />
                {t}
                {i === 2 && alerts > 0 && <b>{alerts}</b>}
              </button>
            );
          })}
        </nav>
        <div className="hub-heading">
          <h1>{titles[tab]}</h1>
          {tab === 0 && <span>{data.leads.length} مشروع</span>}
          {tab === 2 && <span>{alerts} تنبيهات</span>}
        </div>
        {tab === 4 ? (
          <PagesEditor token={token} />
        ) : tab === 0 ? (
          <CRM data={data} token={token} contacts={leads ?? []} />
        ) : tab === 1 ? (
          <CatalogEditor token={token} />
        ) : tab === 2 ? (
          <Renewals data={data} token={token} />
        ) : (
          <Analytics events={data.events} />
        )}
      </div>
    </main>
  );
}
type Props = { data: Data; token: string };
function CRM({
  data,
  token,
  contacts,
}: Props & {
  contacts: {
    _id: Id<"agencyContactRequests">;
    name: string;
    phone: string;
    service?: string;
    message: string;
  }[];
}) {
  const saveLead = useMutation(hub.save),
    share = useMutation(hub.share);
  const [draft, set] = useState<Draft>(fresh);
  const [id, select] = useState<Lead["_id"]>();
  const [query, search] = useState("");
  const [status, say] = useState("");
  const [url, link] = useState("");
  const [busy, lock] = useState(false);
  const current = data.leads.find((x) => x._id === id);
  function edit(row?: Lead) {
    select(row?._id);
    link("");
    say("");
    set(
      row
        ? {
            name: row.name,
            project: row.project,
            stage: row.stage,
            note: row.note,
            follow: row.follow,
            update: row.update,
            file: row.file,
            invoice: row.invoice,
            source: row.source,
          }
        : fresh,
    );
  }
  function patch(x: Partial<Draft>) {
    set({ ...draft, ...x });
    say("");
  }
  async function save() {
    if (
      !draft.name.trim() ||
      !draft.project.trim() ||
      (draft.file && !/^https:\/\/[^\s]+$/i.test(draft.file))
    )
      return say("راجع اسم العميل والمشروع ورابط التسليم الآمن.");
    lock(true);
    try {
      if (connected) select(await saveLead({ token, id, data: draft }));
      else {
        const row = {
          ...draft,
          _id: id || crypto.randomUUID(),
          _creationTime: Date.now(),
          updated: Date.now(),
          shared: current?.shared ?? false,
        } as Lead;
        storeLocal("leads", [
          row,
          ...data.leads.filter((l) => l._id !== row._id),
        ]);
        select(row._id);
      }
      say("تم حفظ المشروع.");
      link("");
    } catch {
      say("تعذّر الحفظ. راجع بيانات العميل والفاتورة والجلسة.");
    } finally {
      lock(false);
    }
  }
  async function issue(enable: boolean) {
    if (!id) return;
    lock(true);
    try {
      const secret = connected ? await share({ token, id, enable }) : id;
      if (!connected)
        storeLocal(
          "leads",
          data.leads.map((l) => (l._id === id ? { ...l, shared: enable } : l)),
        );
      link(
        enable ? location.origin + "/preview.html#/client?key=" + secret : "",
      );
      say(
        enable
          ? connected
            ? "رابط خاص صالح لسبعة أيام. أُلغي أي رابط سابق."
            : "الرابط التجريبي يعمل في هذا المتصفح فقط."
          : "تم إلغاء الوصول.",
      );
    } catch {
      say("تعذّر تحديث الوصول.");
    } finally {
      lock(false);
    }
  }
  return (
    <div className="hub-split">
      <div className="hub-list">
        <button className="hub-primary" onClick={() => edit()}>
          + مشروع جديد
        </button>
        <input
          aria-label="بحث العملاء"
          placeholder="بحث بالاسم أو المشروع"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        {data.leads
          .filter((r) =>
            (r.name + r.project).toLowerCase().includes(query.toLowerCase()),
          )
          .map((r) => (
            <button
              key={r._id}
              aria-pressed={id === r._id}
              onClick={() => edit(r)}
            >
              <strong>{r.project}</strong>
              <small>
                {r.name} · {stages[r.stage]}
              </small>
            </button>
          ))}
        {contacts
          .filter(
            (c) =>
              !data.leads.some((l) => l.source === c._id) &&
              [c.name, c.service, c.phone]
                .join(" ")
                .toLowerCase()
                .includes(query.trim().toLowerCase()),
          )
          .map((c) => (
            <button
              key={c._id}
              onClick={() => {
                edit();
                set({
                  ...fresh,
                  name: c.name,
                  source: c._id,
                  project: c.service || "",
                  note: c.message,
                });
              }}
            >
              استفسار · {c.name}
            </button>
          ))}
        {!connected && (
          <Link to="/client?key=demo" target="_blank">
            فتح بوابة العميل التجريبية ↖
          </Link>
        )}
      </div>
      <div className="hub-paper">
        <h2>{id ? "تفاصيل المشروع" : "إضافة مشروع"}</h2>
        <div className="hub-pair">
          <label>
            اسم العميل
            <input
              value={draft.name}
              onChange={(e) =>
                patch({ name: e.target.value, invoice: undefined })
              }
            />
          </label>
          <label>
            المشروع
            <input
              value={draft.project}
              onChange={(e) => patch({ project: e.target.value })}
            />
          </label>
          <label>
            مرحلة المشروع
            <select
              value={draft.stage}
              onChange={(e) => patch({ stage: +e.target.value })}
            >
              {stages.map((s, i) => (
                <option key={s} value={i}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label>
            موعد المتابعة
            <input
              type="date"
              value={draft.follow}
              onChange={(e) => patch({ follow: e.target.value })}
            />
          </label>
        </div>
        <label>
          ملاحظات داخلية
          <textarea
            value={draft.note}
            onChange={(e) => patch({ note: e.target.value })}
          />
        </label>
        <h3>ما يظهر للعميل</h3>
        <label>
          آخر تحديث
          <textarea
            value={draft.update}
            onChange={(e) => patch({ update: e.target.value })}
          />
        </label>
        <label>
          رابط ملفات التسليم
          <input
            dir="ltr"
            type="url"
            placeholder="https://"
            value={draft.file}
            onChange={(e) => patch({ file: e.target.value })}
          />
        </label>
        {connected && (
          <label>
            فاتورة صادرة باسم العميل
            <select
              value={draft.invoice || ""}
              onChange={(e) =>
                patch({
                  invoice: (e.target.value as Draft["invoice"]) || undefined,
                })
              }
            >
              <option value="">بدون فاتورة</option>
              {data.invoices
                .filter((x) => x.label.startsWith(draft.name + " · "))
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.label}
                  </option>
                ))}
            </select>
          </label>
        )}
        <div className="hub-row">
          <button className="hub-primary" disabled={busy} onClick={save}>
            حفظ المشروع
          </button>
          {id && (
            <button disabled={busy} onClick={() => issue(true)}>
              إنشاء رابط للنسخة المحفوظة
            </button>
          )}
          {current?.shared && (
            <button disabled={busy} onClick={() => issue(false)}>
              إلغاء الوصول
            </button>
          )}
        </div>
        <p role="status">{status}</p>
        {url && (
          <>
            <input
              aria-label="رابط العميل"
              dir="ltr"
              readOnly
              value={url}
              onFocus={(e) => e.target.select()}
            />
            <a href={url} target="_blank" rel="noreferrer">
              فتح البوابة ↖
            </a>
          </>
        )}
      </div>
    </div>
  );
}
function Renewals({ token, data }: Props) {
  const [name, set] = useState(""),
    [due, dateSet] = useState(""),
    [id, pick] = useState<Id<"studioRenewals">>(),
    [note, say] = useState("");
  const save = useMutation(hub.renewal);
  const rows = [
    ...data.sites,
    ...data.renewals,
    ...data.leads
      .filter((l) => l.follow && l.stage < 5)
      .map((l) => ({ name: "متابعة · " + l.project, due: l.follow })),
  ].sort((a, b) => a.due.localeCompare(b.due));
  async function submit() {
    if (!name.trim() || !due) return say("أكمل الاسم والتاريخ.");
    try {
      if (connected) await save({ token, id, name, due });
      else
        storeLocal("renewals", [
          { _id: id || crypto.randomUUID(), name, due },
          ...data.renewals.filter((x) => x._id !== id),
        ]);
      pick(undefined);
      set("");
      dateSet("");
      say("تم حفظ الموعد.");
    } catch {
      say("تعذر حفظ الموعد.");
    }
  }
  return (
    <div className="hub-split">
      <div className="hub-paper">
        <h2>{id ? "تعديل الموعد" : "موعد جديد"}</h2>
        <label>
          الخدمة أو الدومين
          <input value={name} onChange={(e) => set(e.target.value)} />
        </label>
        <label>
          التاريخ
          <input
            type="date"
            value={due}
            onChange={(e) => dateSet(e.target.value)}
          />
        </label>
        <button className="hub-primary" onClick={submit}>
          حفظ الموعد
        </button>
        <p role="status">{note}</p>
      </div>
      <div className="hub-paper">
        <h2>جدول المواعيد</h2>
        <p>
          تظهر التنبيهات داخل اللوحة قبل التجديد بثلاثين يومًا وقبل متابعة
          العميل بيوم.
        </p>
        {rows.map((row, i) => {
          const left = daysLeft(row.due);
          return (
            <div className="hub-line hub-due" data-urgent={left <= 30} key={i}>
              <strong>{row.name}</strong>
              <time dir="ltr">{row.due}</time>
              {"registryId" in row && (
                <a
                  href={
                    "/admin?section=registry&record=" +
                    encodeURIComponent(String(row.registryId))
                  }
                >
                  فتح السجل
                </a>
              )}
              <b>
                {left < 0
                  ? "متأخر " + -left + " يوم"
                  : left === 0
                    ? "اليوم"
                    : "بعد " + left + " يوم"}
              </b>
              {"_id" in row && (
                <button
                  onClick={() => {
                    pick(row._id as Id<"studioRenewals">);
                    set(row.name);
                    dateSet(row.due);
                    say("");
                  }}
                >
                  تعديل
                </button>
              )}
            </div>
          );
        })}
        {!rows.length && <p>لا توجد مواعيد مسجلة.</p>}
      </div>
    </div>
  );
}
function Analytics({ events }: { events: Count[] }) {
  const [period, set] = useState(7);
  const { projects } = useProjects();
  const rows = events.filter((e) => e.day >= date(1 - period));
  const sum = (key: string) =>
    rows.filter((e) => e.kind === key).reduce((s, e) => s + e.count, 0);
  const totals = projects
    .map((p) => ({
      name: p.titleAr,
      n: rows.filter((e) => e.slug === p.slug).reduce((s, e) => s + e.count, 0),
    }))
    .filter((x) => x.n)
    .sort((a, b) => b.n - a.n);
  return (
    <div className="hub-paper">
      <label>
        فترة التقرير
        <select value={period} onChange={(e) => set(+e.target.value)}>
          <option value={1}>اليوم</option>
          <option value={7}>آخر 7 أيام</option>
          <option value={30}>آخر 30 يومًا</option>
        </select>
      </label>
      <div className="hub-metrics">
        {Object.entries({
          visit: "زيارات الرئيسية",
          film: "فتح الفيديو",
          project: "تفاصيل مشروع",
          estimate: "طلب تقدير",
          simulator: "تجربة التطبيق",
        }).map(([k, v]) => (
          <div key={k}>
            <strong>{sum(k)}</strong>
            {v}
          </div>
        ))}
      </div>
      <h2>أكثر المشاريع تفاعلًا</h2>
      <p>
        مرات فتح التفاصيل والفيديو، ويُحتسب تكرار الزيارة.{" "}
        {connected ? "" : "البيانات تخص هذا المتصفح فقط."}
      </p>
      {totals.map((r) => (
        <div className="hub-line" key={r.name}>
          <bdi>{r.name}</bdi>
          <meter min="0" max={totals[0].n} value={r.n} />
          <b>{r.n}</b>
        </div>
      ))}
      {!totals.length && (
        <Link to="/portfolio">افتح مشروعًا من المعرض لبدء القياس</Link>
      )}
    </div>
  );
}

export function Portal() {
  const secret = new URLSearchParams(useLocation().search).get("key") || "";
  const get = useMutation(hub.portal);
  const [value, set] = useState<Client | null>();
  useEffect(() => {
    let alive = true;
    if (connected) {
      get({ secret })
        .then((v) => alive && set(v))
        .catch(() => alive && set(null));
    } else {
      const r = demo().leads.find((l) => l._id === secret && l.shared);
      set(
        r
          ? {
              name: r.name,
              stage: r.stage,
              project: r.project,
              update: r.update,
              file: r.file,
              bill:
                r._id === "demo"
                  ? {
                      number: "DEMO-01",
                      total: 1500,
                      status: "sent",
                      due: date(14),
                    }
                  : null,
            }
          : null,
      );
    }
    return () => {
      alive = false;
    };
  }, [secret, get]);
  return (
    <main className="hub container section">
      <Link to="/">
        <Logo size={22} />
      </Link>
      <h1>بوابة العميل</h1>
      {!connected && <p className="hub-demo">مشروع تجريبي وبيانات توضيحية</p>}
      {!value ? (
        <p>
          {value === undefined
            ? "جارٍ التحقق…"
            : "الرابط غير متاح. اطلب رابطًا جديدًا من كود وورلد."}
        </p>
      ) : (
        <>
          <div className="hub-banner">
            <small>أهلًا {value.name}</small>
            <h2>{value.project}</h2>
            <p>{value.update || "لا توجد تحديثات بعد."}</p>
          </div>
          <div className="hub-split">
            <div className="hub-paper">
              <h2>تقدّم المشروع</h2>
              {stages.map((stage, i) => (
                <div
                  key={i}
                  className="hub-step"
                  aria-current={i === value.stage ? "step" : undefined}
                >
                  {i < value.stage ? "✓" : i + 1}　{stage}{" "}
                  {i === value.stage ? "· المرحلة الحالية" : ""}
                </div>
              ))}
            </div>
            <div className="hub-paper">
              <h2>ملفات التسليم</h2>
              {value.file && /^https:\/\//i.test(value.file) ? (
                <a href={value.file} target="_blank" rel="noreferrer">
                  فتح الملفات ↖
                </a>
              ) : (
                <p>لم تتم مشاركة ملفات حتى الآن.</p>
              )}
              <h2>الفاتورة</h2>
              {value.bill ? (
                <>
                  <strong>
                    {value.bill.number} ·{" "}
                    {value.bill.total.toLocaleString("ar-QA")} ر.ق
                  </strong>
                  <p>
                    {value.bill.status === "paid" ? "مدفوعة" : "صادرة"}{" "}
                    {value.bill.due && " · الاستحقاق " + value.bill.due}
                  </p>
                </>
              ) : (
                <p>لا توجد فاتورة مشتركة.</p>
              )}
            </div>
          </div>
        </>
      )}
    </main>
  );
}
