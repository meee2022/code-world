import { v } from "convex/values";
export const leadFields = {
  name: v.string(),
  project: v.string(),
  stage: v.number(),
  note: v.string(),
  update: v.string(),
  follow: v.string(),
  file: v.string(),
  invoice: v.optional(v.id("agencyDocuments")),
  source: v.optional(v.id("agencyContactRequests")),
};
export const stages = [
  "استفسار",
  "عرض السعر",
  "التصميم",
  "التطوير",
  "المراجعة",
  "التسليم",
];
export const eventType = v.union(
  v.literal("visit"),
  v.literal("project"),
  v.literal("film"),
  v.literal("estimate"),
  v.literal("simulator"),
);
export const topic = v.union(
  v.literal("home"),
  v.literal("catalog"),
  v.literal("pages"),
);
export function daysLeft(date: string, now = Date.now()) {
  return Math.round(
    (Date.parse(date) -
      Date.parse(new Date(now + 10800000).toISOString().slice(0, 10))) /
      86400000,
  );
}
