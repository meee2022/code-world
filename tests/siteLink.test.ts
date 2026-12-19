import { expect, it } from "vitest";
import { resolveSiteUrl } from "../src/admin/SiteLink";

it("prefers the saved project URL including its path and query", () => {
  expect(resolveSiteUrl("https://example.org/app?q=1", "example.com")).toBe(
    "https://example.org/app?q=1",
  );
});

it("opens a domain over HTTPS when the site field is empty", () => {
  expect(resolveSiteUrl(" ", " codeworld.qa ")).toBe("https://codeworld.qa/");
});

it.each([
  "",
  "user@example.org",
  "javascript:alert(1)",
  "https://a:b@example.com",
  "not a domain",
  "//example.com",
])("hides invalid target %s", (target) => {
  expect(resolveSiteUrl(target)).toBeUndefined();
});
