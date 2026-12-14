import { readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { resolve } from "node:path";
import { loadEnv } from "vite";
import { ConvexHttpClient } from "convex/browser";
import { makeFunctionReference } from "convex/server";

const env = {
  ...loadEnv("production", process.cwd(), "VITE_"),
  ...process.env,
};
if (env.CF_PAGES === "1" && env.CF_PAGES_BRANCH === "master") {
  env.VITE_SITE_URL ??= "https://codeworld.qa";
  env.VITE_CONVEX_URL ??= "https://compassionate-fly-938.convex.cloud";
}
const origin = env.VITE_SITE_URL?.replace(/\/$/, "");
if (
  origin &&
  (!origin.startsWith("https://") || new URL(origin).origin !== origin)
)
  throw new Error(
    "VITE_SITE_URL must be the official HTTPS origin without a path.",
  );
const site = "كود وورلد";
const readJson = async (f) => JSON.parse(await readFile(resolve(f), "utf8"));
const services = await readJson("src/data/services.json");
const faqs = await readJson("src/data/faqs.json");
const PHONE = "+97466488228";
const EMAIL = "info@codeworld.qa";
const INSTAGRAM = "https://www.instagram.com/codeworld.qa/";
const LEGAL = "Code World for Digital and Software Solutions W.L.L.";
const ABOUT =
  "كود وورلد (Code World) شركة قطرية للحلول الرقمية والبرمجية: مواقع وتطبيقات جوال وأنظمة ERP ونقاط بيع وهوية بصرية وفيديو وأبحاث وعروض تقديمية، من الفكرة إلى الإطلاق.";
const routes = [
  {
    path: "/",
    title: "Code World",
    description:
      "كود وورلد. برامج ومواقع وتطبيقات وفيديو وأبحاث وعروض تقديمية وهوية بصرية، من الفكرة إلى الإطلاق.",
  },
  {
    path: "/services",
    title: "خدماتنا",
    description:
      "خدمات كود وورلد: المواقع والتطبيقات والبرامج والأنظمة والهوية البصرية والعروض التقديمية والفيديو والأبحاث والدعوات الرقمية.",
  },
  {
    path: "/portfolio",
    title: "أعمالنا",
    description:
      "اكتشف أعمال كود وورلد، من المواقع والتطبيقات إلى الهويات البصرية.",
  },
  {
    path: "/packages",
    title: "الباقات والأسعار",
    description:
      "اختر الباقة المناسبة لمشروعك مع كود وورلد، وناقش نطاق العمل والمخرجات.",
  },
  {
    path: "/about",
    title: "من نحن",
    description:
      "تعرّف على كود وورلد وطريقتنا في تحويل الأفكار إلى تجارب رقمية.",
  },
  {
    path: "/contact",
    title: "تواصل معنا",
    description:
      "شارك كود وورلد تفاصيل مشروعك عبر النموذج أو تواصل مباشرة عبر واتساب.",
  },
  {
    path: "/terms",
    title: "الشروط والأحكام",
    description: "شروط استخدام موقع كود وورلد وطلب خدماتها والدفع والتسليم.",
  },
  {
    path: "/refund-policy",
    title: "سياسة الاسترجاع والإلغاء",
    description: "متى يمكن إلغاء الطلب واسترداد المبلغ لدى كود وورلد، ومدة الاسترداد.",
  },
  {
    path: "/complaints",
    title: "الشكاوى وحماية المستهلك",
    description: "طريقة رفع شكوى لدى كود وورلد ومدة الرد والتزاماتنا تجاه العملاء.",
  },
  {
    path: "/privacy",
    title: "سياسة الخصوصية",
    description: "ما البيانات التي تجمعها كود وورلد وكيف تستخدمها وحقوقك فيها.",
  },
];
const escape = (value) =>
  value.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
// Plain HTML inside #root so crawlers that skip JavaScript (AI answer engines)
// still read the page; React's createRoot replaces it on load.
const list = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
const servicesHtml = services
  .map(
    (s) =>
      `<section><h2>${escape(s.title)}</h2><p>${escape(s.description)}</p>${list(s.features.map(escape))}</section>`,
  )
  .join("");
const contactHtml = `<p>واتساب وهاتف: <a href="https://wa.me/${PHONE.slice(1)}">${PHONE}</a> · البريد: <a href="mailto:${EMAIL}">${EMAIL}</a> · إنستجرام: <a href="${INSTAGRAM}">@codeworld.qa</a></p>`;
const faqHtml = faqs
  .map((f) => `<h3>${escape(f.q)}</h3><p>${escape(f.a)}</p>`)
  .join("");
const bodies = {
  "/": `<p>${escape(ABOUT)}</p><h2>خدماتنا</h2>${servicesHtml}`,
  "/services": servicesHtml,
  "/packages": `<h2>الأسئلة الشائعة</h2>${faqHtml}`,
  "/about": `<p>${escape(ABOUT)}</p>`,
};
const navHtml = `<nav>${routes
  .slice(0, 6)
  .map((r) => `<a href="${r.path}">${escape(r.title)}</a>`)
  .join(" · ")}</nav>`;
const staticBody = (route) =>
  `<main>${navHtml}<h1>${escape(route.path === "/" ? "Code World | كود وورلد" : route.title)}</h1><p>${escape(route.description)}</p>${bodies[route.path] ?? ""}${contactHtml}<p>${LEGAL} · السجل التجاري 259466 · رخصة تجارة إلكترونية 351647 · قطر</p></main>`;

const dist = resolve("dist");
const template = await readFile(resolve(dist, "index.html"), "utf8");
if (origin && env.VITE_CONVEX_URL) {
  try {
    const client = new ConvexHttpClient(env.VITE_CONVEX_URL);
    const rows = await Promise.race([
      client.query(makeFunctionReference("projects:list"), {}),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("timeout")), 8000),
      ),
    ]);
    for (const row of rows)
      if (row.slug && /^[a-zA-Z0-9-]+$/.test(row.slug))
        routes.push({
          path: `/portfolio/${row.slug}`,
          title: row.titleAr,
          description: row.descriptionAr,
          image: row.imageUrl,
        });
  } catch {
    console.warn(
      "Project SEO snapshots skipped: public project data unavailable. Main routes generated.",
    );
  }
}
for (const route of routes) {
  const title = `${route.title} | ${site}`;
  let html = template.replace(
    /<title>[^<]*<\/title>/,
    `<title>${escape(title)}</title>`,
  );
  for (const key of ["description", "og:description", "twitter:description"])
    html = html.replace(
      new RegExp(
        `(<meta[^>]+(?:name|property)="${key}"[^>]+content=")[^"]*(")`,
      ),
      `$1${escape(route.description)}$2`,
    );
  for (const key of ["og:title", "twitter:title"])
    html = html.replace(
      new RegExp(
        `(<meta[^>]+(?:name|property)="${key}"[^>]+content=")[^"]*(")`,
      ),
      `$1${escape(title)}$2`,
    );
  if (origin) {
    const image = route.image
      ? new URL(route.image, origin).href
      : `${origin}/og-image.png`;
    html = html.replace(
      /((?:property="og:image"|name="twitter:image")\s+content=")[^"]*/g,
      `$1${escape(image)}`,
    );
    const business = {
      "@type": "ProfessionalService",
      "@id": `${origin}/#org`,
      name: site,
      alternateName: "Code World",
      legalName: LEGAL,
      description: ABOUT,
      identifier: { "@type": "PropertyValue", propertyID: "Qatar C.R.", value: "259466" },
      url: origin,
      logo: `${origin}/cw-globe.svg`,
      image: `${origin}/og-image.png`,
      email: EMAIL,
      telephone: PHONE,
      address: { "@type": "PostalAddress", addressCountry: "QA" },
      areaServed: ["QA", "Gulf Cooperation Council"],
      knowsLanguage: ["ar", "en"],
      sameAs: [INSTAGRAM],
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "خدماتنا",
        itemListElement: services.map((s) => ({
          "@type": "Offer",
          itemOffered: { "@type": "Service", name: s.title, description: s.description },
        })),
      },
    };
    const graph = [business];
    if (route.path === "/")
      graph.push({
        "@type": "WebSite",
        url: origin,
        name: site,
        alternateName: "Code World",
        inLanguage: "ar",
        publisher: { "@id": `${origin}/#org` },
      });
    else
      graph.push({
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: site, item: `${origin}/` },
          { "@type": "ListItem", position: 2, name: route.title, item: origin + route.path },
        ],
      });
    if (route.path === "/packages")
      graph.push({
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      });
    const org = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(
      /</g,
      "\\u003c",
    );
    html = html.replace(
      "</head>",
      `<link rel="canonical" href="${escape(origin + route.path)}" /><meta property="og:url" content="${escape(origin + route.path)}" /><script type="application/ld+json">${org}</script></head>`,
    );
  }
  html = html.replace('<div id="root"></div>', `<div id="root">${staticBody(route)}</div>`);
  // "/services" is served from services.html, so the canonical URL never redirects
  // (a services/index.html would answer with a 308 to "/services/").
  const file =
    route.path === "/" ? resolve(dist, "index.html") : resolve(dist, `${route.path.slice(1)}.html`);
  await mkdir(resolve(file, ".."), { recursive: true });
  await writeFile(file, html);
}
await writeFile(
  resolve(dist, "robots.txt"),
  `User-agent: *\nAllow: /\nDisallow: /admin\n${origin ? `\nSitemap: ${origin}/sitemap.xml\n` : ""}`,
);
const today = new Date().toISOString().slice(0, 10);
// llms.txt: a plain summary for AI answer engines (llmstxt.org).
const base = origin ?? "";
await writeFile(
  resolve(dist, "llms.txt"),
  `# Code World | كود وورلد

> ${ABOUT}

${LEGAL} السجل التجاري في قطر 259466، رخصة تجارة إلكترونية 351647. نخدم قطر والخليج والدول العربية، بالعربية والإنجليزية.

## الخدمات
${services.map((s) => `- ${s.title}: ${s.description} (${s.features.join("، ")})`).join("\n")}

## الصفحات
${routes.map((r) => `- [${r.title}](${base}${r.path}): ${r.description}`).join("\n")}

## أسئلة شائعة
${faqs.map((f) => `- ${f.q} ${f.a}`).join("\n")}

## التواصل
- واتساب وهاتف: ${PHONE}
- البريد: ${EMAIL}
- إنستجرام: ${INSTAGRAM}
`,
);
if (origin)
  await writeFile(
    resolve(dist, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.map((r) => `<url><loc>${escape(origin + r.path)}</loc><lastmod>${today}</lastmod></url>`).join("")}</urlset>`,
  );
else {
  await rm(resolve(dist, "sitemap.xml"), { force: true });
  console.warn(
    "Official domain is not set. Configure VITE_SITE_URL before publishing; legacy domains are never assumed.",
  );
}
console.log(`SEO metadata prepared for ${routes.length} routes.`);
