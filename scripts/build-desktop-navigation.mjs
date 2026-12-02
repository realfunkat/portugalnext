// Regenerate the desktop menu after adding a page or changing a guide's topic links.
// From the repository root: node scripts/build-desktop-navigation.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = rel => fs.readFileSync(path.join(root, rel), "utf8");
const text = html => html.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").trim();
const escape = value => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const link = (href, en, de = en) => ({ href, en, de });
const group = (en, de, links) => ({ en, de, links });

function linksFrom(markup, base) {
  return [...markup.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)]
    .map(([, href, label]) => link(href.startsWith("#") ? base + href : href, text(label)));
}

function oldMenu(page, className) {
  return page.match(new RegExp('<aside class="' + className + '">([\\s\\S]*?)<\\/aside>'))?.[1] || "";
}

const advisory = "/private-advisory/";
const life = "/life-in-the-algarve/";
const prompts = "/us/ai-prompts/";
const facts = linksFrom(oldMenu(read("facts/index.html"), "fact-side"), "/facts/");
const factDE = ["Immobilien", "Gesundheit", "Lebenshaltung & Steuern", "Aufenthalt & Visa", "Banken & Überweisungen", "Arbeit & Unternehmen", "Schule & Familie", "Reisen & Autofahren", "Umzug & Hausbetreuung", "Haustiere", "Gemeinschaft & Sicherheit"];
facts.forEach((item, i) => { item.de = factDE[i] || item.en; });
const promptLinks = linksFrom(oldMenu(read("us/ai-prompts/index.html"), "ug-side"), prompts);
const promptDE = ["Wohnort", "Besuch planen", "Kaufangebot", "Kauf- und laufende Kosten", "Finanzierung", "Eigentum & Erbe", "Aufenthaltsdauer", "Steuern in den USA und Portugal", "Unternehmen führen", "Krankenversicherung", "Schulen", "Hausbetreuung"];
promptLinks.forEach((item, i) => { item.de = promptDE[i] || item.en; });
const usChapters = linksFrom(oldMenu(read("us/index.html"), "ug-side"), "/us/")
  .filter(item => !item.href.startsWith(prompts) && item.href !== "/us/#guide-content");
const placeList = read("places/index.html").match(/<section id="communities"[\s\S]*?<\/section>/)[0];
const places = [...placeList.matchAll(/<h3>([^<]+)<\/h3><ul>([\s\S]*?)<\/ul>/g)]
  .map(([, title, list], i) => group(text(title), ["Westküste", "Zentrale Küste", "Hügelland & Osten"][i], linksFrom(list, "/places/")));

const lifestyle = [
  group("Local life & weekends", "Alltag & Wochenenden", [
    link("/facts/life-in-the-algarve/", "Life through the seasons", "Die Algarve im Jahresverlauf"),
    link("/facts/dining/", "Dining", "Restaurants"),
    link("/facts/shopping-and-design/", "Shopping & design", "Einkaufen & Design"),
    link("/facts/lisbon-weekends/", "Lisbon weekends", "Wochenenden in Lissabon")
  ]),
  group("Sport & wellness", "Sport & Wellness", [
    link("/facts/golf-and-clubs/", "Golf & club life", "Golf & Clubs"),
    link("/facts/yachting-and-marinas/", "Yachting & marinas", "Yachten & Marinas"),
    link("/facts/spas-and-wellness/", "Spas & wellness", "Spas & Wellness")
  ])
];

