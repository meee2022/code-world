import { anyApi, type ApiFromModules } from "convex/server";
import type * as studio from "../../convex/studio";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { PACKAGES, completePlans } from "../../shared/plans";
import { SERVICES } from "../data/site";

export const hub = (
  anyApi as unknown as ApiFromModules<{ studio: typeof studio }>
).studio;
export const connected = import.meta.env.VITE_STUDIO_CONNECTED === "true";
export const preview = location.pathname.endsWith("/preview.html");
export const catalog = { services: SERVICES, plans: PACKAGES };
export type Catalog = typeof catalog;
export function local<T>(key: string, fallback: T): T {
  try {
    return (
      JSON.parse(localStorage.getItem("cw-demo-" + key) || "null") ?? fallback
    );
  } catch {
    return fallback;
  }
}
export function storeLocal(key: string, value: unknown) {
  localStorage.setItem("cw-demo-" + key, JSON.stringify(value));
  window.dispatchEvent(new Event("cw-change"));
}
export function useCatalog() {
  const remote = useQuery(
    hub.content,
    connected ? { topic: "catalog" } : "skip",
  );
  const [state, set] = useState(() =>
    preview && !connected ? local("catalog", catalog) : catalog,
  );
  useEffect(() => {
    if (!preview || connected) return;
    const load = () => set(local("catalog", catalog));
    window.addEventListener("cw-change", load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener("cw-change", load);
      window.removeEventListener("storage", load);
    };
  }, []);
  const result = remote ? (JSON.parse(remote.json) as Catalog) : state;
  return { ...result, plans: completePlans(result.plans) };
}
export type Count = { day: string; kind: string; slug: string; count: number };
export function useTrack() {
  const track = useMutation(hub.track);
  return (
    kind: "visit" | "project" | "estimate" | "film" | "simulator",
    slug = "",
  ) => {
    if (window.self !== window.top) return;
    if (connected) {
      void track({ kind, slug }).catch(() => {});
      return;
    }
    if (!preview) return;
    const events = local<Count[]>("events", []);
    const day = new Date(Date.now() + 10800000).toISOString().slice(0, 10);
    const prev = events.find(
      (e) => e.day === day && e.kind === kind && e.slug === slug,
    );
    if (prev) prev.count++;
    else events.push({ kind, slug, day, count: 1 });
    try {
      storeLocal("events", events.slice(-2000));
    } catch {
      /* analytics are optional */
    }
  };
}
