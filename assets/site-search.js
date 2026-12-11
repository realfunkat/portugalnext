const field = document.querySelector("#site-search-query");
const status = document.querySelector("#search-status");
const results = document.querySelector("#search-results");
const suggestions = document.querySelector("#search-suggestions");
const ignored = new Set("a an and are as at be can do does for from how i in is it my of on or s the to want what when where which who will with you your".split(" "));

function normalise(value) {
  return value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function words(value) {
  return new Set(normalise(value).split(" ").filter(Boolean));
}

function hasWord(list, term) {
  if (list.has(term)) return true;
  if (term.length < 4) return false;
  const singular = term.endsWith("s") ? term.slice(0, -1) : term;
  return list.has(singular) || list.has(singular + "s") || list.has(singular + "es");
}

function rank(doc, terms, phrase) {
  const title = normalise(doc.title);
  const top = words(doc.title + " " + doc.keywords);
  const description = words(doc.description + " " + doc.headings);
  const text = words(doc.text);
  let matched = 0;
  let score = 0;
  for (const term of terms) {
    if (hasWord(top, term)) score += 12;
    else if (hasWord(description, term)) score += 6;
    else if (hasWord(text, term)) score += 2;
    else continue;
    matched++;
  }
  const minimumMatches = terms.length > 2 ? Math.ceil(terms.length * .65) : terms.length;
  if (matched < minimumMatches) return 0;
  if (title.includes(phrase)) score += 8;
  if (["/places/", "/buying-your-home/", "/life-in-the-algarve/", "/planning-your-move/"].some(prefix => doc.url.startsWith(prefix))) score += 2;
  return score;
}

function resultItem(doc) {
  const item = document.createElement("li");
  const heading = document.createElement("h2");
  const link = document.createElement("a");
  link.href = doc.url;
  link.textContent = doc.title;
  if (doc.newWindow) {
    link.target = "_blank";
    link.rel = "noopener";
    link.setAttribute("aria-label", doc.title + " (opens in a new tab)");
    link.append(" ↗");
  }
  heading.append(link);
  item.append(heading);
  if (doc.description) {
    const summary = document.createElement("p");
    summary.textContent = doc.description;
    item.append(summary);
  }
  return item;
}

async function showResults(query) {
  const phrase = normalise(query);
  const terms = [...words(query)].filter(term => !ignored.has(term));
  if (!terms.length) {
    status.textContent = "Enter a topic, place or keyword to search.";
    return;
  }

  status.textContent = "Searching…";
  try {
    const response = await fetch("/assets/site-search-index.json?v=16");
    if (!response.ok) throw new Error("Search index unavailable");
    const documents = await response.json();
    const matches = documents.map(doc => ({ doc, score: rank(doc, terms, phrase) }))
      .filter(match => match.score > 0)
      .sort((a, b) => b.score - a.score || a.doc.title.localeCompare(b.doc.title));
    const visible = matches.slice(0, 12);
    if (!visible.length) {
      status.textContent = "No results for “" + query + "”. Try a shorter search or choose a topic below.";
      return;
    }
    suggestions.hidden = true;
    status.textContent = (visible.length < matches.length ? "Top " : "") + visible.length +
      (visible.length === 1 ? " result" : " results") + " for “" + query + "”.";
    results.replaceChildren(...visible.map(match => resultItem(match.doc)));
  } catch {
    status.textContent = "Search is temporarily unavailable. You can still browse the topics below.";
  }
}

const query = (new URLSearchParams(location.search).get("q") || "").trim().slice(0, 120);
field.value = query;
if (query) showResults(query);
