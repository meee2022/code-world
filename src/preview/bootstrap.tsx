import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import ErrorBoundary from "../components/ErrorBoundary";
import Preview from "./StudioPreview";
// Keep the layout's skip link out of the preview's hash navigation.
document.addEventListener("click", (event) => {
  if (
    event.target instanceof Element &&
    event.target.closest('a[href="#main-content"]')
  ) {
    event.preventDefault();
    document.getElementById("main-content")?.focus();
  }
});

if (new URLSearchParams(location.search).has("embedded"))
  document.getElementById("root")!.inert = true;
createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <ConvexProvider
      client={new ConvexReactClient(import.meta.env.VITE_CONVEX_URL)}
    >
      <HashRouter>
        <Preview />
      </HashRouter>
    </ConvexProvider>
  </ErrorBoundary>,
);
