import { usePages } from "../hub/pages";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Suspense, useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  ArrowUpLeft,
  Menu,
  LayoutDashboard,
  X,
  MessageCircle,
  Camera as Instagram,
  Phone,
} from "lucide-react";
import {
  CR_NUMBER,
  E_LICENSE_NUMBER,
  LEGAL_NAME_AR,
  NAV,
  POLICY_LINKS,
  SITE_NAME,
} from "../data/site";
import { useSettings } from "../hooks/useSettings";
import Logo from "./Logo";

function readAdminSession() {
  try {
    return window.self === window.top
      ? localStorage.getItem("afkar_admin_token")
      : null;
  } catch {
    return null;
  }
}

function useAdminAccess() {
  const [token, setToken] = useState(readAdminSession);
  useEffect(() => {
    const sync = () => setToken(readAdminSession());
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", sync);
    };
  }, []);
  const valid = useQuery(api.adminAuth.validate, token ? { token } : "skip");
  return Boolean(token && valid);
}

export default function Layout({ children }: { children?: React.ReactNode }) {
  const pages = usePages();
  const isAdmin = useAdminAccess();
  const [open, setOpen] = useState(false);
  const menuToggle = useRef<HTMLButtonElement>(null);
  const mainContent = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  const settings = useSettings();
  useEffect(() => {
    setOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuToggle.current?.focus();
      }
    };
    const desktop = window.matchMedia("(width > 850px)");
    const closeOnDesktop = (e: MediaQueryListEvent) => {
      if (e.matches) setOpen(false);
    };
    document.addEventListener("keydown", close);
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      document.removeEventListener("keydown", close);
      desktop.removeEventListener("change", closeOnDesktop);
    };
  }, [open]);
  return (
    <div className="site-shell" dir="rtl">
      <a className="skip-link" href="#main-content">
        تخطّ إلى المحتوى
      </a>
      <header
        className="site-header"
        onBlur={(event) => {
          if (
            open &&
            event.relatedTarget &&
            !event.currentTarget.contains(event.relatedTarget)
          ) {
            setOpen(false);
          }
        }}
      >
        <div className="container header-inner">
          <Link
            to="/"
            aria-label={`${SITE_NAME} — الرئيسية`}
            className="brand-link"
          >
            <Logo size={22} />
          </Link>
          <nav className="desktop-nav" aria-label="التنقل الرئيسي">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to}>
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="header-actions">
            {isAdmin ? (
              <a href="/admin" className="header-contact">
                <LayoutDashboard size={19} aria-hidden="true" /> لوحة التحكم
              </a>
            ) : (
              <Link to="/contact" className="header-contact">
                ابدأ عالمك <ArrowUpLeft size={19} aria-hidden="true" />
              </Link>
            )}
            <a
              className="header-whatsapp"
              aria-label="تحدث معنا عبر واتساب"
              href={`https://wa.me/${settings.whatsapp}?text=${encodeURIComponent("مرحبًا كود وورلد، أود التحدث عن مشروعي.")}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={22} aria-hidden="true" />
            </a>
            <button
              ref={menuToggle}
              type="button"
              className="mobile-toggle"
              aria-label={open ? "إغلاق القائمة" : "فتح القائمة"}
              aria-expanded={open}
              aria-controls="mobile-navigation"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            </button>
          </div>
        </div>
        <nav
          hidden={!open}
          id="mobile-navigation"
          className="mobile-nav"
          aria-label="التنقل على الجوال"
        >
          <div className="container">
            {isAdmin && (
              <a href="/admin">
                لوحة التحكم <LayoutDashboard size={19} aria-hidden="true" />
              </a>
            )}
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                onClick={(event) => {
                  if (
                    event.metaKey ||
                    event.ctrlKey ||
                    event.shiftKey ||
                    event.altKey
                  )
                    return;
                  setOpen(false);
                  mainContent.current?.focus({ preventScroll: true });
                }}
              >
                {n.label}
                <ArrowUpLeft size={18} aria-hidden="true" />
              </NavLink>
            ))}
          </div>
        </nav>
      </header>
      <main id="main-content" ref={mainContent} tabIndex={-1}>
        <Suspense
          fallback={
            <div className="container section" role="status">
              جارٍ تحميل الصفحة…
            </div>
          }
        >
          {children ?? <Outlet />}
        </Suspense>
      </main>
      <footer className="site-footer">
        <div className="container">
          <div className="footer-top">
            <div className="footer-brand">
              <Link to="/" aria-label={SITE_NAME}>
                <Logo size={22} inverse />
              </Link>
              <p>{pages.common.slogan[1]}</p>
            </div>
            <nav className="footer-nav" aria-label="روابط التذييل">
              {NAV.map((n) => (
                <Link to={n.to} key={n.to}>
                  {n.label}
                </Link>
              ))}
              <Link to="/simulator">جرّب التطبيق</Link>
              <Link to="/estimate">حاسبة التكلفة</Link>
              <a href="/admin">{isAdmin ? "لوحة التحكم" : "دخول الإدارة"}</a>
            </nav>
            <div className="footer-contact">
              <div className="footer-contact-details">
                <a
                  href={`tel:${settings.phone.replace(/\s/g, "")}`}
                  className="footer-phone"
                  dir="ltr"
                >
                  {settings.phone}
                </a>
                <span className="footer-location">الدوحة، قطر</span>
              </div>
              {settings.email && (
                <a
                  className="footer-email"
                  href={`mailto:${settings.email}`}
                  dir="ltr"
                >
                  {settings.email}
                </a>
              )}
              <div className="footer-socials">
                <a
                  aria-label="تواصل عبر واتساب"
                  href={`https://wa.me/${settings.whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle size={20} aria-hidden="true" />
                </a>
                {settings.instagramUrl && (
                  <a
                    aria-label="كود وورلد على إنستغرام"
                    href={settings.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Instagram size={20} aria-hidden="true" />
                  </a>
                )}
                <a
                  aria-label="اتصل بكود وورلد"
                  href={`tel:${settings.phone.replace(/\s/g, "")}`}
                >
                  <Phone size={19} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
          <div className="footer-bottom">
            <span>
              © {new Date().getFullYear()} {SITE_NAME}. جميع الحقوق محفوظة.
            </span>
            <span className="footer-legal">
              شركة مسجّلة في قطر · {LEGAL_NAME_AR} · سجل تجاري رقم{" "}
              <bdi>{CR_NUMBER}</bdi>
              {E_LICENSE_NUMBER && (
                <>
                  {" "}
                  · رخصة تجارة إلكترونية رقم <bdi>{E_LICENSE_NUMBER}</bdi>
                </>
              )}
            </span>
            <nav className="footer-policies" aria-label="السياسات">
              {POLICY_LINKS.map((l) => (
                <Link to={l.to} key={l.to}>
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </footer>
      <a
        className="whatsapp-float"
        aria-label="راسلنا على واتساب"
        href={`https://wa.me/${settings.whatsapp}?text=${encodeURIComponent("مرحبًا كود وورلد، أود التحدث عن مشروعي.")}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <MessageCircle size={26} aria-hidden="true" />
      </a>
    </div>
  );
}
