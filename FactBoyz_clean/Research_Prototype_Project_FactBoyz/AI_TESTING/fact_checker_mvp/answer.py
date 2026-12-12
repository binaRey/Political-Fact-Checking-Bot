"""Pick the sentences from the retrieved PCO passages that best answer a question.

This is extractive: the answer is always sentences copied from PCO articles,
never generated text, so every answer can be traced to its source.
"""
import re

import math

from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS

MONTHS = r"(january|february|march|april|may|june|july|august|september|october|november|december)"
# Extra points when a sentence contains the kind of thing the question asks for.
QUESTION_CUES = {
    "who": r"\b(president|prime minister|leaders?|sultan|secretary|spokes\w+|governor|undersecretary|"
           r"chair\w*|minister|officials?|heads? of state)\b",
    "sino": r"\b(president|pangulo|leaders?|secretary|kalihim)\b",
    "when": rf"\b{MONTHS}\b|\b(19|20)\d\d\b|\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b",
    "kailan": rf"\b{MONTHS}\b|\b(19|20)\d\d\b",
    "where": r"\b(city|province|resort|center|centre|expo|hotel|island|at the|in [A-Z])",
    "saan": r"\b(city|province|lungsod)\b",
    "how many": r"\d",
    "how much": r"\d|php|peso",
    "ilan": r"\d",
    "magkano": r"\d|php|peso",
}
# A list of three or more names ("Brunei, Cambodia, Indonesia") usually answers a "who" question.
NAME_LIST = re.compile(r"(?:\b[A-Z][\w-]+,\s+){2,}")
CUE_BONUS = 0.1
LIST_BONUS = 0.1
TARGET_BONUS = 0.5
# "Who are the leaders ...?" -> target "leaders"; "Sino ang mga lider ...?" -> "lider"
TARGET_PATTERN = re.compile(r"\b(?:who|sino)\s+(?:are|were|is|was|ang|ang mga)\s+(?:the\s+|mga\s+)?([a-z-]+)", re.I)
TAGALOG_TARGETS = {"lider": "leader", "pinuno": "leader", "pangulo": "president", "kalihim": "secretary"}


def names_target(question, sentence):
    """True when the sentence names the people the question asks about,
    e.g. 'leaders of the ASEAN member states Brunei, Cambodia, ...' for 'Who are the leaders?'."""
    match = TARGET_PATTERN.search(question)
    if not match:
        return False
    target = TAGALOG_TARGETS.get(match.group(1).lower(), match.group(1).lower()).rstrip("s")
    for found in re.finditer(rf"\b{re.escape(target)}s?\b", sentence, re.I):
        after = sentence[found.end():found.end() + 160]
        if NAME_LIST.search(after) or re.match(r"[\s,]*(?:[A-Z][\w.-]+\s+){1,3}[A-Z][\w-]+", after):
            return True
    return False
MIN_SCORE = 0.3


ABBREVIATIONS = r"(?:Jr|Sr|Dr|Mr|Ms|Mrs|Gov|Sec|Usec|Asec|Atty|Gen|Lt|Col|Sen|Rep|No|St|Hon|Engr|vs|[A-Z])"
STOP_WORDS = set(ENGLISH_STOP_WORDS) | {"did", "does", "tell", "say", "said", "says", "according"}
# A few words that mean the same thing in questions vs. PCO wording.
SYNONYMS = {"start": "begin", "began": "begin", "starts": "begin", "started": "begin", "opened": "open",
            "country": "state", "countries": "state", "nation": "state", "nations": "state",
            "attended": "attend", "attending": "attend", "attendee": "attend", "hosted": "host",
            "leader": "leaders", "held": "hold", "price": "ceiling", "cap": "ceiling"}


def split_sentences(text):
    """Split on sentence ends, but not after initials or titles such as 'R.' or 'Jr.'."""
    protected = re.sub(rf"\b({ABBREVIATIONS})\.", r"\1<DOT>", text)
    parts = re.split(r"(?<=[.!?])\s+(?=[A-Z\"“‘(])", protected)
    return [p.replace("<DOT>", ".").strip() for p in parts if len(p.strip()) > 20]


def tokens(text):
    words = []
    for word in re.findall(r"[a-z0-9][a-z0-9-]*", text.lower()):
        if word in STOP_WORDS:
            continue
        word = SYNONYMS.get(word, word)
        if len(word) > 4 and word.endswith("s") and not word.endswith("ss"):
            word = word[:-1]
        words.append(word)
    return words


def question_cue(question):
    q = question.lower().strip()
    for key in sorted(QUESTION_CUES, key=len, reverse=True):  # "how many" before "how"
        if q.startswith(key) or f" {key} " in f" {q} ":
            return key
    return None


def matches_cue(key, sentence):
    if re.search(QUESTION_CUES[key], sentence, re.I):
        return True
    return False


def best_answer(question, passages, max_sentences=2):
    """Return the top answer sentences, each with the PCO article it came from."""
    candidates = []
    for passage in passages:
        for sentence in split_sentences(passage["content"]):
            candidates.append({"sentence": sentence, "title": passage["title"],
                               "date": passage.get("date", ""), "url": passage.get("url", "")})
    if not candidates:
        return []

    # Score = how much of the question's (rarer, more informative) words the sentence covers.
    sentence_tokens = [set(tokens(c["sentence"])) for c in candidates]
    def idf(word):
        found = sum(word in toks for toks in sentence_tokens)
        return (math.log((1 + len(candidates)) / (1 + found)) + 1) ** 2  # squared: rare words count more
    question_tokens = set(tokens(question))
    total = sum(idf(w) for w in question_tokens) or 1.0

    cue = question_cue(question)
    for candidate, toks in zip(candidates, sentence_tokens):
        covered = sum(idf(w) for w in question_tokens & toks) / total
        bonus = 0.0
        if covered > 0 and cue:
            bonus += CUE_BONUS if matches_cue(cue, candidate["sentence"]) else 0
            if cue in {"who", "sino"} and NAME_LIST.search(candidate["sentence"]):
                bonus += LIST_BONUS
            if names_target(question, candidate["sentence"]):
                bonus += TARGET_BONUS
                candidate["names_target"] = True
        candidate["score"] = covered + bonus

    ranked = sorted(candidates, key=lambda c: c["score"], reverse=True)
    answer = [c for c in ranked[:max_sentences] if c["score"] >= MIN_SCORE]
    # keep the second sentence only if it is nearly as relevant as the first
    if answer and answer[0].get("names_target"):
        answer = answer[:1]  # the first sentence already names who was asked about
    elif len(answer) == 2 and answer[1]["score"] < 0.85 * answer[0]["score"]:
        answer = answer[:1]
    return answer
