// Builds the takarboi.com pages: each file in _dev/pages holds one page's own content,
// this script wraps it in the shared head, header and footer and writes it to the site folder.
// The three policy pages are taken from the app's own copies (privacy, terms, delete-account),
// so the website always says exactly what the app says.
// usage: node _dev/build.mjs        (then open http://127.0.0.1:8090/)
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";

const SITE = "E:/Websit/takarboi.com";
const APP_REPO = "E:/Websit/Sompodnama/sompodnama";   // the app; read only
// where the site lives now. When takarboi.com is bought and points to GitHub Pages, change this to
// "https://takarboi.com" and build again (README: ডোমেইন বসাতে).
const DOMAIN = "https://engrghm.github.io/takarboi.com";
const ROOT_PATH = new URL(DOMAIN + "/").pathname;   // "/takarboi.com/" now, "/" on the own domain

// links used on many pages: change them here, then build again
const LINKS = {
  APP_URL: "https://engrghm.github.io/sompodnama/",                                         // the app in a browser
  APK_URL: "https://github.com/engrghm/sompodnama/releases/latest/download/takar-boi.apk",  // newest Android app, fixed name
  RELEASES_URL: "https://github.com/engrghm/sompodnama/releases",                           // every version
  CONTACT_EMAIL: "engr.ghm@gmail.com",                                                      // same address as the app's policy pages
  YEAR: "২০২৬",
  SITE_URL: DOMAIN,                                                                          // this site, for full links
};

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const fill = (html) => html.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in LINKS ? LINKS[k] : m));
const icon = (name, cls = "ic") => `<svg class="${cls}" aria-hidden="true"><use href="assets/img/icons.svg#i-${name}"/></svg>`;

const NAV = [["features", "ফিচার"], ["guide", "ব্যবহারের নিয়ম"], ["pricing", "দাম"], ["faq", "প্রশ্নোত্তর"]];
const MENU = [["index", "প্রথম পাতা"], ["features", "সব ফিচার"], ["guide", "ব্যবহারের নিয়ম"], ["download", "ডাউনলোড"], ["pricing", "দাম ও প্যাকেজ"], ["faq", "প্রশ্নোত্তর"], ["changelog", "নতুন কী এল"], ["contact", "যোগাযোগ"]];
const href = (slug) => (slug === "index" ? "./" : slug + ".html");

// the motion layer (assets/css/motion.css, assets/js/motion.js) may hide blocks until they scroll into view.
// This runs in <head>, before anything is drawn: it allows that only when the visitor has not asked for less
// motion, and shows everything again after 3 seconds if motion.js has not started (slow or blocked file).
// A page loaded early in the background (SPECULATE below) holds its opening still ("wait") until it is shown.
const MOTION_ON = `<script>(function(d,w){if(!w.matchMedia||w.matchMedia("(prefers-reduced-motion: reduce)").matches||!("IntersectionObserver" in w))return;var r=d.documentElement;r.classList.add("motion");if(d.prerendering){r.classList.add("wait");d.addEventListener("prerenderingchange",function(){r.classList.remove("wait")},{once:true})}setTimeout(function(){if(!w.tbMotion)r.classList.remove("motion")},3000)})(document,window)</script>`;
const cur = (slug, page) => (slug === page ? ' aria-current="page"' : "");

// the next page opens instantly: when the pointer rests on a link to another page of this site (or a finger
// presses it), the browser starts loading that page in the background. Only this site's own pages: links to
// the app, the APK, mail and other sites are never loaded early. Browsers that do not know this ignore it.
const SPECULATE = `<script type="speculationrules">{"prerender":[{"where":{"selector_matches":"a[href]:not([href^='http']):not([href^='mailto:']):not([href^='#']):not([download]):not([target])"},"eagerness":"moderate"}]}</script>`;

