import { ConvexError, v } from "convex/values";
import {
  internalAction,
  internalMutation,
  internalQuery,
  mutation,
  query,
  type MutationCtx,
} from "./_generated/server";
import { internal } from "./_generated/api";
import { requireAdmin } from "./adminAuth";
import { consumeLimit } from "./security";
import { registryDeadlines, renewalDays } from "../shared/siteRegistry";

const env = (name: string) => process.env[name]?.trim() || "";
const list = (key: string) =>
  env(key)
    .split(",")
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);
// Only operator-approved DNS names. Never fetch registry URLs or follow redirects.
function hosts() {
  return [...new Set(["codeworld.qa", ...list("OPS_HOSTS")])]
    .filter(
      (h) =>
        h.length <= 253 && /^(?:[a-z0-9][a-z0-9-]*\.)+[a-z]{2,63}$/.test(h),
    )
    .slice(0, 25);
}
function channels() {
  return {
    email: ["RESEND_API_KEY", "OPS_FROM", "OPS_EMAIL"].every((k) => env(k)),
    whatsapp: [
      "WA_VERSION",
      "WA_PHONE_ID",
      "WA_TOKEN",
      "WA_TEMPLATE",
      "WA_LANGUAGE",
      "OPS_WHATSAPP",
    ].every((k) => env(k)),
    stores: Boolean(env("OPS_GITHUB_TOKEN") && list("OPS_REPOS").length),
  };
}
const auth = { token: v.string() };
const entry = {
  type: v.string(),
  subject: v.string(),
  ok: v.boolean(),
  detail: v.string(),
};
type Event = { type: string; subject: string; ok: boolean; detail: string };
const record = (ctx: MutationCtx, event: Event) =>
  ctx.db.insert("opsHistory", { ...event, at: Date.now() });
