"""PCO evidence collection: load local PCO articles, search them, add new ones by URL.

Every answer the chat gives is checked against this collection. Each article is
kept as a plain-text file in documents/ so the evidence stays traceable to its
PCO page and can be read or edited by hand.
"""
import json
import re
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request, urlopen

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

PCO_HOSTS = {"pco.gov.ph", "www.pco.gov.ph", "mirror.pco.gov.ph"}
FIELDS = ("SOURCE", "TITLE", "DATE", "URL", "TEXT")
PASSAGE_CHARS = 600  # long articles are split so the NLI model sees whole passages
BROWSER_HEADERS = {
    "User-Agent": ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                   "(KHTML, like Gecko) Chrome/124.0 Safari/537.36"),
    "Accept": "text/html,application/xhtml+xml",
    "Accept-Language": "en-US,en;q=0.9",
}


# ---------- loading ----------

def parse_document_file(path):
    """Read one documents/pco_*.txt file (SOURCE/TITLE/DATE/URL/TEXT blocks)."""
    fields, current = {}, None
    for line in Path(path).read_text(encoding="utf-8-sig").splitlines():
        if line.rstrip(":") in FIELDS and line.endswith(":"):
            current = line[:-1].lower()
            fields[current] = ""
        elif current:
            fields[current] += ("\n" if fields[current] else "") + line
    return {
        "document_id": Path(path).stem,
        "source": fields.get("source", "").strip() or "Presidential Communications Office",
        "title": fields.get("title", "").strip(),
        "date": fields.get("date", "").strip(),
        "url": fields.get("url", "").strip(),
        "content": fields.get("text", "").strip(),
    }


def load_pco_articles(documents_folder, evidence_json=None):
    """All PCO articles: every documents/pco_*.txt plus the records in evidence.json."""
    articles = [parse_document_file(p) for p in sorted(Path(documents_folder).glob("pco_*.txt"))]
    if evidence_json and Path(evidence_json).exists():
        with Path(evidence_json).open(encoding="utf-8-sig") as handle:
            for record in json.load(handle):
                articles.append({"source": "Presidential Communications Office", **record})
    return [a for a in articles if a["content"]]


def split_passages(text, limit=PASSAGE_CHARS):
    """Split an article into passages of whole sentences, each up to about `limit` chars."""
    sentences = re.split(r"(?<=[.!?])\s+", re.sub(r"\s+", " ", text).strip())
    passages, current = [], ""
    for sentence in sentences:
        if current and len(current) + len(sentence) + 1 > limit:
            passages.append(current)
            current = sentence
        else:
            current = f"{current} {sentence}".strip()
    if current:
        passages.append(current)
    return passages


class PCOCollection:
    """Searchable PCO passages built from the article files."""

    def __init__(self, documents_folder, evidence_json=None):
        self.documents_folder = Path(documents_folder)
        self.evidence_json = evidence_json
        self.reload()

    def reload(self):
        self.articles = load_pco_articles(self.documents_folder, self.evidence_json)
        self.passages = []
        for article in self.articles:
            parts = split_passages(article["content"])
            for number, part in enumerate(parts, start=1):
                self.passages.append({
                    **article,
                    "document_id": f"{article['document_id']}#{number}" if len(parts) > 1 else article["document_id"],
                    "title": f"{article['title']} (part {number} of {len(parts)})" if len(parts) > 1 else article["title"],
                    "content": part,
                })
        self.vectorizer = TfidfVectorizer(ngram_range=(1, 2), stop_words="english")
        self.vectors = self.vectorizer.fit_transform(
            [f"{p['title']} {p['content']}" for p in self.passages]) if self.passages else None

    def search(self, message, limit=5):
        if not self.passages:
            return []
        scores = cosine_similarity(self.vectorizer.transform([message]), self.vectors)[0]
        ranked = scores.argsort()[::-1][:min(limit, len(self.passages))]
        return [{**self.passages[i], "similarity": float(scores[i])} for i in ranked]

    def summary(self):
        return [{"title": a["title"], "date": a["date"], "url": a["url"]} for a in self.articles]

    def has_url(self, url):
        return any(a["url"].rstrip("/") == url.rstrip("/") for a in self.articles)

    def add_article(self, article):
        """Save a fetched article as documents/pco_web_NNN.txt and rebuild the index."""
        existing = [int(m.group(1)) for p in self.documents_folder.glob("pco_web_*.txt")
                    if (m := re.fullmatch(r"pco_web_(\d+)", p.stem))]
        path = self.documents_folder / f"pco_web_{max(existing, default=0) + 1:03d}.txt"
        path.write_text(
            "SOURCE:\n{source}\nTITLE:\n{title}\nDATE:\n{date}\nURL:\n{url}\nTEXT:\n{content}\n"
            .format(**article), encoding="utf-8")
        self.reload()
        return path.name


# ---------- fetching a PCO page ----------

def is_pco_url(url):
    parsed = urlparse(url.strip())
    return parsed.scheme in {"http", "https"} and parsed.hostname in PCO_HOSTS


def extract_article(html, url):
    """Pull title, date and body text out of a PCO (WordPress) article page."""
    from bs4 import BeautifulSoup

    soup = BeautifulSoup(html, "html.parser")

    def meta(*names):
        for name in names:
            tag = soup.find("meta", attrs={"property": name}) or soup.find("meta", attrs={"name": name})
            if tag and tag.get("content"):
                return tag["content"].strip()
        return ""

    title = meta("og:title")
    if not title:
        heading = soup.find("h1") or soup.find(class_=re.compile(r"entry-title|post-title"))
        title = heading.get_text(" ", strip=True) if heading else ""
    if not title and soup.title:
        title = soup.title.get_text(strip=True)
    title = re.sub(r"\s*[|–-]\s*(PCO|Presidential Communications Office).*$", "", title).strip()

    date = meta("article:published_time", "og:updated_time")
    if not date:
        time_tag = soup.find("time")
        if time_tag:
            date = time_tag.get("datetime") or time_tag.get_text(strip=True)
    date = date[:10] if re.match(r"\d{4}-\d{2}-\d{2}", date) else date

    for junk in soup(["script", "style", "nav", "header", "footer", "aside", "form", "noscript"]):
        junk.decompose()
    container = None
    for selector in (".entry-content", ".post-content", ".td-post-content", "article", "main", "#content"):
        container = soup.select_one(selector)
        if container and len(container.get_text(strip=True)) > 200:
            break
    container = container or soup.body or soup
    paragraphs = [p.get_text(" ", strip=True) for p in container.find_all("p")]
    paragraphs = [p for p in paragraphs if len(p) > 40]
    content = " ".join(paragraphs) or container.get_text(" ", strip=True)
    content = re.sub(r"\s+", " ", content).strip()

    return {
        "source": "Presidential Communications Office",
        "title": title or "PCO article",
        "date": date,
        "url": meta("og:url") if is_pco_url(meta("og:url")) else url,
        "content": content,
    }


def fetch_pco_article(url, timeout=15):
    if not is_pco_url(url):
        raise ValueError("Only pco.gov.ph or mirror.pco.gov.ph links can be added as PCO sources.")
    with urlopen(Request(url, headers=BROWSER_HEADERS), timeout=timeout) as response:
        charset = response.headers.get_content_charset() or "utf-8"
        html = response.read().decode(charset, errors="replace")
    article = extract_article(html, url)
    if len(article["content"]) < 80:
        raise LookupError("Could not find article text on that page.")
    return article