// ---------- app pictures: one file per pixel density ----------
// _dev/shots.mjs makes each app picture at 2×, 3× and 4× (phone) or 1×, 2× and 3× (computer). Each
// <img src="assets/img/shots/NAME.webp" data-fit="…"> in _dev/pages gets a srcset listing the files that exist and
// a sizes saying how wide that picture is drawn, so each screen fetches the smallest file that is still sharp on it.
const SHOTS = SITE + "/assets/img/shots";
function webpWidth(file) {
  const b = readFileSync(file), kind = b.toString("ascii", 12, 16);
  if (kind === "VP8X") return 1 + b.readUIntLE(24, 3);
  if (kind === "VP8 ") return b.readUInt16LE(26) & 0x3fff;
  if (kind === "VP8L") return (b.readUInt32LE(21) & 0x3fff) + 1;
  throw new Error(file + ": not a webp picture");
}
const SHOT_FILES = readdirSync(SHOTS);
function srcset(name) {
  return SHOT_FILES.filter((f) => f === name + ".webp" || new RegExp("^" + name + "-\\d+\\.webp$").test(f))
    .map((f) => [f, webpWidth(SHOTS + "/" + f)]).sort((a, b) => a[1] - b[1])
    .map(([f, w]) => `assets/img/shots/${f} ${w}w`).join(", ");
}
// how wide each kind of picture is drawn, in CSS pixels, measured on screens 320–1920 px wide. Above 1920×1080 the
// whole page is scaled up (site.css, "very large screens"), so there a picture grows with the screen:
// its 1920 width × min(screen width / 1920, screen height / 1080).
const BIG = "(min-width: 1921px) and (min-height: 1081px)";
const big = (px) => `${BIG} min(${+(px / 19.2).toFixed(2)}vw, ${+(px / 10.8).toFixed(2)}vh)`;
const SIZES = {
  front: `${big(272)}, (max-width: 413px) calc(70vw - 18px), 272px`,                         // home page, the phone in front
  back: `${big(232)}, 232px`,                                                                // the phone behind it (hidden on phones)
  split: `${big(282)}, (max-width: 385px) calc(70vw - 18px), (max-width: 880px) 252px, 282px`,   // a phone beside text (on its ruled page from 881)
  step: `${big(389)}, (max-width: 880px) calc(96vw - 70px), (min-width: 1581px) min(389px, 23.61vw - 64px), min(305px, 33vw - 70px)`,   // the three steps
  ch: `${big(218)}, (max-width: 880px) 248px, 218px`,                                        // features page, beside each chapter
  desk: `${big(616)}, (max-width: 880px) calc(100vw - 49px), (min-width: 1581px) min(616px, 35.42vw - 64px), min(500px, 44vw)`,   // download page, the computer picture
};
function pictures(html, where) {
  return html.replace(/<img src="assets\/img\/shots\/([a-z-]+)\.webp"([^>]*)>/g, (m, name, rest) => {
    const fit = rest.match(/ data-fit="(\w+)"/);
    if (!fit || !SIZES[fit[1]]) throw new Error(`${where}: picture ${name} needs data-fit="${Object.keys(SIZES).join("|")}"`);
    return `<img src="assets/img/shots/${name}.webp" srcset="${srcset(name)}" sizes="${SIZES[fit[1]]}"${rest.replace(fit[0], "")}>`;
  });
}

// ---------- contents rail ----------
// [[rail:title]] in a page becomes a contents rail like the features page's (site.css .rail, marked while reading by
// motion.js), listing every place in the page that has an id and a heading: the items of a numbered list,
// <li id="x"><div><h2>…</h2> (the guide's steps, numbered like the steps), and <h2 id="x">…</h2> or <h1 id="x">…</h1>
// (not numbered; an h1 with an id is the English part of a policy page, its line is marked lang="en").
// Its places are short, so the rail marks the one that has reached the top fifth of the screen (data-line, motion.js).
const bnNum = (n) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
function rails(html, where) {
  return html.replace(/\[\[rail:([^\]]+)\]\]/g, (m, title) => {
    let n = 0;
    const items = [...html.matchAll(/<li id="([^"]+)"><div>\s*<h2>([\s\S]*?)<\/h2>|<h([12]) id="([^"]+)">([\s\S]*?)<\/h\3>/g)].map((x) => {
      const text = (x[2] || x[5]).replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
      const lang = /^[\x20-\x7E]+$/.test(text) ? ' lang="en"' : "";
      return `      <li><a href="#${x[1] || x[4]}"${lang}>${x[1] ? `<span>${bnNum(++n)}</span>` : ""}${text}</a></li>`;
    });
    if (!items.length) throw new Error(`${where}: [[rail]] found no place to list`);
    return `<nav class="rail" data-line=".2" aria-label="${esc(title)}">\n    <h2>${title}</h2>\n    <ol>\n${items.join("\n")}\n    </ol>\n  </nav>`;
  });
}

