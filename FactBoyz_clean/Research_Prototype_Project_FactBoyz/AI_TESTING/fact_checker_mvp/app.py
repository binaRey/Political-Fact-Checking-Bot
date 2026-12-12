import re
from pathlib import Path
from time import perf_counter

from flask import Flask, jsonify, render_template, request

from answer import best_answer
from language import understand
from nli import classify_pair, load_nli_model
from pco_sources import PCOCollection, fetch_pco_article, is_pco_url
from transcript import (build_index, chunk_snippets, fetch_transcript, friendly_error,
                        get_video_title, search_chunks)

app = Flask(__name__)
BASE_DIR = Path(__file__).resolve().parent

# Evidence: PCO articles (documents/pco_*.txt + evidence.json). Every verdict comes from these.
PCO = PCOCollection(BASE_DIR / "documents", BASE_DIR / "evidence.json")
# Context only: the transcript of whichever YouTube video was loaded last, if it has captions.
VIDEO = None
NLI_TOKENIZER = None
NLI_MODEL = None
END_WORDS = {"stop", "end", "exit", "quit"}
MIN_SIMILARITY = 0.08
MIN_CONFIDENCE = 0.55


@app.after_request
def set_embed_referrer_policy(response):
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


def is_information_question(message):
    normalized = message.lower().strip(" ?!.\t")
    first_word = normalized.split(" ", maxsplit=1)[0]
    question_words = {"what", "who", "when", "where", "why", "how", "which",
                      # Tagalog
                      "ano", "anong", "sino", "sinong", "kailan", "saan", "paano", "bakit", "ilan", "magkano", "alin",
                      # Cebuano
                      "unsa", "unsay", "unsang", "kinsa", "kinsay", "asa", "diin", "kanus-a", "kanusa",
                      "ngano", "nganong", "giunsa", "pila", "tagpila"}
    request_phrases = ("tell me", "show me", "give me details", "summarize", "information about", "info about")
    return first_word in question_words or normalized.startswith(request_phrases)


CLAIM_PREFIX = re.compile(r"^\s*(is it true that|is it true|is it correct that|true or false:?|"
                          r"fact check:?|claim:?)\s*", re.I)


def as_claim(text):
    """'Is it true that X?' -> 'X' so the NLI model sees a statement."""
    return CLAIM_PREFIX.sub("", text).strip().rstrip("?").strip() or text


def fact_check(claim, passages):
    """Compare the claim with each retrieved PCO passage using NLI."""
    global NLI_TOKENIZER, NLI_MODEL
    if NLI_MODEL is None:
        NLI_TOKENIZER, NLI_MODEL = load_nli_model()

    comparisons = [{**p, **classify_pair(p["content"], claim, NLI_TOKENIZER, NLI_MODEL)}
                   for p in passages]
    relevant = [item for item in comparisons
                if item["similarity"] >= MIN_SIMILARITY and item["label"] != "NEUTRAL"
                and item["confidence"] >= MIN_CONFIDENCE]
    if not relevant:
        result, deciding = "INSUFFICIENT EVIDENCE", max(comparisons, key=lambda i: i["confidence"])
    else:
        deciding = relevant[0]  # passages are ordered by similarity, so this is the closest match
        result = "SUPPORTED" if deciding["label"] == "ENTAILMENT" else "CONTRADICTED"
    return result, deciding, comparisons


def video_context(message, limit=2):
    """What the loaded video says about this message (shown for context, never used for the verdict)."""
    if not VIDEO or not VIDEO.get("chunks"):
        return []
    found = search_chunks(message, VIDEO["chunks"], VIDEO["vectorizer"], VIDEO["vectors"], limit=limit)
    return [item for item in found if item["similarity"] > 0]


def check_video_against_pco(video_passages, passages):
    """Fact-check what the video says (top matching caption passages) against the PCO passages.
    Tagalog/Cebuano captions are translated to English first."""
    checked = []
    for item in video_passages:
        understood = understand(item["content"])
        english = understood["english"]
        result, deciding, _ = fact_check(english, passages)
        extra = {"content_english": english, "caption_language": understood["label"]} if understood["translated"] else {}
        checked.append({**item, **extra, "label": result, "confidence": deciding["confidence"]})
    return checked


QUESTION_EXPLANATIONS = {
    "video CONTRADICTED": "What the video says about this conflicts with the PCO sources.",
    "video SUPPORTED": "What the video says about this matches the PCO sources.",
    "answer SUPPORTED": "The PCO sources answer this question.",
    "none INSUFFICIENT EVIDENCE": "The PCO sources do not say enough to answer this question.",
}