export const log = internalMutation({
  args: entry,
  handler: async (ctx, e) => {
    await record(ctx, e);
  },
});
export const state = query({
  args: auth,
  handler: async (ctx, { token }) => {
    await requireAdmin(ctx, token);
    const checks = await ctx.db.query("opsChecks").collect();
    const history = await ctx.db
      .query("opsHistory")
      .withIndex("at")
      .order("desc")
      .take(25);
    const backup = await ctx.db
      .query("opsHistory")
      .withIndex("type", (q) => q.eq("type", "backup"))
      .order("desc")
      .first();
    const projects = (
      await ctx.db.query("agencyWebsiteRegistry").collect()
    ).filter((r) => !r.archived);
    return {
      history,
      backup,
      channels: channels(),
      sites: hosts().map((host) => ({
        host,
        check: checks.find((c) => c.host === host),
      })),
      apps: projects
        .filter((p) =>
          p.operations?.platforms.some((s) => s === "ios" || s === "android"),
        )
        .map((p) => ({
          id: p._id,
          name: p.name,
          platforms: p.operations!.platforms,
          repo: approvedRepo(p.repositoryUrl),
          version: p.operations!.fields.version ?? "",
        })),
    };
  },
});
function approvedRepo(url: string) {
  const repo = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/?$/i
    .exec(url)?.[1]
    .replace(/\.git$/i, "")
    .toLowerCase();
  return repo && list("OPS_REPOS").includes(repo) ? repo : "";
}
export const requestCheck = mutation({
  args: auth,
  handler: async (ctx, { token }) => {
    await requireAdmin(ctx, token);
    if (!(await consumeLimit(ctx, "ops:check", 1, 60000)))
      throw new ConvexError("انتظر دقيقة بين الفحوصات.");
    await ctx.scheduler.runAfter(0, internal.ops.scan, {});
  },
});
export const scan = internalAction({
  args: {},
  handler: async (ctx) => {
    const targets = hosts();
    for (let i = 0; i < targets.length; i += 5)
      await Promise.all(
        targets.slice(i, i + 5).map(async (host) => {
          const at = Date.now();
          let code = 0;
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 10000);
          try {
            const res = await fetch("https://" + host + "/", {
              redirect: "manual",
              signal: controller.signal,
            });
            code = res.status;
            await res.body?.cancel();
          } catch {
            /* A timed out request is a failed check. */
          } finally {
            clearTimeout(timer);
          }
          await ctx.runMutation(internal.ops.checked, {
            host,
            at,
            code,
            ms: Date.now() - at,
          });
        }),
      );
  },
});
export const checked = internalMutation({
  args: { host: v.string(), at: v.number(), code: v.number(), ms: v.number() },
  handler: async (ctx, result) => {
    const prev = await ctx.db
      .query("opsChecks")
      .withIndex("host", (q) => q.eq("host", result.host))
      .unique();
    if (prev && prev.at >= result.at) return;
    const ok = result.code >= 200 && result.code < 400;
    const failures = ok ? 0 : (prev?.failures ?? 0) + 1;
    const down = failures >= 2;
    const row = { ...result, failures, down };
    if (prev) await ctx.db.replace(prev._id, row);
    else await ctx.db.insert("opsChecks", row);
    if (down === (prev?.down ?? false)) return;
    const detail = down
      ? "فشل فحص الموقع مرتين متتاليتين"
      : "عاد الموقع للاستجابة";
    await record(ctx, {
      type: "monitor",
      subject: result.host,
      ok: !down,
      detail,
    });
    await ctx.scheduler.runAfter(0, internal.ops.notify, {
      message: detail + " · " + result.host,
    });
  },
});
export const daily = internalMutation({
  args: {},
  handler: async (ctx) => {
    const old = await ctx.db
      .query("opsHistory")
      .withIndex("at", (q) => q.lt("at", Date.now() - 90 * 86400000))
      .take(500);
    for (const r of old) await ctx.db.delete(r._id);
    const dates = (await ctx.db.query("agencyWebsiteRegistry").collect())
      .filter((s) => !s.archived)
      .flatMap((s) => registryDeadlines(s));
    dates.push(...(await ctx.db.query("studioRenewals").collect()));
    const count = dates.filter(
      (d) => (renewalDays(d.due) ?? Infinity) <= 30,
    ).length;
    const leads = (await ctx.db.query("studioLeads").collect()).filter(
      (l) => l.stage < 5 && (renewalDays(l.follow) ?? Infinity) <= 1,
    ).length;
    const backup = await ctx.db
      .query("opsHistory")
      .withIndex("type", (q) => q.eq("type", "backup"))
      .order("desc")
      .first();
    const stale =
      backup && (!backup.ok || Date.now() - backup.at > 36 * 3600000);
    if (count || leads || stale)
      await ctx.scheduler.runAfter(0, internal.ops.notify, {
        message: `مواعيد قريبة أو متأخرة ${count}، متابعات العملاء ${leads}${stale ? "، راجع النسخة الاحتياطية" : ""}`,
      });
  },
});
export const notify = internalAction({
  args: { message: v.string() },
  handler: async (ctx, { message }) => {
    const send = async (
      type: string,
      url: string,
      key: string,
      payload: unknown,
    ) => {
      let status = 0;
      try {
        status = (
          await fetch(url, {
            method: "POST",
            redirect: "error",
            headers: {
              Authorization: "Bearer " + key,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          })
        ).status;
      } catch {}
      const ok = status >= 200 && status < 300;
      await ctx.runMutation(internal.ops.log, {
        type,
        subject: message,
        ok,
        detail: ok ? "قبِل المزود الطلب" : "تعذر الإرسال · " + status,
      });
    };
    if (channels().email)
      await send(
        "email",
        "https://api.resend.com/emails",
        env("RESEND_API_KEY"),
        {
          from: env("OPS_FROM"),
          to: [env("OPS_EMAIL")],
          subject: "تنبيه كود وورلد",
          text: message + "\nhttps://codeworld.qa/admin?section=operations",
        },
      );
    if (channels().whatsapp)
      await send(
        "whatsapp",
        "https://graph.facebook.com/" +
          encodeURIComponent(env("WA_VERSION")) +
          "/" +
          encodeURIComponent(env("WA_PHONE_ID")) +
          "/messages",
        env("WA_TOKEN"),
        {
          messaging_product: "whatsapp",
          to: env("OPS_WHATSAPP"),
          type: "template",
          template: {
            name: env("WA_TEMPLATE"),
            language: { code: env("WA_LANGUAGE") },
            components: [
              { type: "body", parameters: [{ type: "text", text: message }] },
            ],
          },
        },
      );
  },
});
export const requestRelease = mutation({
  args: {
    ...auth,
    id: v.id("agencyWebsiteRegistry"),
    platform: v.union(v.literal("ios"), v.literal("android")),
    tag: v.string(),
  },
  handler: async (ctx, { token, id, platform, tag }) => {
    await requireAdmin(ctx, token);
    const app = await ctx.db.get(id);
    const repo = approvedRepo(app?.repositoryUrl ?? "");
    if (
      !app ||
      app.archived ||
      !app.operations?.platforms.includes(platform) ||
      !repo ||
      !channels().stores ||
      !/^v?\d+\.\d+\.\d+(?:-[\w-]+)?$/.test(tag) ||
      tag.length > 60
    )
      throw new ConvexError("راجع المنصة ووسم الإصدار وربط المستودع.");
    if (
      !(await consumeLimit(
        ctx,
        "release:" + repo + ":" + platform + ":" + tag,
        1,
        600000,
      ))
    )
      throw new ConvexError("سبق طلب هذه النسخة خلال عشر دقائق.");
    await ctx.scheduler.runAfter(0, internal.ops.dispatch, {
      repo,
      platform,
      tag,
    });
    await record(ctx, {
      type: "store",
      subject: repo + " " + platform + " " + tag,
      ok: true,
      detail: "في قائمة الانتظار",
    });
  },
});
export const dispatch = internalAction({
  args: { repo: v.string(), tag: v.string(), platform: v.string() },
  handler: async (ctx, { repo, tag, platform }) => {
    if (!list("OPS_REPOS").includes(repo) || !channels().stores) return;
    let code = 0;
    try {
      code = (
        await fetch(
          "https://api.github.com/repos/" +
            repo +
            "/actions/workflows/codeworld-release.yml/dispatches",
          {
            method: "POST",
            redirect: "error",
            headers: {
              Authorization: "Bearer " + env("OPS_GITHUB_TOKEN"),
              Accept: "application/vnd.github+json",
              "User-Agent": "CodeWorld",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ ref: "main", inputs: { platform, tag } }),
          },
        )
      ).status;
    } catch {}
    const ok = code >= 200 && code < 300;
    await ctx.runMutation(internal.ops.log, {
      type: "store",
      subject: repo + " " + platform + " " + tag,
      ok,
      detail: ok
        ? "قبِل GitHub طلب التشغيل. راجع نتيجة الرفع في Actions."
        : "تعذر التشغيل · " + code,
    });
  },
});