// base: "/" for the not-found page, which the host shows at any wrong address, so its links still work
// noindex: keep a page out of search results
function layout({ slug, title, desc, body, extraHead = "", base = "", noindex = false }) {
  const path = slug === "index" ? "" : slug + ".html";
  const fullTitle = slug === "index" ? title : `${title} · টাকার বই`;
  return `<!doctype html>
<html lang="bn">
<head>
<meta charset="utf-8">
${base ? `<base href="${esc(base)}">\n` : ""}<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${DOMAIN}/${path}">`}
<meta name="theme-color" content="#F7F4EC">
<link rel="icon" href="assets/img/logo.svg" type="image/svg+xml">
<link rel="icon" href="assets/img/icon-192.png" sizes="192x192" type="image/png">
<link rel="apple-touch-icon" href="assets/img/icon-192.png">
<link rel="manifest" href="site.webmanifest">
<meta property="og:type" content="website">
<meta property="og:site_name" content="টাকার বই">
<meta property="og:locale" content="bn_BD">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${DOMAIN}/${path}">
<meta property="og:image" content="${DOMAIN}/assets/img/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="assets/fonts/kalpurush.ttf" as="font" type="font/ttf" crossorigin>
<link rel="stylesheet" href="assets/css/tokens.css">
<link rel="stylesheet" href="assets/css/site.css">
<link rel="stylesheet" href="assets/css/motion.css">
${MOTION_ON}
${SPECULATE}
${extraHead}</head>
<body>
<a class="skip" href="#main">মূল লেখায় যান</a>
<header class="site-h">
  <div class="wrap">
    <a class="brand" href="./"${slug === "index" ? ' aria-current="page"' : ""}><img src="assets/img/logo.svg" alt="" width="38" height="38">টাকার বই</a>
    <nav class="nav" aria-label="প্রধান মেনু">
      ${NAV.map(([s, t]) => `<a href="${href(s)}"${cur(s, slug)}>${t}</a>`).join("")}
    </nav>
    <a class="btn btn-primary btn-sm head-cta" href="download.html"${cur("download", slug)}>${icon("download")}ডাউনলোড</a>
    <details class="menu">
      <summary aria-label="মেনু">${icon("menu", "ic ic-menu")}${icon("x", "ic ic-x")}</summary>
      <nav class="menu-panel" aria-label="সব পাতা">
        ${MENU.map(([s, t]) => `<a href="${href(s)}"${cur(s, slug)}>${t}</a>`).join("")}
      </nav>
    </details>
  </div>
</header>
${pictures(rails(fill(body), slug).replace(/\[\[icon:([a-z-]+)\]\]/g, (m, n) => icon(n)), slug)}
<footer class="site-f">
  <div class="wrap">
    <div class="f-grid">
      <div>
        <div class="f-brand"><img src="assets/img/logo.svg" alt="" width="40" height="40">টাকার বই</div>
        <p>আয়, ব্যয়, পাওনা আর সম্পদ, এক জায়গায়। বাংলায়, ফোনে আর কম্পিউটারে।</p>
      </div>
      <div>
        <h2>অ্যাপ</h2>
        <ul><li><a href="features.html">সব ফিচার</a></li><li><a href="guide.html">ব্যবহারের নিয়ম</a></li><li><a href="download.html">ডাউনলোড</a></li><li><a href="pricing.html">দাম ও প্যাকেজ</a></li><li><a href="changelog.html">নতুন কী এল</a></li></ul>
      </div>
      <div>
        <h2>সাহায্য</h2>
        <ul><li><a href="faq.html">প্রশ্নোত্তর</a></li><li><a href="contact.html">যোগাযোগ</a></li><li><a href="delete-account.html">অ্যাকাউন্ট মোছা</a></li><li><a href="${LINKS.APP_URL}">ব্রাউজারে অ্যাপ খুলুন</a></li></ul>
      </div>
      <div>
        <h2>নীতিমালা</h2>
        <ul><li><a href="privacy.html">প্রাইভেসি পলিসি</a></li><li><a href="terms.html">শর্তাবলি</a></li></ul>
      </div>
    </div>
    <div class="f-base"><span>© ${LINKS.YEAR} টাকার বই</span><span>টাকার বই কোনো ব্যাংক বা আর্থিক প্রতিষ্ঠান নয়, শুধু আপনার নিজের হিসাব রাখে।</span></div>
  </div>
