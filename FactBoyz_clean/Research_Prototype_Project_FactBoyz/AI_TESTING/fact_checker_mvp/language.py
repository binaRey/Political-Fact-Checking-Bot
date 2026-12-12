"""Understand English, Tagalog, Taglish, Bisaya (Cebuano) and Bisglish messages.

Approach ("translate, then check"): detect the language from common function
words, translate Tagalog/Cebuano (including mixed English) into English with an
open-source MarianMT model, and run search, answering and NLI on the English
text. The PCO evidence is in English, so the check itself stays English-to-English.
"""
import re

TRANSLATION_MODELS = {
    "tl": "Helsinki-NLP/opus-mt-tl-en",    # Tagalog -> English (also used for Taglish)
    "ceb": "Helsinki-NLP/opus-mt-ceb-en",  # Cebuano -> English (also used for Bisglish)
}

# Words that are common in one language and rare in English text.
TAGALOG_WORDS = {
    "ng", "nang", "ay", "hindi", "ano", "anong", "sino", "sinong", "saan", "kailan", "bakit", "paano",
    "ilan", "ilang", "magkano", "alin", "ito", "iyan", "iyon", "yun", "yung", "yong", "po", "opo",
    "kasi", "din", "rin", "naman", "talaga", "niya", "nila", "natin", "namin", "ating", "atin",
    "mayroon", "meron", "dito", "doon", "diyan", "totoo", "sinabi", "nagsabi", "sabi", "raw",
    "lahat", "pumunta", "dumalo", "ginawa", "ngayon", "noong", "nung", "dahil", "mula", "tungkol",
    "nasa", "gusto", "bang", "pong", "eh", "kaya", "lamang", "ba't", "bat", "wag", "huwag",
    "pangulo", "dating", "mga'y", "inaresto", "nagpunta", "sumali", "pinuno",
}
CEBUANO_WORDS = {
    "ug", "og", "nga", "unsa", "unsay", "unsang", "kinsa", "kinsay", "asa", "diin", "kanus-a", "kanusa",
    "ngano", "nganong", "giunsa", "unsaon", "pila", "tagpila", "dili", "naa", "naay", "mao",
    "kini", "kana", "kadto", "niini", "niana", "atong", "nato", "ilang", "iyang", "gyud", "jud",
    "bitaw", "lagi", "diay", "pud", "usab", "karon", "niadtong", "adtong", "didto", "diri",
    "dinhi", "ngadto", "gikan", "gisulti", "miingon", "nisulti", "giingon", "matud", "kuno",
    "tinuod", "gani", "kaayo", "tungod", "apan", "atua", "ania", "adto", "moadto", "mianhi",
    "nangabot", "miabot", "mitambong", "nitambong", "gidakop", "waay",
}
# Shared by Tagalog and Cebuano; they show the text is Filipino but not which language.
SHARED_WORDS = {"ang", "sa", "mga", "si", "ni", "kay", "kung", "wala", "para", "ko", "ka",
                "siya", "sila", "lang", "daw", "ba", "pa", "na", "pero", "ako", "kami"}
# Common English words, used only to tell Taglish/Bisglish apart from pure Tagalog/Cebuano.
ENGLISH_WORDS = {
    "the", "is", "are", "was", "were", "of", "and", "to", "in", "on", "for", "with", "what", "who",
    "when", "where", "why", "how", "did", "does", "do", "that", "this", "said", "says", "will",
    "has", "have", "not", "true", "false", "really", "about", "leaders", "leader", "president",
    "summit", "government", "meeting", "price", "rice", "video", "news", "claim", "court",
    "arrest", "arrested", "attended", "attend", "country", "countries", "talk", "speech",
}
ENGLISH_SUFFIXES = ("tion", "sion", "ment", "ness", "ing", "ed", "ly", "ity")

LABELS = {("en", False): "English", ("tl", False): "Tagalog", ("tl", True): "Taglish",
          ("ceb", False): "Bisaya (Cebuano)", ("ceb", True): "Bisglish"}

_TRANSLATORS = {}


def detect_language(text):
    """Return (language_code, is_mixed_with_english, label). language_code is en, tl or ceb."""
    words = re.findall(r"[a-z]+(?:[-'][a-z]+)?", text.lower())
    tagalog = sum(w in TAGALOG_WORDS for w in words)
    cebuano = sum(w in CEBUANO_WORDS for w in words)
    shared = sum(w in SHARED_WORDS for w in words)
    filipino_words = TAGALOG_WORDS | CEBUANO_WORDS | SHARED_WORDS
    english = sum(w not in filipino_words and (w in ENGLISH_WORDS or w.endswith(ENGLISH_SUFFIXES))
                  for w in words)

    if tagalog + cebuano == 0 and shared < 2:
        language = "en"
    elif cebuano > tagalog:
        language = "ceb"
    else:
        language = "tl"  # ties and shared-only words default to Tagalog/Taglish
    mixed = language != "en" and english >= 2
    return language, mixed, LABELS[(language, mixed)]


def _load_translator(language):
    if language not in _TRANSLATORS:
        from transformers import MarianMTModel, MarianTokenizer
        name = TRANSLATION_MODELS[language]
        tokenizer = MarianTokenizer.from_pretrained(name)
        model = MarianMTModel.from_pretrained(name)
        model.eval()
        _TRANSLATORS[language] = (tokenizer, model)
    return _TRANSLATORS[language]


def translate_to_english(text, language):
    """Translate Tagalog or Cebuano text (mixed English is fine) into English."""
    import torch

    tokenizer, model = _load_translator(language)
    # Translate sentence by sentence so long video captions are not cut off.
    pieces = [p for p in re.split(r"(?<=[.!?])\s+", text.strip()) if p] or [text]
    translated = []
    for start in range(0, len(pieces), 8):
        batch = tokenizer(pieces[start:start + 8], return_tensors="pt", padding=True,
                          truncation=True, max_length=256)
        with torch.no_grad():
            output = model.generate(**batch, num_beams=4, max_new_tokens=256)
        translated += tokenizer.batch_decode(output, skip_special_tokens=True)
    return " ".join(t.strip() for t in translated)


def understand(text):
    """Detect the language and return the English version used for checking."""
    language, mixed, label = detect_language(text)
    result = {"original": text, "english": text, "language": language, "label": label,
              "translated": False, "error": None}
    if language == "en":
        return result
    try:
        result["english"] = translate_to_english(text, language) or text
        result["translated"] = True
    except Exception as error:  # model missing, no internet for the first download, etc.
        result["error"] = f"{type(error).__name__}: {error}"
    return result
