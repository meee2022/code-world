import { StrictMode, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import "./index.css";
import App from "./App";
import ErrorBoundary from "./components/ErrorBoundary";

const Studio = lazy(() => import("./preview/StudioPreview"));
const enhanced =
  import.meta.env.VITE_STUDIO_CONNECTED === "true" &&
  !/^\/(admin|client)(\/|$)/.test(location.pathname);
const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL as string);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <ConvexProvider client={convex}>
        <BrowserRouter>
          {enhanced ? (
            <Suspense fallback={<p role="status">جارٍ التحميل…</p>}>
              <Studio />
            </Suspense>
          ) : (
            <App />
          )}
        </BrowserRouter>
      </ConvexProvider>
    </ErrorBoundary>
  </StrictMode>,
);
