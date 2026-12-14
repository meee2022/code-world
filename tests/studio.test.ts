import { pageDefaults } from "../shared/pages";
import { describe, it, expect, vi, afterEach } from "vitest";
import { convexTest } from "convex-test";
import { anyApi, type ApiFromModules } from "convex/server";
import type * as studio from "../convex/studio";
import schema from "../convex/schema";
import { hash } from "../convex/security";
import { defaults } from "../shared/home";
import { PACKAGES } from "../shared/plans";
import services from "../src/data/services.json";
const api = (anyApi as unknown as ApiFromModules<{ studio: typeof studio }>)
  .studio;
const modules = import.meta.glob([
  "../convex/**/*.ts",
  "../convex/**/*.js",
  "!../convex/**/*.d.ts",
]);
async function setup() {
  const t = convexTest(schema, modules);
  vi.stubEnv("ADMIN_EMAIL", "test@example.com");
  const token = "test-owner";
  const tokenHash = await hash(token);
  await t.run((ctx) =>
    ctx.db.insert("agencyAdminSessions", {
      tokenHash,
      email: "test@example.com",
      createdAt: Date.now(),
      expiresAt: Date.now() + 3600000,
    }),
  );
  return { token, t };
}
afterEach(() => vi.unstubAllEnvs());
describe("Studio", () => {
  it("publishes page edits only for the owner and rejects missing sections", async () => {
    const { t, token } = await setup();
    const pages = structuredClone(pageDefaults);
    pages.about.title[1] = "Test";
    const args = {
      token,
      topic: "pages" as const,
      json: JSON.stringify(pages),
      revision: 0,
    };
    await expect(
      t.mutation(api.publish, { ...args, token: "invalid" }),
    ).rejects.toThrow();
    await expect(
      t.mutation(api.publish, { ...args, json: "{}" }),
    ).rejects.toThrow();
    expect(await t.mutation(api.publish, args)).toBe(1);
    expect(
      JSON.parse((await t.query(api.content, { topic: "pages" }))!.json).about
        .title[1],
    ).toBe("Test");
  });
  it("handles an inquiry through delivery with an invoice and private notes", async () => {
    const { t, token } = await setup();
    const source = await t.run((ctx) =>
      ctx.db.insert("agencyContactRequests", {
        name: "Client",
        phone: "12345678",
        message: "project",
        status: "new",
        createdAt: 1,
      }),
    );
    const invoice = await t.run((ctx) =>
      ctx.db.insert("agencyDocuments", {
        kind: "invoice",
        number: "D1",
        year: 2026,
        seq: 1,
        status: "sent",
        clientName: "Client",
        issueDate: "2026-12-14",
        items: [{ description: "work", qty: 2, unitPrice: 500 }],
        discount: 100,
        createdAt: 1,
        updatedAt: 1,
      }),
    );
    const data = {
      source,
      invoice,
      name: "Client",
      project: "Store",
      stage: 1,
      note: "private",
      update: "Ready",
      file: "https://example.com/client",
      follow: "",
    };
    const id = await t.mutation(api.save, { token, data });
    const secret = await t.mutation(api.share, { token, id, enable: true });
    expect((await t.mutation(api.portal, { secret }))?.bill?.total).toBe(900);
    await t.mutation(api.save, {
      token,
      id,
      data: { ...data, stage: 5, invoice: undefined },
    });
    const result = await t.mutation(api.portal, { secret });
    expect(result?.bill).toBeNull();
    expect(result?.stage).toBe(5);
    expect(result).not.toHaveProperty("note");
    expect((await t.run((ctx) => ctx.db.get(source)))?.status).toBe("closed");
  });
  it("protects work and publishing, checks revisions and catalog", async () => {
    const { t, token } = await setup();
    await expect(t.query(api.overview, { token: "invalid" })).rejects.toThrow();
    const args = {
      token,
      topic: "home" as const,
      json: JSON.stringify(defaults),
      revision: 0,
    };
    await expect(
      t.mutation(api.publish, { ...args, token: "bad" }),
    ).rejects.toThrow();
    expect(await t.mutation(api.publish, args)).toBe(1);
    await expect(t.mutation(api.publish, args)).rejects.toThrow();
    expect((await t.query(api.content, { topic: "home" }))?.json).toBe(
      args.json,
    );
    expect(
      await t.mutation(api.publish, {
        ...args,
        topic: "catalog",
        json: JSON.stringify({ services, plans: PACKAGES }),
      }),
    ).toBe(1);
  });
  it("exposes only a scoped portal with revocable and expiring links", async () => {
    const { t, token } = await setup();
    const data = {
      name: "Example",
      project: "Store",
      stage: 3,
      note: "private",
      update: "testing",
      file: "https://example.com/file",
      follow: "2026-12-20",
    };
    await expect(
      t.mutation(api.save, { token: "invalid", data }),
    ).rejects.toThrow();
    const id = await t.mutation(api.save, { token, data });
    const secret = await t.mutation(api.share, { token, id, enable: true });
    const portal = await t.mutation(api.portal, { secret });
    expect(portal).toEqual({
      name: data.name,
      project: data.project,
      stage: data.stage,
      update: data.update,
      file: data.file,
      bill: null,
    });
    await t.mutation(api.share, { token, id, enable: false });
    expect(await t.mutation(api.portal, { secret })).toBeNull();
    const next = await t.mutation(api.share, { token, id, enable: true });
    expect(next).not.toBe(secret);
    await t.run((ctx) => ctx.db.patch(id, { expires: Date.now() - 1 }));
    expect(await t.mutation(api.portal, { secret: next })).toBeNull();
  });
  it("rejects another client's invoice and closes the linked inquiry on delivery", async () => {
    const { t, token } = await setup();
    const source = await t.run((ctx) =>
      ctx.db.insert("agencyContactRequests", {
        name: "Example",
        phone: "12345678",
        message: "hello",
        status: "new",
        createdAt: 1,
      }),
    );
    const invoice = await t.run((ctx) =>
      ctx.db.insert("agencyDocuments", {
        kind: "invoice",
        number: "D",
        year: 2026,
        seq: 1,
        status: "sent",
        clientName: "Other",
        issueDate: "2026-12-12",
        items: [{ description: "demo", qty: 1, unitPrice: 500 }],
        discount: 0,
        createdAt: 1,
        updatedAt: 1,
      }),
    );
    const data = {
      source,
      name: "Example",
      project: "Web",
      stage: 5,
      note: "",
      update: "done",
      file: "",
      follow: "",
    };
    await expect(
      t.mutation(api.save, { token, data: { ...data, invoice } }),
    ).rejects.toThrow();
    await t.mutation(api.save, { token, data });
    expect((await t.run((ctx) => ctx.db.get(source)))?.status).toBe("closed");
    await expect(t.mutation(api.save, { token, data })).rejects.toThrow();
  });
  it("groups visits and maintains reminders", async () => {
    const { t, token } = await setup();
    for (let i = 0; i < 2; i++)
      await t.mutation(api.track, { slug: "", kind: "visit" });
    await t.mutation(api.renewal, {
      token,
      name: "Hosting",
      due: "2026-12-31",
    });
    const state = await t.query(api.overview, { token });
    expect(state.events[0].count).toBe(2);
    expect(state.renewals[0].name).toBe("Hosting");
  });
});
