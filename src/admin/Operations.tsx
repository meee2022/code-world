import { CheckCircle2, ClipboardList, Plus, Trash2 } from "lucide-react";
import {
  checklist,
  emptyOperations,
  labelFor,
  platforms,
  taskTypes,
  technicalFields,
  type Operations,
  type Task,
} from "../../shared/operations";
import { renewalDays } from "../../shared/siteRegistry";
import "./operations.css";

const toggle = (values: string[], key: string) =>
  values.includes(key) ? values.filter((x) => x !== key) : [...values, key];
export function OperationsEditor({
  value = emptyOperations(),
  onChange,
}: {
  value?: Operations;
  onChange: (next: Operations) => void;
}) {
  const change = (patch: Partial<Operations>) =>
    onChange({ ...value, ...patch });
  const task = (index: number, patch: Partial<Task>) =>
    change({
      tasks: value.tasks.map((t, i) => (i === index ? { ...t, ...patch } : t)),
    });
  const fields = (keys: string[]) => (
    <div className="registry-form-grid">
      {keys.map((k) => (
        <div className="registry-field" key={k}>
          <label htmlFor={"op-" + k}>{labelFor(technicalFields, k)}</label>
          <input
            id={"op-" + k}
            dir={k === "owner" ? "auto" : "ltr"}
            type={k.endsWith("Url") ? "url" : "text"}
            maxLength={k.endsWith("Url") ? 1000 : 180}
            value={value.fields[k] ?? ""}
            placeholder={k.endsWith("Url") ? "https://" : undefined}
            onChange={(e) =>
              change({ fields: { ...value.fields, [k]: e.target.value } })
            }
          />
        </div>
      ))}
    </div>
  );
  return (
    <fieldset className="op-edit">
      <legend>المنصات والتشغيل</legend>
      <div className="op-platforms">
        {Object.entries(platforms).map(([k, title]) => (
          <button
            type="button"
            key={k}
            aria-pressed={value.platforms.includes(k)}
            onClick={() => change({ platforms: toggle(value.platforms, k) })}
          >
            {title}
          </button>
        ))}
      </div>
      <p>
        اختر كل المنصات المطلوبة. احفظ كلمات المرور ومفاتيح التوقيع في مدير
        كلمات المرور فقط.
      </p>
      {fields(["owner", "stack", "version", "branch"])}
      {["ios", "android"].map(
        (os) =>
          (value.platforms.includes(os) ||
            Object.keys(value.fields).some(
              (k) => k.startsWith(os) && value.fields[k],
            )) && (
            <div key={os}>
              <h4>
                نشر تطبيق <bdi>{labelFor(platforms, os)}</bdi>
              </h4>
              {fields([os + "Id", os + "Build", os + "Url"])}
            </div>
          ),
      )}
      <details>
        <summary>روابط الاختبار والإدارة والنسخ الاحتياطي</summary>
        {fields([
          "stagingUrl",
          "apiUrl",
          "adminUrl",
          "monitorUrl",
          "backupUrl",
          "privacyUrl",
        ])}
      </details>
      <details open={value.tasks.length > 0}>
        <summary>المهام ومواعيد الصيانة ({value.tasks.length})</summary>
        {value.tasks.map((t, i) => (
          <div key={i} className="op-task">
            <div className="registry-form-grid">
              <label className="registry-field">
                النوع
                <select
                  value={t.kind}
                  onChange={(e) => task(i, { kind: e.target.value })}
                >
                  {Object.entries(taskTypes).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label className="registry-field">
                المطلوب
                <input
                  required
                  pattern=".*\S.*"
                  maxLength={160}
                  value={t.title}
                  onChange={(e) => task(i, { title: e.target.value })}
                />
              </label>
              <label className="registry-field">
                المسؤول
                <input
                  maxLength={100}
                  value={t.owner}
                  onChange={(e) => task(i, { owner: e.target.value })}
                />
              </label>
              <label className="registry-field">
                الموعد
                <input
                  type="date"
                  value={t.due}
                  onChange={(e) => task(i, { due: e.target.value })}
                />
              </label>
            </div>
            <div className="op-line">
              <label>
                <input
                  type="checkbox"
                  checked={t.done}
                  onChange={() => task(i, { done: !t.done })}
                />{" "}
                مكتملة
              </label>
              <button
                type="button"
                aria-label={"حذف المهمة " + (i + 1)}
                onClick={() =>
                  change({ tasks: value.tasks.filter((_, n) => n !== i) })
                }
              >
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        ))}
        <button
          type="button"
          className="registry-button"
          disabled={value.tasks.length >= 50}
          onClick={() =>
            change({
              tasks: [
                ...value.tasks,
                {
                  title: "",
                  owner: "",
                  due: "",
                  kind: "maintenance",
                  done: false,
                },
              ],
            })
          }
        >
          <Plus size={18} />
          إضافة مهمة
        </button>
        <p>المهام المفتوحة ذات الموعد تظهر في جدول التجديدات والمتابعة.</p>
      </details>
      <details>
        <summary>
          قائمة التسليم ({value.checked.length} من{" "}
          {Object.keys(checklist).length})
        </summary>
        {Object.entries(checklist).map(([k, label]) => (
          <label className="op-check" key={k}>
            <input
              type="checkbox"
              checked={value.checked.includes(k)}
              onChange={() => change({ checked: toggle(value.checked, k) })}
            />
            {label}
          </label>
        ))}
      </details>
    </fieldset>
  );
}

export function OperationsDetails({ value }: { value: Operations }) {
  const count = Object.keys(checklist).length;
  const open = value.tasks.filter((t) => !t.done);
  return (
    <section className="registry-detail-section op-details">
      <h4>
        <ClipboardList size={19} /> التشغيل والتسليم
      </h4>
      <div className="op-platforms">
        {value.platforms.map((k) => (
          <span key={k}>{labelFor(platforms, k)}</span>
        ))}
      </div>
      <dl>
        {Object.entries(value.fields)
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div className="registry-detail-value" key={k}>
              <dt>{labelFor(technicalFields, k)}</dt>
              <dd>
                {k.endsWith("Url") ? (
                  <a href={v} target="_blank" rel="noreferrer">
                    <bdi>{v}</bdi>
                  </a>
                ) : (
                  <bdi>{v}</bdi>
                )}
              </dd>
            </div>
          ))}
      </dl>
      <details>
        <summary>
          التسليم · {value.checked.length} من {count}
        </summary>
        {Object.entries(checklist).map(([k, title]) => (
          <div key={k} className="op-line">
            {title}
            <b>{value.checked.includes(k) ? "تم" : "بانتظار التنفيذ"}</b>
          </div>
        ))}
      </details>
      <progress
        aria-label="تقدم التسليم"
        value={value.checked.length}
        max={count}
      />
      {value.tasks.length > 0 && (
        <>
          <h4>المهام المفتوحة ({open.length})</h4>
          {[...value.tasks]
            .sort(
              (a, b) =>
                Number(a.done) - Number(b.done) ||
                (a.due || "9999").localeCompare(b.due || "9999"),
            )
            .map((t, i) => {
              const left = renewalDays(t.due);
              return (
                <div className="op-line" key={i}>
                  <div>
                    <strong>
                      {labelFor(taskTypes, t.kind)} · {t.title}
                    </strong>
                    {t.owner && <p>{t.owner}</p>}
                  </div>
                  {t.done ? (
                    <b>
                      <CheckCircle2 size={16} /> مكتملة
                    </b>
                  ) : (
                    <time
                      className={left !== null && left <= 30 ? "op-soon" : ""}
                    >
                      {left !== null && left < 0 ? "متأخر · " : ""}
                      <bdi>{t.due || "بدون موعد"}</bdi>
                    </time>
                  )}
                </div>
              );
            })}
        </>
      )}
    </section>
  );
}
