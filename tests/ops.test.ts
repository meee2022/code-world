import { convexTest } from "convex-test";
import { afterEach, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import schema from "../convex/schema";
import { hash } from "../convex/security";
import { emptyRegistryInput } from "../shared/siteRegistry";
import { emptyOperations } from "../shared/operations";
const modules = import.meta.glob([
  "../convex/**/*.ts",
  "../convex/**/*.js",
  "!../convex/**/*.d.ts",
]);
async function setup() {
  const t = convexTest(schema, modules),
    token = "ops-test";
  vi.stubEnv("ADMIN_EMAIL", "ops@example.test");
  const tokenHash = await hash(token);
  await t.run((ctx) =>
    ctx.db.insert("agencyAdminSessions", {
      email: "ops@example.test",
      tokenHash,
      expiresAt: Date.now() + 360000,
      createdAt: Date.now(),
    }),
  );
  return { t, token };
}
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
it("restricts reading, checking and release requests to the admin", async () => {
  const { t } = await setup();
  await expect(t.query(api.ops.state, { token: "bad" })).rejects.toThrow();
  await expect(
    t.mutation(api.ops.requestCheck, { token: "bad" }),
  ).rejects.toThrow();
});
it("reports one outage and one recovery and ignores stale checks", async () => {
  vi.useFakeTimers();
  const { t, token } = await setup();
  for (const [at, code] of [
    [1, 503],
    [2, 0],
    [3, 502],
    [4, 200],
    [2, 404],
  ])
    await t.mutation(internal.ops.checked, {
      at,
      code,
      host: "codeworld.qa",
      ms: 10,
    });
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  const state = await t.query(api.ops.state, { token });
  expect(state.sites[0].check?.code).toBe(200);
  expect(state.history.filter((r) => r.type === "monitor")).toHaveLength(2);
});
it("only sends to configured providers, using mocked requests", async () => {
  const { t, token } = await setup();
  const send = vi.fn(async () => new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", send);
  for (const key of [
    "WA_VERSION",
    "WA_PHONE_ID",
    "WA_TOKEN",
    "WA_TEMPLATE",
    "WA_LANGUAGE",
    "OPS_WHATSAPP",
    "RESEND_API_KEY",
    "OPS_FROM",
    "OPS_EMAIL",
  ])
    vi.stubEnv(key, "fixture");
  await t.action(internal.ops.notify, { message: "test" });
  expect(send).toHaveBeenCalledTimes(2);
  expect((await t.query(api.ops.state, { token })).history).toHaveLength(2);
});
it("limits dispatch to an approved repository, platform and unique release", async () => {
  vi.useFakeTimers();
  const { t, token } = await setup();
  const id = await t.mutation(api.siteRegistry.create, {
    token,
    ...emptyRegistryInput(),
    name: "Test",
    repositoryUrl: "https://github.com/example/demo",
    operations: { ...emptyOperations(), platforms: ["ios"] },
  });
  const args = { id, token, platform: "ios" as const, tag: "v1.0.0" };
  const send = vi.fn(async () => new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", send);
  vi.stubEnv("OPS_GITHUB_TOKEN", "private-fixture");
  await expect(t.mutation(api.ops.requestRelease, args)).rejects.toThrow();
  vi.stubEnv("OPS_REPOS", "example/demo");
  await expect(
    t.mutation(api.ops.requestRelease, { ...args, token: "bad" }),
  ).rejects.toThrow();
  await expect(
    t.mutation(api.ops.requestRelease, { ...args, platform: "android" }),
  ).rejects.toThrow();
  await expect(
    t.mutation(api.ops.requestRelease, { ...args, tag: "../main" }),
  ).rejects.toThrow();
  await t.mutation(api.ops.requestRelease, args);
  await expect(t.mutation(api.ops.requestRelease, args)).rejects.toThrow();
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  expect(send).toHaveBeenCalledTimes(1);
  expect(JSON.stringify(await t.query(api.ops.state, { token }))).not.toContain(
    "private-fixture",
  );
});
