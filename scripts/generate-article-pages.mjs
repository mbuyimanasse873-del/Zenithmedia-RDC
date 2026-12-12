
import fs from "node:fs";
import path from "node:path";

const BASE = "https://mbuyimanasse873-del.github.io/Zenithmedia-RDC";
const articles = JSON.parse(fs.readFileSync("articles.json", "utf8"));

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  })[char]);
}

function slugify(value) {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function imageURL(value) {
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  return BASE + (value.startsWith("/") ? value : "/" + value);
}

function description(article) {
  const text = String(article.body || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.slice(0, 160) ||
    "Découvrez cette actualité sur ZENITH MÉDIA.";
}

fs.mkdirSync("partages", { recursive: true });

const used = new Set();
const articleURLs = [];

articles.forEach((article, index) => {
  let slug = slugify(
    article.slug || article.title || `article-${index + 1}`
  );

  if (!slug) slug = `article-${index + 1}`;

  const baseSlug = slug;
  let suffix = 2;

  while (used.has(slug)) {
    slug = `${baseSlug}-${suffix++}`;
  }

  used.add(slug);

  const title = article.title || "Actualité";
  const desc = description(article);
  const image = imageURL(article.cover);
  const url = `${BASE}/partages/${slug}.html`;

  articleURLs.push(url);

  const paragraphs = String(article.body || "")
    .split(/\n+/)
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => `<p>${escapeHTML(line)}</p>`)
    .join("\n");

  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHTML(title)} | ZENITH MÉDIA</title>
<meta name="description" content="${escapeHTML(desc)}">
<meta name="robots" content="index,follow">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="ZENITH MÉDIA">
<meta property="og:title" content="${escapeHTML(title)}">
<meta property="og:description" content="${escapeHTML(desc)}">
<meta property="og:url" content="${url}">
${image ? `<meta property="og:image" content="${escapeHTML(image)}">` : ""}
<meta property="og:locale" content="fr_FR">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapeHTML(title)}">
<meta name="twitter:description" content="${escapeHTML(desc)}">
${image ? `<meta name="twitter:image" content="${escapeHTML(image)}">` : ""}
<style>
body{font-family:Arial,sans-serif;background:#f3f5f8;color:#20242b;margin:0;line-height:1.7}
header{background:#071a33;color:white;padding:22px 6%;border-bottom:4px solid #d9ad52}
header h1{color:#d9ad52;margin:0}
main{max-width:850px;margin:30px auto;padding:25px;background:white;border-radius:9px}
img{width:100%;height:auto;border-radius:8px}
h2{color:#071a33;line-height:1.4}
a{color:#9a7024}
footer{text-align:center;padding:20px;background:#050b14;color:white}
</style>
</head>
<body>
<header>
<h1>ZENITH MÉDIA</h1>
<p>L'information en toute crédibilité</p>
</header>
<main>
<p><strong>${escapeHTML(article.category || "Actualités")} | ${escapeHTML(article.date || "")}</strong></p>
<h2>${escapeHTML(title)}</h2>
${image ? `<img src="${escapeHTML(image)}" alt="${escapeHTML(title)}">` : ""}
${paragraphs}
<p><strong>${escapeHTML(article.author || "La rédaction")}</strong></p>
<p><a href="${BASE}/">Retour à ZENITH MÉDIA</a></p>
</main>
<footer>ZENITH MÉDIA — Informer, éduquer et servir.</footer>
</body>
</html>`;

  fs.writeFileSync(
    path.join("partages", `${slug}.html`),
    html
  );
});

// Génération automatique du sitemap
const today = new Date().toISOString().slice(0, 10);

const allURLs = [
  {
    loc: `${BASE}/`,
    priority: "1.0",
    changefreq: "daily"
  },
  {
    loc: `${BASE}/article.html`,
    priority: "0.8",
    changefreq: "weekly"
  },
  ...articleURLs.map(url => ({
    loc: url,
    priority: "0.8",
    changefreq: "weekly"
  }))
];

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allURLs.map(item => `  <url>
    <loc>${escapeHTML(item.loc)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${item.changefreq}</changefreq>
    <priority>${item.priority}</priority>
  </url>`).join("\n")}
</urlset>`;

fs.writeFileSync("sitemap.xml", sitemap);

console.log(`${articles.length} page(s) de partage générée(s).`);
console.log("Sitemap.xml mis à jour automatiquement.");
