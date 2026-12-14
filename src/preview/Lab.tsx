import { useRef, useState } from "react";
import {
  ArrowUpLeft,
  Layers,
  Monitor,
  Smartphone,
  PanelsTopLeft,
  RotateCcw,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useProjects } from "../hooks/useProjects";
import "./lab.css";

const examples = [
  {
    slug: "adrenaline-healthy",
    label: "موقع",
    icon: Monitor,
    model: "Website",
    name: "Adrenaline",
  },
  {
    slug: "nafahat",
    label: "تطبيق",
    icon: Smartphone,
    model: "MobileApp",
    name: "Nafahat",
  },
  {
    slug: "inventory-erp",
    label: "نظام",
    icon: PanelsTopLeft,
    model: "Dashboard",
    name: "Inventory",
  },
];

export default function Lab() {
  const { projects } = useProjects();
  const available = examples.flatMap((option) =>
    projects
      .filter((p) => p.slug === option.slug && p.imageUrl)
      .map((p) => ({ ...option, p })),
  );
  const [selected, choose] = useState("");
  const [spread, expand] = useState(true);
  const [angle, turn] = useState(24);
  const drag = useRef<{ x: number; angle: number } | null>(null);
  const item = available.find((x) => x.slug === selected) || available[0];
  if (!item) return null;
  return (
    <section id="lab" className="lab" aria-labelledby="lab-title">
      <div className="container section">
        <div className="lab-copy">
          <h2 id="lab-title">من الكود إلى الواجهة.</h2>
          <p>
            اختر نوع المشروع، ثم اسحب النموذج لتدويره أو اجمع طبقاته لرؤية
            الواجهة كاملة.
          </p>
          <div className="lab-types" role="group" aria-label="نوع المشروع">
            {available.map(({ slug, label, icon: Icon }) => (
              <button
                key={slug}
                aria-pressed={slug === item.slug}
                onClick={() => choose(slug)}
              >
                <Icon size={18} />
                {label}
              </button>
            ))}
          </div>
          <pre dir="ltr" aria-label="مثال توضيحي لإعدادات العرض">
            <code>
              <span>&lt;{item.model}</span>
              {"\n  "}project=<em>"{item.name}"</em>
              {"\n  "}rotation=<b>{"{" + angle + "}"}</b>
              {"\n  "}layers=<b>{"{" + spread + "}"}</b>
              {"\n"}
              <span>/&gt;</span>
            </code>
          </pre>
          <Link to={"/portfolio/" + item.slug}>
            <bdi>{item.p.titleAr}</bdi>
            <ArrowUpLeft size={19} />
          </Link>
        </div>
        <div className="lab-view">
          <div
            className="lab-space"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { x: e.clientX, angle };
            }}
            onLostPointerCapture={() => (drag.current = null)}
            onPointerMove={(e) => {
              if (drag.current)
                turn(
                  Math.max(
                    -50,
                    Math.min(
                      50,
                      Math.round(
                        drag.current.angle +
                          ((e.clientX - drag.current.x) * 100) /
                            e.currentTarget.clientWidth,
                      ),
                    ),
                  ),
                );
            }}
          >
            <div
              className={
                "lab-stack" +
                (item.p.phone ? " handset" : "") +
                (spread ? " open" : "")
              }
              style={{
                transform:
                  "rotateX(" +
                  (spread ? 9 : 0) +
                  "deg) rotateY(" +
                  angle +
                  "deg) rotateZ(" +
                  (spread ? -5 : 0) +
                  "deg)",
              }}
            >
              <div className="lab-board" aria-hidden="true">
                <svg viewBox="0 0 220 140" preserveAspectRatio="none">
                  {Array.from({ length: 12 }, (_, i) => (
                    <path
                      key={i}
                      d={
                        "M0 " +
                        (8 + i * 11) +
                        " h" +
                        (18 + i * 6) +
                        " l22 22 h136"
                      }
                      stroke="currentColor"
                      fill="none"
                      strokeWidth=".65"
                    />
                  ))}
                </svg>
              </div>
              <div className="lab-wire" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
                <i />
              </div>
              <div className="lab-screen">
                <img
                  src={item.p.imageUrl!}
                  loading="lazy"
                  alt={item.p.titleAr}
                  draggable={false}
                />
              </div>
            </div>
          </div>
          <div className="lab-controls">
            <button
              onClick={() => {
                if (spread) turn(0);
                else turn(24);
                expand(!spread);
              }}
            >
              <Layers size={18} />
              {spread ? "اجمع الطبقات" : "افصل الطبقات"}
            </button>
            <input
              type="range"
              dir="ltr"
              min="-50"
              max="50"
              value={angle}
              aria-label="زاوية الدوران"
              onChange={(e) => turn(Number(e.target.value))}
            />
            <button
              aria-label="إعادة ضبط العرض"
              onClick={() => {
                turn(24);
                expand(true);
              }}
            >
              <RotateCcw size={18} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
