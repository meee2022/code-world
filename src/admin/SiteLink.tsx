import { ArrowUpLeft } from "lucide-react";

export function resolveSiteUrl(siteUrl = "", domain = "") {
  const value = siteUrl.trim() || domain.trim();
  if (!value || /[\s\\]/.test(value)) return;
  const absolute = /^https?:\/\//i.test(value);
  if (!absolute && /[:/?#@]/.test(value)) return;
  try {
    const url = new URL(absolute ? value : "https://" + value);
    if (url.username || url.password || !url.hostname.includes(".")) return;
    return url.href;
  } catch {
    return;
  }
}

export function SiteLink({ name, href }: { name: string; href?: string }) {
  if (!href) return null;
  return (
    <a
      className="admin-site-link"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`فتح الموقع الخاص بـ ${name} في تبويب جديد`}
      title={href}
    >
      فتح الموقع
      <ArrowUpLeft size={16} aria-hidden="true" />
    </a>
  );
}
