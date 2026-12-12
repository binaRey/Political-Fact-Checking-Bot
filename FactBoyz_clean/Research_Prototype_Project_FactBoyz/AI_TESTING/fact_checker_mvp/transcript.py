"""Fetch a YouTube video's transcript and turn it into searchable evidence."""
import json
import re
from urllib.parse import quote
from urllib.request import Request, urlopen

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

CHUNK_CHARS = 450  # about 2-4 sentences per evidence passage


def get_video_title(video_id):
    """Best-effort title lookup through YouTube's public oEmbed endpoint."""
    url = ("https://www.youtube.com/oembed?format=json&url="
           + quote(f"https://www.youtube.com/watch?v={video_id}", safe=""))
    try:
        request = Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urlopen(request, timeout=8) as response:
            return json.load(response).get("title") or "YouTube video"
    except Exception:
        return "YouTube video"


def fetch_transcript(video_id):
    """Return (snippets, language, is_generated). Prefers English, then any language."""
    from youtube_transcript_api import YouTubeTranscriptApi

    api = YouTubeTranscriptApi()
    available = list(api.list(video_id))
    if not available:
        raise LookupError("No captions are available for this video.")
    available.sort(key=lambda t: (not t.language_code.startswith("en"), t.is_generated))
    chosen = available[0]
    language = chosen.language
    fetched = None
    # Tagalog/Cebuano-only video: ask YouTube for an English translation of the captions first.
    # If that is not offered, the original captions are kept and the app translates them itself.
    if not chosen.language_code.startswith("en") and getattr(chosen, "is_translatable", False):
        codes = {getattr(t, "language_code", None) or (t.get("language_code") if isinstance(t, dict) else None)
                 for t in getattr(chosen, "translation_languages", [])}
        if "en" in codes:
            try:
                fetched = chosen.translate("en").fetch()
                language = f"{chosen.language} → English (YouTube translation)"
            except Exception:
                fetched = None
    if fetched is None:
        fetched = chosen.fetch()
    snippets = [{"text": s.text, "start": float(s.start)} for s in fetched]
    return snippets, language, chosen.is_generated


def chunk_snippets(snippets, video_id, video_title):
    """Group caption lines into passages that keep their start time."""
    chunks, buffer, start = [], [], 0.0

    def flush():
        text = re.sub(r"\s+", " ", " ".join(buffer)).strip()
        if text:
            seconds = int(start)
            chunks.append({
                "document_id": f"{video_id}-{seconds}",
                "title": f"Transcript at {seconds // 60}:{seconds % 60:02d}",
                "content": text,
                "date": "",
                "source": video_title,
                "url": f"https://www.youtube.com/watch?v={video_id}&t={seconds}s",
            })

    for snippet in snippets:
        text = re.sub(r"\[[^\]]*\]", " ", snippet["text"]).strip()  # drop [Music] etc.
        if not text:
            continue
        if not buffer:
            start = snippet["start"]
        buffer.append(text)
        if sum(len(part) + 1 for part in buffer) >= CHUNK_CHARS:
            flush()
            buffer = []
    if buffer:
        flush()
    return chunks


def build_index(chunks):
    vectorizer = TfidfVectorizer(ngram_range=(1, 2), stop_words="english")
    vectors = vectorizer.fit_transform([chunk["content"] for chunk in chunks])
    return vectorizer, vectors


def search_chunks(message, chunks, vectorizer, vectors, limit=5):
    scores = cosine_similarity(vectorizer.transform([message]), vectors)[0]
    ranked = scores.argsort()[::-1][:min(limit, len(chunks))]
    return [{**chunks[i], "similarity": float(scores[i])} for i in ranked]


def friendly_error(error):
    name = type(error).__name__
    if name in {"TranscriptsDisabled", "NoTranscriptFound"} or isinstance(error, LookupError):
        return ("This video has no captions yet (live streams usually get them only after they end), "
                "so the video's own words can't be shown. Claims are still checked against the PCO sources.")
    if name in {"VideoUnavailable", "VideoUnplayable", "InvalidVideoId"}:
        return "That video is unavailable (private, removed, or region-locked)."
    if name in {"RequestBlocked", "IpBlocked"}:
        return "YouTube blocked the transcript request from this network. Try again later or use another network."
    return (f"Could not load the video's captions ({name}). "
            "Claims are still checked against the PCO sources.")