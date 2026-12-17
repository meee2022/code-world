export const platforms = { web: "موقع", ios: "iOS", android: "Android" };
export const technicalFields = {
  owner: "مسؤول المشروع",
  stack: "التقنيات المستخدمة",
  version: "الإصدار الحالي",
  branch: "فرع الإنتاج",
  stagingUrl: "بيئة الاختبار",
  apiUrl: "واجهة البرمجة API",
  adminUrl: "لوحة إدارة المشروع",
  monitorUrl: "مراقبة الأعطال",
  backupUrl: "لوحة النسخ الاحتياطي",
  privacyUrl: "سياسة الخصوصية",
  iosId: "Bundle ID",
  iosUrl: "App Store",
  iosBuild: "رقم بناء iOS",
  androidId: "Package name",
  androidUrl: "Google Play",
  androidBuild: "رمز إصدار Android",
};
export const checklist = {
  scope: "اعتماد نطاق العمل",
  testing: "اختبار الوظائف والشاشات",
  privacy: "مراجعة الخصوصية والصلاحيات",
  backup: "اختبار استعادة النسخة الاحتياطية",
  release: "التحقق من النسخة المنشورة",
  transfer: "تسليم الملفات ونقل الصلاحيات",
  approval: "اعتماد العميل للتسليم",
};
export const taskTypes = {
  release: "إصدار",
  maintenance: "صيانة",
  hosting: "استضافة",
  certificate: "شهادة SSL",
  backup: "نسخة احتياطية",
  account: "حساب مطوّر",
  support: "دعم",
  other: "مهمة",
};
export type Task = {
  title: string;
  owner: string;
  due: string;
  done: boolean;
  kind: string;
};
export type Operations = {
  platforms: string[];
  fields: Record<string, string>;
  checked: string[];
  tasks: Task[];
};
export const emptyOperations = (): Operations => ({
  platforms: [],
  fields: {},
  checked: [],
  tasks: [],
});
export const labelFor = (map: Record<string, string>, key: string) => map[key];
export function checkOperations(value: unknown): value is Operations {
  if (!value || typeof value !== "object") return false;
  const { platforms: p, fields, checked, tasks } = value as Operations;
  const keys = (items: string[], map: object) =>
    Array.isArray(items) &&
    items.length === new Set(items).size &&
    items.every(
      (k) =>
        typeof k === "string" && Object.prototype.hasOwnProperty.call(map, k),
    );
  return (
    keys(p, platforms) &&
    keys(checked, checklist) &&
    !!fields &&
    typeof fields === "object" &&
    !Array.isArray(fields) &&
    Object.entries(fields).every(
      ([k, v]) =>
        Object.prototype.hasOwnProperty.call(technicalFields, k) &&
        typeof v === "string" &&
        v.length <= (k.endsWith("Url") ? 1000 : 180),
    ) &&
    Array.isArray(tasks) &&
    tasks.length <= 50 &&
    tasks.every(
      (t) =>
        t &&
        typeof t.title === "string" &&
        t.title.trim() &&
        t.title.length <= 160 &&
        typeof t.owner === "string" &&
        t.owner.length <= 100 &&
        typeof t.due === "string" &&
        typeof t.kind === "string" &&
        Object.prototype.hasOwnProperty.call(taskTypes, t.kind) &&
        typeof t.done === "boolean",
    )
  );
}