def answer_question(message, passages, video, started, understood):
    """Answer from PCO, then give a verdict like a claim check.

    - If the video has captions about this, those video statements are checked against PCO
      (CONTRADICTED if any conflict, SUPPORTED if any match).
    - Otherwise: SUPPORTED when PCO answers the question, INSUFFICIENT EVIDENCE when it does not.
    """
    answer = best_answer(message, passages)
    reply = (" ".join(a["sentence"] for a in answer) if answer else
             "The PCO sources don't answer this directly. These are the closest PCO articles. "
             "If none of them covers it, add a PCO article about it with “Add PCO source”.")
    nli_started = perf_counter()
    try:
        video = check_video_against_pco(video, passages) if video else []
    except (ImportError, OSError, RuntimeError, ValueError):
        app.logger.exception("Could not run the NLI model on the video passages")
        video = [{k: v for k, v in item.items() if k not in {"label", "confidence"}} for item in video]
    video_results = {item.get("label") for item in video}

    if "CONTRADICTED" in video_results:
        result, key = "CONTRADICTED", "video CONTRADICTED"
    elif "SUPPORTED" in video_results:
        result, key = "SUPPORTED", "video SUPPORTED"
    elif answer:
        result, key = "SUPPORTED", "answer SUPPORTED"
    else:
        result, key = "INSUFFICIENT EVIDENCE", "none INSUFFICIENT EVIDENCE"
    explanation = QUESTION_EXPLANATIONS[key]
    if key == "answer SUPPORTED" and video:
        explanation += " The video's captions on this could not be confirmed or contradicted by PCO."

    return jsonify({
        "mode": "lookup",
        "understood": understood,
        "reply": reply,
        "result": result,
        "explanation": explanation,
        "answer": answer,
        "evidence": passages,
        "video_evidence": video,
        "nli_seconds": round(perf_counter() - nli_started, 3),
        "elapsed_seconds": round(perf_counter() - started, 3),
    })


@app.get("/")
def index():
    return render_template("index.html")


@app.get("/sources")
def sources():
    return jsonify({"count": len(PCO.articles), "articles": PCO.summary()})


@app.post("/add_source")
def add_source():
    url = str((request.get_json(silent=True) or {}).get("url", "")).strip()
    if not is_pco_url(url):
        return jsonify({"error": "Paste a link from pco.gov.ph or mirror.pco.gov.ph."}), 400
    if PCO.has_url(url):
        return jsonify({"error": "That PCO article is already in the sources."}), 409
    try:
        article = fetch_pco_article(url)
    except LookupError as error:
        return jsonify({"error": str(error)}), 422
    except Exception as error:
        app.logger.exception("Could not fetch PCO article")
        return jsonify({"error": f"Could not open that PCO page ({type(error).__name__}). "
                                 "Check your internet connection, or save the article as a text file "
                                 "in the documents folder (see README)."}), 502
    filename = PCO.add_article(article)
    return jsonify({"title": article["title"], "date": article["date"], "file": filename,
                    "count": len(PCO.articles)})


@app.post("/load_video")
def load_video():
    """Load the video's transcript as optional context. Missing captions are not an error."""
    global VIDEO
    video_id = str((request.get_json(silent=True) or {}).get("video_id", ""))
    if not re.fullmatch(r"[\w-]{11}", video_id):
        return jsonify({"error": "Invalid YouTube video id."}), 400
    title = get_video_title(video_id)
    VIDEO = {"id": video_id, "title": title, "chunks": []}
    try:
        snippets, language, generated = fetch_transcript(video_id)
        chunks = chunk_snippets(snippets, video_id, title)
        if not chunks:
            raise LookupError("empty transcript")
        vectorizer, vectors = build_index(chunks)
    except Exception as error:
        app.logger.warning("No transcript for %s: %s", video_id, error)
        return jsonify({"title": title, "captions": False, "note": friendly_error(error)})
    VIDEO.update(chunks=chunks, vectorizer=vectorizer, vectors=vectors)
    return jsonify({"title": title, "captions": True, "segments": len(chunks),
                    "language": language, "auto_generated": generated})


@app.post("/chat")
def chat():
    message = str((request.get_json(silent=True) or {}).get("message", "")).strip()
    if not message:
        return jsonify({"error": "Please enter a question or claim."}), 400
    if message.lower().strip(" .!?") in END_WORDS:
        return jsonify({"ended": True, "reply": "Chat session ended."})

    started = perf_counter()
    # English, Tagalog, Taglish, Bisaya and Bisglish: translate to English, then check in English.
    understood = understand(message)
    english = understood["english"]
    # Search with both versions: the English translation plus names/keywords from the original.
    search_text = f"{english} {message}" if understood["translated"] else message
    passages = [p for p in PCO.search(search_text, limit=5) if p["similarity"] > 0]
    video = video_context(search_text)

    if not passages:
        return jsonify({
            "mode": "lookup",
            "reply": "None of the PCO sources mention this. Add a PCO article about it with "
                     "“Add PCO source”, then ask again.",
            "result": "INSUFFICIENT EVIDENCE",
            "understood": understood,
            "evidence": [],
            "video_evidence": video,
            "elapsed_seconds": round(perf_counter() - started, 3),
        })

    if is_information_question(message) or is_information_question(english):
        return answer_question(english, passages, video, started, understood)

    nli_started = perf_counter()
    try:
        result, deciding, comparisons = fact_check(as_claim(english), passages)
    except (ImportError, OSError, RuntimeError, ValueError) as error:
        app.logger.exception("Could not load or run the NLI model")
        return jsonify({
            "error": "The NLI model could not load. Install the project dependencies and check your "
                     "internet connection for the first model download.",
            "detail": str(error),
        }), 503

    explanations = {
        "SUPPORTED": "The PCO sources support this claim.",
        "CONTRADICTED": "The PCO sources conflict with this claim.",
        "INSUFFICIENT EVIDENCE": "The PCO sources do not say enough to decide this claim.",
    }
    return jsonify({
        "mode": "fact_check",
        "understood": understood,
        "reply": explanations[result],
        "claim": message,
        "result": result,
        "nli": deciding["label"],
        "confidence": round(deciding["confidence"], 3),
        "evidence": comparisons,
        "video_evidence": video,
        "nli_seconds": round(perf_counter() - nli_started, 3),
        "elapsed_seconds": round(perf_counter() - started, 3),
    })


if __name__ == "__main__":
    app.run(debug=True)
