import { expect, test } from "vitest";
import { adminDestination, hubTabs } from "../src/admin/navigation";

test("management sign-in returns to the selected local view", () => {
  expect(adminDestination("editor")).toBe("/editor");
  expect(adminDestination("clients")).toBe("/hub");
  for (const tab of hubTabs.slice(1)) {
    expect(adminDestination(tab)).toBe("/hub?tab=" + tab);
  }
});

test("ordinary sign-in and unknown destinations stay on the dashboard", () => {
  for (const target of [
    null,
    "",
    "unknown",
    "//example.org",
    "analytics&other=1",
  ]) {
    expect(adminDestination(target)).toBeNull();
  }
});
