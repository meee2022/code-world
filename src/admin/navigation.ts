export const hubTabs = ["clients", "catalog", "renewals", "analytics", "pages"];

// Only return to known local sections after authentication.
export function adminDestination(section: string | null) {
  if (section === "editor") return "/editor";
  if (section === "clients") return "/hub";
  if (section && hubTabs.includes(section)) return "/hub?tab=" + section;
  return null;
}