const sections = [
  { id: "home", entry: link("/", "Home", "Startseite"), groups: [] },
  { id: "advisory", entry: link(advisory, "Private advisory", "Persönliche Beratung"), groups: [
    group("Residence plans", "Wohnpläne", [
      link(advisory+"#primary-residence", "Primary residence", "Hauptwohnsitz"),
      link(advisory+"#seasonal-residence", "Seasonal retreat", "Feriendomizil"),
      link(advisory+"#international-residence", "International base", "Internationaler Wohnsitz")
    ]),
    group("Our services", "Unsere Leistungen", [
      link(advisory+"#property-brief", "Private consultation", "Persönliche Beratung"),
      link(advisory+"#visit", "Discovery visit", "Erkundungsbesuch"),
      link(advisory+"#people", "Specialist introductions", "Kontakte zu Fachleuten"),
      link(advisory+"#ownership", "Practical support", "Unterstützung vor Ort")
    ])
  ] },
  { id: "places", entry: link("/places/", "Places to live", "Wohnorte"), groups: places },
  { id: "life", entry: link(life, "Life in the Algarve", "Leben an der Algarve"), groups: lifestyle },
  { id: "facts", entry: link("/facts/", "Facts", "Fakten"), groups: [
    group("", "", facts),
    group("Buying a home", "Immobilienkauf", [
      link("/buying-your-home/", "Buyer’s guide", "Leitfaden zum Immobilienkauf"),
      link("/cost-of-living-and-taxes/", "Ownership costs and taxes", "Kosten und Steuern im Detail")
    ])
  ] },
  { id: "countries", entry: link("/#country-guides", "Country guides", "Länderleitfäden"), groups: [
    group("", "", [
      link("/us/", "United States", "USA"), link("/uk/", "United Kingdom", "Großbritannien"),
      link("/germany/", "Germany", "Deutschland"), link("/planning-your-move/", "Planning your move", "Umzug planen")
    ])
  ] },
  { id: "prompts", entry: link(prompts, "AI prompts", "KI-Prompts"), groups: [group("", "", promptLinks)] },
  { id: "team", entry: link("/team/", "Team"), groups: [group("", "", [
    link("/team/#leadership", "Ewa Pichler"), link("/team/#local-network", "Local network", "Netzwerk vor Ort")
  ])] },
  { id: "contact", entry: link("/private-client-enquiry/#enquiry", "Contact", "Kontakt"), groups: [] }
];

const startMarker = "<!-- Desktop site navigation -->";
const endMarker = "<!-- End desktop site navigation -->";

function sectionFor(url) {
  if (url === "/") return "home";
  if (url.startsWith(prompts)) return "prompts";
  if (url.startsWith("/us/")) return "countries";
  if (url.startsWith("/private-client-enquiry/")) return "contact";
  return sections.find(section => [section.entry, ...section.groups.flatMap(g => g.links)]
    .some(item => item.href.split("#")[0] === url))?.id;
}

function menu(page, url) {
  const lang = url === "/germany/" ? "de" : "en";
  const current = sectionFor(url);
  const extra = url !== advisory ? linksFrom(oldMenu(page, "jump"), url) : [];
  const here = lang === "de" ? "Auf dieser Seite" : "On this page";
  function anchor(item, cssClass, isCurrent = false) {
    return '<a class="' + cssClass + '" href="' + escape(item.href) + '"' +
      (isCurrent ? ' aria-current="page"' : "") + '>' + escape(item[lang]) + '</a>';
  }
  function renderGroup(g) {
    return (g[lang] ? '<p class="rail-group-title">' + escape(g[lang]) + '</p>' : "") +
      '<ul class="rail-items">' + g.links.map(item => '<li>' + anchor(item, "rail-item", item.href === url || item.href === url + "#guide-content") + '</li>').join("") + '</ul>';
  }
  const branches = sections.map(section => {
    const {id, entry} = section;
    const groups = [...section.groups];
    const selected = id === current;
    if (selected && id === "countries" && url.startsWith("/us/")) groups.push(group("US guide chapters", "USA-Leitfaden", usChapters));
    if (selected && extra.length) groups.push(group(here, here, extra));
    const childIsCurrent = groups.some(g => g.links.some(item => item.href === url || item.href === url + "#guide-content"));
    const currentParent = selected && !childIsCurrent && (url === entry.href.split("#")[0]);
    const isOpen = selected || (url === "/" && id === "advisory");
    const label = lang === "de" ? "Untermenü " + entry.de : entry.en + " topics";
    const disclosure = groups.length ? '<details class="rail-disclosure" name="site-sections"' + (isOpen ? ' open' : '') + '><summary aria-label="' + escape(label) + '" title="' + escape(label) + '"><span aria-hidden="true"></span></summary>' + groups.map(renderGroup).join("") + '</details>' : "";
    return '<li class="rail-section' + (selected ? ' rail-current-section' : '') + '" data-section="' + id + '">' + anchor(entry, "rail-parent", currentParent) + disclosure + '</li>';
  });
  if (!current && extra.length) branches.push('<li class="rail-extra">' + renderGroup(group(here, here, extra)) + '</li>');
  return startMarker + '\n<nav class="site-rail" aria-label="' + (lang === "de" ? "Hauptnavigation" : "Main navigation") + '"><ul class="rail-sections">\n' + branches.join("\n") + '\n</ul></nav>\n' + endMarker;
}