</footer>
<script src="assets/js/site.js" defer></script>
<script src="assets/js/motion.js" defer></script>
</body>
</html>
`;
}

// one page = one file in _dev/pages, starting with a line like <!--{"title":"…","desc":"…"}-->
const pagesDir = SITE + "/_dev/pages";
const built = [];
for (const f of readdirSync(pagesDir).filter((x) => x.endsWith(".html")).sort()) {
  const raw = readFileSync(pagesDir + "/" + f, "utf8");
  const m = raw.match(/^<!--(\{.*?\})-->\r?\n/s);
  if (!m) throw new Error(f + ": first line must be <!--{json}-->");
  const meta = JSON.parse(m[1]);
  const slug = f.replace(/\.html$/, "");
  // base "/" means the site's own root, wherever the site lives
  if (meta.base === "/") meta.base = ROOT_PATH;
  writeFileSync(SITE + "/" + f, layout({ slug, ...meta, body: raw.slice(m[0].length) }));
  built.push(f);
}

// the policy pages: the app's own text, in the website's frame
const POLICY = {
  "privacy": { title: "প্রাইভেসি পলিসি", desc: "টাকার বই অ্যাপ কী তথ্য রাখে, কোথায় রাখে, কতদিন রাখে আর আপনি কীভাবে তা মুছতে পারেন।" },
  "terms": { title: "শর্তাবলি", desc: "টাকার বই ব্যবহারের শর্ত: অ্যাকাউন্ট, প্যাকেজ ও পেমেন্ট, এআই সহকারী, দায়ের সীমা।" },
  "delete-account": { title: "অ্যাকাউন্ট ও ডেটা মোছা", desc: "টাকার বই অ্যাকাউন্ট আর তার সব হিসাব কীভাবে মুছবেন, অ্যাপ থেকে বা অ্যাপ না খুলে।" },
};
for (const [slug, meta] of Object.entries(POLICY)) {
  const src = APP_REPO + "/" + slug + ".html";
  if (!existsSync(src)) { console.log("skipped (app copy not found):", src); continue; }
  const html = readFileSync(src, "utf8").replace(/\r\n/g, "\n");   // the app's copy may have Windows line ends
  const main = html.match(/<main>([\s\S]*?)<\/main>/);
  if (!main) throw new Error(src + ": no <main>");
  // links that meant "the app" on the app's own site now open the app in a browser
  const inner = main[1].replace(/href="\.\/"/g, `href="${LINKS.APP_URL}"`);
  const crumbs = `<p class="crumbs"><a href="./">টাকার বই</a> › ${meta.title}</p>`;
  const copy = `<p class="muted small">এই লেখা অ্যাপের নিজের পাতার হুবহু কপি: <a href="${LINKS.APP_URL}${slug}.html">${LINKS.APP_URL}${slug}.html</a></p>`;
  // on a computer screen (site.css): the short delete page shows its Bangla and English parts side by side; the long
  // ones get a contents rail. The rail needs ids: a Bangla heading without one gets s1, s2, …, the English part's
  // title gets "en". The words stay exactly the app's.
  let body;
  if (slug === "delete-account") {
    body = `<main id="main" class="legal"><div class="wrap legal-pair">\n${crumbs}\n${inner.trim()}\n${copy}\n</div></main>`;
  } else {
    const at = inner.search(/<div class="card en"/);
    let n = 0;
    const bangla = (at < 0 ? inner : inner.slice(0, at)).replace(/<h2>/g, () => `<h2 id="s${++n}">`);
    const english = at < 0 ? "" : inner.slice(at).replace("<h1>", '<h1 id="en">');
    body = `<main id="main" class="legal"><div class="wrap book">\n[[rail:সূচিপত্র]]\n<div class="book-text">\n${crumbs}\n${(bangla + english).trim()}\n${copy}\n</div>\n</div></main>`;
  }
  writeFileSync(SITE + "/" + slug + ".html", layout({ slug, ...meta, body }));
  built.push(slug + ".html (from the app)");
}

// sitemap with every page
const urls = readdirSync(SITE).filter((x) => x.endsWith(".html") && x !== "404.html").sort();
writeFileSync(SITE + "/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${DOMAIN}/${u === "index.html" ? "" : u}</loc></url>`).join("\n")}
</urlset>
`);
writeFileSync(SITE + "/robots.txt", `User-agent: *\nDisallow:\n\nSitemap: ${DOMAIN}/sitemap.xml\n`);
console.log("built:", built.join(", "));
console.log("sitemap:", urls.length, "pages");
