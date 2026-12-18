import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Activity, Archive, Send, Smartphone, RefreshCw } from "lucide-react";
import { api } from "../../convex/_generated/api";
import "./operationsPanel.css";

const stamp = (value: number) =>
  new Intl.DateTimeFormat("ar-QA", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Qatar",
  }).format(value);
const types: Record<string, string> = {
  monitor: "مراقبة",
  backup: "نسخة البيانات",
  server: "نسخة الخادم",
  store: "المتاجر",
  email: "البريد",
  whatsapp: "واتساب",
};
export default function OperationsPanel({ token }: { token: string }) {
  const data = useQuery(api.ops.state, { token });
  const scan = useMutation(api.ops.requestCheck),
    release = useMutation(api.ops.requestRelease);
  const [busy, setBusy] = useState(false),
    [note, setNote] = useState(""),
    [id, select] = useState(""),
    [tag, setTag] = useState("");
  if (!data) return <p role="status">جارٍ تحميل حالة التشغيل…</p>;
  const app = data.apps.find((a) => a.id === id);
  const backup = data.backup;
  async function run(job: () => Promise<unknown>, message: string) {
    setBusy(true);
    setNote("");
    try {
      await job();
      setNote(message);
    } catch (error) {
      setNote(
        error instanceof Error &&
          "data" in error &&
          typeof error.data === "string"
          ? error.data
          : "تعذر تنفيذ الطلب. راجع الاتصال وجلسة الإدارة.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="ops-panel">
      <div className="admin-section-heading">
        <div>
          <h2>التشغيل والتنبيهات</h2>
          <p>المواعيد بتوقيت الدوحة. آخر النتائج متاحة لكل خدمة متصلة.</p>
        </div>
        <button
          className="admin-button admin-button-primary"
          disabled={busy}
          onClick={() =>
            run(
              () => scan({ token }),
              "طُلب الفحص. سيُحدّث وقت النتيجة بعد اكتماله.",
            )
          }
        >
          <RefreshCw size={17} /> فحص الآن
        </button>
      </div>
      {note && (
        <p className="admin-feedback" role="status">
          {note}
        </p>
      )}
      <div className="ops-grid">
        <article className="admin-panel">
          <h3>
            <Activity /> استجابة المواقع
          </h3>
          <p>فحص HTTPS كل 10 دقائق. يُسجّل العطل بعد فشل فحصين متتاليين.</p>
          {data.sites.map(({ host, check }) => (
            <div className="ops-result" key={host}>
              <div>
                <bdi>{host}</bdi>
                <small>{check ? stamp(check.at) : "بانتظار أول فحص"}</small>
              </div>
              {check && (
                <div>
                  <span
                    data-state={
                      check.down ? "bad" : check.failures ? "wait" : "ok"
                    }
                  >
                    {check.down
                      ? "متعطل"
                      : check.failures
                        ? "إعادة تحقق"
                        : check.code >= 300
                          ? "إعادة توجيه"
                          : "يستجيب"}
                  </span>
                  <small dir="ltr">
                    {check.code || "—"} · {check.ms} ms
                  </small>
                </div>
              )}
            </div>
          ))}
          <details>
            <summary>إضافة مواقع للمراقبة</summary>
            <p>
              أضف أسماء الدومينات المصرّح بها إلى <code>OPS_HOSTS</code> في
              Convex، مفصولة بفواصل، دون مسارات. الحد 25 موقعًا شاملًا الموقع
              الرئيسي.
            </p>
          </details>
        </article>
        <article className="admin-panel">
          <h3>
            <Archive /> النسخ الاحتياطي
          </h3>
          <p>
            بيانات Convex وملفاتها على جهاز الإدارة. يحتاج النسخ المحلي إلى
            تشغيل الجهاز وتسجيل الدخول.
          </p>
          <div className="ops-result">
            <div>
              آخر محاولة
              <small>{backup ? stamp(backup.at) : "لم تُسجّل نسخة بعد"}</small>
            </div>
            <span
              data-state={
                !backup
                  ? "wait"
                  : !backup.ok
                    ? "bad"
                    : Date.now() - backup.at > 36 * 3600000
                      ? "wait"
                      : "ok"
              }
            >
              {!backup
                ? "بانتظار النسخ"
                : !backup.ok
                  ? "فشلت"
                  : Date.now() - backup.at > 36 * 3600000
                    ? "متأخرة"
                    : "تم التحقق"}
            </span>
          </div>
          <details>
            <summary>مكان النسخ وخوادم العملاء</summary>
            <p>
              النسخ المشفرة داخل <bdi>%LOCALAPPDATA%\CodeWorld\Backups</bdi> على
              جهاز الإدارة. تُضاف خوادم العملاء من إعدادات SSH المحلية ويظهر
              سجلها أدناه.
            </p>
          </details>
        </article>
        <article className="admin-panel">
          <h3>
            <Send /> قنوات التنبيه
          </h3>
          <p>
            تنبيهات انقطاع الموقع وعودته، وملخص المواعيد القريبة والمتأخرة
            الساعة 9 صباحًا عند وجود متابعة.
          </p>
          {(["email", "whatsapp"] as const).map((k) => (
            <div className="ops-result" key={k}>
              <strong>{types[k]}</strong>
              <span data-state={data.channels[k] ? "ok" : "wait"}>
                {data.channels[k] ? "مُعدّة" : "تحتاج ربط"}
              </span>
            </div>
          ))}
          <details>
            <summary>متطلبات الربط</summary>
            <p>
              البريد عبر Resend يحتاج عنوان إرسال موثّقًا. واتساب يحتاج رقم
              أعمال وقالبًا معتمدًا بمتغير نصي واحد. تُحفظ بيانات الربط والمستلم
              في إعدادات الخادم فقط.
            </p>
          </details>
        </article>
        <article className="admin-panel">
          <h3>
            <Smartphone /> رفع إصدار للتجربة
          </h3>
          <p>
            اختر تطبيقًا له مستودع GitHub ونسخة موقّعة، ثم أدخل وسم الإصدار.
            الرفع إلى TestFlight أو مسار Google Play الداخلي.
          </p>
          <label>
            التطبيق
            <select
              value={id}
              onChange={(e) => {
                select(e.target.value);
                setTag("");
                setNote("");
              }}
            >
              <option value="">اختر تطبيقًا</option>
              {data.apps.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            وسم الإصدار
            <input
              dir="ltr"
              maxLength={60}
              placeholder="v1.0.0"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
            />
          </label>
          {!data.channels.stores ? (
            <p>يلزم ربط GitHub وإعداد مسار الرفع في مستودع التطبيق.</p>
          ) : app && !app.repo ? (
            <p>المستودع غير مرتبط أو غير مصرح به.</p>
          ) : null}
          <div className="admin-actions">
            {(["ios", "android"] as const).map((platform) => (
              <button
                key={platform}
                className="admin-button"
                disabled={
                  busy ||
                  !app?.repo ||
                  !data.channels.stores ||
                  !app.platforms.includes(platform) ||
                  !tag.trim()
                }
                onClick={() => {
                  if (
                    app &&
                    confirm(
                      "تأكيد إرسال " +
                        tag +
                        " من " +
                        app.repo +
                        " للاختبار على " +
                        platform +
                        "؟",
                    )
                  )
                    void run(
                      () =>
                        release({
                          token,
                          id: app.id,
                          platform,
                          tag: tag.trim(),
                        }),
                      "أُضيف طلب الرفع. تابع النتيجة في سجل التشغيل وGitHub Actions.",
                    );
                }}
              >
                {platform === "ios" ? "TestFlight" : "Google Play"}
              </button>
            ))}
          </div>
          <a href="/admin?section=registry">إدارة التطبيقات والمستودعات</a>
          {app?.repo && (
            <a
              href={"https://github.com/" + app.repo + "/actions"}
              target="_blank"
              rel="noreferrer"
            >
              متابعة الرفع في GitHub
            </a>
          )}
        </article>
      </div>
      <article className="admin-panel">
        <h3>سجل التشغيل</h3>
        {!data.history.length && (
          <p>ستظهر هنا تغيّرات حالة المواقع ومحاولات النسخ والإرسال والرفع.</p>
        )}
        {data.history.map((r) => (
          <div key={r._id} className="ops-result">
            <div>
              <strong>{types[r.type] ?? r.type}</strong> ·{" "}
              <bdi>{r.subject}</bdi>
              <small>{stamp(r.at)}</small>
            </div>
            <span data-state={r.ok ? "ok" : "bad"}>
              <bdi>{r.detail}</bdi>
            </span>
          </div>
        ))}
      </article>
    </section>
  );
}