function buildLifestyle(page) {
  const start = page.indexOf('<section class="shell edition-index');
  const end = page.indexOf('</section>', start) + '</section>'.length;
  if (start < 0) throw Error("Lifestyle index not found");
  const cards = new Map([...page.slice(start, end).matchAll(/(<a class="edit-item" href="([^"]+)"[\s\S]*?<\/a>)/g)]
    .map(([, html, href]) => [href, html]));
  const groups = lifestyle.map(g => '<div class="life-category"><h2>' + escape(g.en) + '</h2><div class="edit-grid">\n' +
    g.links.map(item => { if (!cards.has(item.href)) throw Error(item.href); return cards.get(item.href); }).join("\n") + '\n</div></div>');
  return page.slice(0, start) + '<section class="shell edition-index life-directory">\n' + groups.join("\n") + '\n</section>' + page.slice(end);
}

function* pages(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules" || entry.name === "assets") continue;
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* pages(file);
    else if (entry.name === "index.html") yield file;
  }
}

for (const file of pages(root)) {
  const url = "/" + path.relative(root, file).replaceAll(path.sep, "/").replace(/index\.html$/, "");
  const source = fs.readFileSync(file, "utf8");
  if (!source.includes('class="site-masthead"')) continue;
  let page = source.replace(/<!-- Desktop site navigation -->[\s\S]*?<!-- End desktop site navigation -->/, "");
  if (!page.includes('href="/assets/desktop-navigation.css')) {
    page = page.replace("</head>", '<link rel="stylesheet" href="/assets/desktop-navigation.css?v=1"><script src="/assets/desktop-navigation.js?v=1" defer></script></head>');
  }
  page = page.replace(/<body\b([^>]*)>/, (tag, attrs) => {
    if (/\brail-page\b/.test(attrs)) return tag;
    return attrs.includes('class="')
      ? '<body' + attrs.replace('class="', 'class="rail-page ') + '>'
      : '<body class="rail-page"' + attrs + '>';
  });
  if (url === life) page = buildLifestyle(page);
  const guideOrder = lifestyle.flatMap(g => g.links);
  const guideIndex = guideOrder.findIndex(item => item.href === url);
  if (guideIndex !== -1) {
    const next = guideOrder[guideIndex + 1];
    const href = next?.href || life;
    const label = next?.en || "Life in the Algarve";
    page = page.replace(/<a class="fact-next"[\s\S]*?<\/a>/,
      '<a class="fact-next" href="' + href + '"><span>' + (next ? "Next topic" : "Browse all lifestyle guides") +
      '</span><strong>' + escape(label) + ' <i class="draw-arrow" aria-hidden="true"></i></strong></a>');
  }
  const boundary = /(<header class="site-masthead">[\s\S]*?<\/header>)\n*/;
  if (!boundary.test(page)) throw Error("No site masthead in " + url);
  page = page.replace(boundary, (_, header) => header + "\n" + menu(page, url) + "\n");
  if (page !== source) fs.writeFileSync(file, page);
}
