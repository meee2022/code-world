import { pageDefaults } from "../shared/pages";
import { registryDeadlines } from "../shared/siteRegistry";
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireAdmin } from "./adminAuth";
import { consumeLimit, hash } from "./security";
import { leadFields, topic, eventType, stages } from "../shared/work";
import { defaults } from "../shared/home";
import { PACKAGES } from "../shared/plans";

const auth = { token: v.string() };
function checkedDate(s: string) {
  return (
    /^\d{4}-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().startsWith(s)
  );
}
function matches(sample: unknown, value: unknown): boolean {
  if (Array.isArray(sample))
    return (
      Array.isArray(value) &&
      value.length > 0 &&
      value.length <= 40 &&
      value.every((x) => matches(sample[0], x))
    );
  if (sample && typeof sample === "object")
    return (
      !!value &&
      typeof value === "object" &&
      Object.keys(sample).length === Object.keys(value).length &&
      Object.entries(sample).every(([k, v]) =>
        matches(v, (value as Record<string, unknown>)[k]),
      )
    );
  return (
    typeof sample === typeof value &&
    (typeof value !== "string" || value.length <= 2000)
  );
}
export const content = query({
  args: { topic },
  handler: async (ctx, a) =>
    ctx.db
      .query("studioContent")
      .withIndex("topic", (q) => q.eq("topic", a.topic))
      .unique(),
});
export const publish = mutation({
  args: { ...auth, topic, json: v.string(), revision: v.number() },
  handler: async (ctx, a) => {
    await requireAdmin(ctx, a.token);
    if (a.json.length > 90000) throw Error("size");
    const data = JSON.parse(a.json);
    const sample =
      a.topic === "home"
        ? defaults
        : a.topic === "pages"
          ? pageDefaults
          : {
              services: [
                {
                  icon: "",
                  title: "",
                  short: "",
                  description: "",
                  features: [""],
                },
              ],
              plans: PACKAGES,
            };
    if (
      !matches(sample, data) ||
      (a.topic === "catalog" &&
        (data.plans.length !== PACKAGES.length ||
          data.plans
            .slice(0, 2)
            .some((p: { price: string }) => !/^\d[\d,]*$/.test(p.price))))
    )
      throw Error("content");
    const row = await ctx.db
      .query("studioContent")
      .withIndex("topic", (q) => q.eq("topic", a.topic))
      .unique();
    if ((row?.revision ?? 0) !== a.revision) throw Error("revision");
    const fields = { json: a.json, revision: a.revision + 1, topic: a.topic };
    if (row) await ctx.db.patch(row._id, fields);
    else await ctx.db.insert("studioContent", fields);
    return fields.revision;
  },
});
export const overview = query({
  args: auth,
  handler: async (ctx, { token }) => {
    await requireAdmin(ctx, token);
    const leads = (await ctx.db.query("studioLeads").collect()).map(
      ({ access, ...row }) => ({ ...row, shared: !!access }),
    );
    const sites = (await ctx.db.query("agencyWebsiteRegistry").collect())
      .filter((x) => !x.archived)
      .flatMap((x) =>
        registryDeadlines(x).map((r) => ({
          name: x.name + " · " + r.name,
          due: r.due,
          registryId: x._id,
        })),
      );
    const invoices = (await ctx.db.query("agencyDocuments").collect())
      .filter(
        (d) =>
          d.kind === "invoice" &&
          d.status !== "draft" &&
          d.status !== "cancelled",
      )
      .map((d) => ({ id: d._id, label: d.clientName + " · " + d.number }));
    const events = await ctx.db.query("studioEvents").order("desc").take(2000);
    return {
      leads,
      sites,
      invoices,
      events,
      renewals: await ctx.db.query("studioRenewals").collect(),
    };
  },
});
export const save = mutation({
  args: {
    ...auth,
    id: v.optional(v.id("studioLeads")),
    data: v.object(leadFields),
  },
  handler: async (ctx, { token, id, data }) => {
    await requireAdmin(ctx, token);
    if (
      !data.name.trim() ||
      !data.project.trim() ||
      !stages[data.stage] ||
      JSON.stringify(data).length > 9000 ||
      (data.follow && !checkedDate(data.follow)) ||
      (data.file && new URL(data.file).protocol !== "https:")
    )
      throw Error("invalid");
    if (data.source) {
      const other = await ctx.db
        .query("studioLeads")
        .withIndex("source", (q) => q.eq("source", data.source))
        .first();
      if (other && other._id !== id) throw Error("duplicate");
      if (!(await ctx.db.get(data.source))) throw Error("contact");
      await ctx.db.patch(data.source, {
        status: data.stage === 5 ? "closed" : "contacted",
      });
    }
    if (data.invoice) {
      const bill = await ctx.db.get(data.invoice);
      if (
        !bill ||
        bill.kind !== "invoice" ||
        bill.clientName.trim() !== data.name.trim() ||
        ["draft", "cancelled"].includes(bill.status)
      )
        throw Error("invoice");
    }
    const row = { ...data, updated: Date.now() };
    if (!id) return await ctx.db.insert("studioLeads", row);
    const old = await ctx.db.get(id);
    if (!old) throw Error("missing");
    const revoke = old.name !== data.name || old.source !== data.source;
    await ctx.db.patch(id, {
      ...row,
      invoice: data.invoice,
      source: data.source,
      ...(revoke ? { access: undefined, expires: undefined } : {}),
    });
    return id;
  },
});
export const share = mutation({
  args: { ...auth, id: v.id("studioLeads"), enable: v.boolean() },
  handler: async (ctx, { token, id, enable }) => {
    await requireAdmin(ctx, token);
    const secret = enable ? crypto.randomUUID() + crypto.randomUUID() : "";
    await ctx.db.patch(id, {
      access: enable ? await hash(secret) : undefined,
      expires: enable ? Date.now() + 7 * 86400000 : undefined,
    });
    return secret;
  },
});
export const portal = mutation({
  args: { secret: v.string() },
  handler: async (ctx, { secret }) => {
    if (secret.length !== 72) return null;
    const digest = await hash(secret);
    const row = await ctx.db
      .query("studioLeads")
      .withIndex("access", (q) => q.eq("access", digest))
      .unique();
    if (!row || !row.expires || row.expires <= Date.now()) return null;
    const doc = row.invoice ? await ctx.db.get(row.invoice) : null;
    const bill =
      doc &&
      doc.kind === "invoice" &&
      !["draft", "cancelled"].includes(doc.status) &&
      doc.clientName.trim() === row.name.trim()
        ? {
            number: doc.number,
            total: Math.max(
              0,
              doc.items.reduce((a, b) => a + b.qty * b.unitPrice, 0) -
                doc.discount,
            ),
            status: doc.status,
            due: doc.dueDate ?? "",
          }
        : null;
    return {
      name: row.name,
      project: row.project,
      stage: row.stage,
      update: row.update,
      file: row.file,
      bill,
    };
  },
});
export const renewal = mutation({
  args: {
    ...auth,
    id: v.optional(v.id("studioRenewals")),
    name: v.string(),
    due: v.string(),
  },
  handler: async (ctx, { token, id, name, due }) => {
    await requireAdmin(ctx, token);
    if (!name.trim() || name.length > 120 || !checkedDate(due))
      throw Error("date");
    if (id) await ctx.db.patch(id, { name, due });
    else await ctx.db.insert("studioRenewals", { name, due });
  },
});
export const track = mutation({
  args: { kind: eventType, slug: v.string() },
  handler: async (ctx, { kind, slug }) => {
    if (
      !/^[a-zA-Z0-9_-]{0,90}$/.test(slug) ||
      !(await consumeLimit(ctx, "studio:events", 300, 60000))
    )
      return;
    if (
      slug &&
      !(await ctx.db
        .query("agencyProjects")
        .filter((q) =>
          q.and(q.eq(q.field("slug"), slug), q.eq(q.field("isActive"), true)),
        )
        .first())
    )
      return;
    const day = new Date(Date.now() + 10800000).toISOString().slice(0, 10);
    const row = await ctx.db
      .query("studioEvents")
      .withIndex("daily", (q) =>
        q.eq("day", day).eq("kind", kind).eq("slug", slug),
      )
      .unique();
    if (row) await ctx.db.patch(row._id, { count: row.count + 1 });
    else await ctx.db.insert("studioEvents", { kind, slug, day, count: 1 });
  },
});
