# PCO Fact-Check Chat (MVP)

A small Flask prototype that checks claims, such as things said in a YouTube video, against articles from the **Presidential Communications Office (PCO)**.

- **Evidence comes only from PCO.** Every verdict (SUPPORTED, CONTRADICTED or INSUFFICIENT EVIDENCE) is based on the PCO articles in `documents/` and `evidence.json`.
- **The video is context.** If the video has captions, the chat also shows what the video says about your message. Those passages are never used for the verdict. A video without captions (for example a live stream that is still running) still works; only the video context is missing.

## How it works

1. **PCO collection** (`pco_sources.py`). This loads every `documents/pco_*.txt` file plus `evidence.json`. Long articles are split into passages of about 600 characters, and the passages are indexed with TF-IDF.
2. **Add PCO source.** Paste a `pco.gov.ph` or `mirror.pco.gov.ph` article link. The app downloads the page on your computer, extracts the title, date and article text, and saves the article as `documents/pco_web_NNN.txt`. It is used immediately and kept for future runs.
3. **Chat** (`app.py`). Your message is matched against the PCO passages.
   - **Questions** are messages that *start* with a question word: English *who, what, when, where, why, how, which*; Tagalog *sino, ano, saan, kailan, bakit, paano, ilan, magkano*; Bisaya *kinsa, unsa, asa, kanus-a, ngano, giunsa, pila*. For these, `answer.py` picks the sentence from the matching PCO articles that best answers the question, and shows it with a link to the article. The answer is always copied from PCO, never generated. It favours sentences that contain the question's rarer words and the kind of thing asked for: names for *who*, places for *where*, dates for *when*, numbers for *how many*. Questions also get a verdict card:
     - **SUPPORTED**: PCO has a sentence that answers the question, or the video's captions on the topic agree with PCO.
     - **CONTRADICTED**: the video's captions on the topic conflict with PCO.
     - **INSUFFICIENT EVIDENCE**: PCO doesn't answer it.
   - **Claims** are everything else, including yes/no questions such as *"Was…?"*, *"Is it true that…?"*, *"Totoo ba na…?"* and *"Tinuod ba nga…?"*. The NLI model `MoritzLaurer/multilingual-MiniLMv2-L6-mnli-xnli` compares the claim with the top five PCO passages. The closest passage that clearly supports or contradicts it (confidence ≥ 0.55, similarity ≥ 0.08) decides the verdict. If no passage does, the result is INSUFFICIENT EVIDENCE.
4. **Languages** (`language.py`). Messages can be in English, Tagalog, Taglish, Bisaya (Cebuano) or Bisglish. The app detects the language from common Tagalog and Cebuano words and translates the message into English with an open-source translation model: `Helsinki-NLP/opus-mt-tl-en` for Tagalog/Taglish, and `Helsinki-NLP/opus-mt-ceb-en` for Cebuano/Bisglish. Search, answering and NLI then run on the English text, because the PCO articles are in English. The chat shows the detected language and the English version it checked. "Is it true that…" / "Totoo ba na…" / "Tinuod ba nga…" questions are checked as claims. Each translation model downloads (about 300 MB) the first time that language is used. If a model can't load, the original text is checked and the chat says so.
5. **Video** (`transcript.py`). The video's captions are fetched with `youtube-transcript-api` (Tagalog/Cebuano captions are translated to English, by YouTube when it offers that, otherwise by the app) and shown as "What the video says (context only)".

## Files

```text
fact_checker_mvp/
├── app.py              Flask routes: /chat, /sources, /add_source, /load_video
├── pco_sources.py      PCO collection: load, split, search, fetch new PCO articles
├── answer.py           Picks the PCO sentence(s) that answer a question
├── language.py         Detects English/Tagalog/Taglish/Bisaya/Bisglish and translates to English
├── transcript.py       YouTube captions (context only)
├── nli.py              NLI model loading and claim/passage comparison
├── documents/          PCO articles, one .txt file each (evidence)
├── evidence.json       Extra PCO record (Duterte photo caption, 2022)
├── templates/index.html
├── static/script.js, static/style.css
└── main.py, nlp.py, retrieval.py   Older command-line prototype (not used by the web app)
```

## Install and run

Use Python 3.10 or newer. In the VS Code PowerShell terminal, inside this folder:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python app.py
```

Easy option:
cd .\AI_TESTING\fact_checker_mvp

.\.venv\Scripts\python.exe app.py

Open **http://127.0.0.1:5000**. The NLI model downloads the first time a claim is checked. Press **Ctrl+C** to stop.

If you already have `.venv`, just run `python -m pip install -r requirements.txt` again, because `beautifulsoup4` was added for reading PCO pages.

## Adding PCO articles by hand

If a PCO page can't be fetched (the site is down or blocks the request), create a file in `documents/` named `pco_<anything>.txt` in this format, then restart the app:

```text
SOURCE:
Presidential Communications Office
TITLE:
<article title>
DATE:
<date as shown on the page>
URL:
<PCO link>
TEXT:
<article text or a faithful summary>
```

## Try it

Load a video about the 48th ASEAN Summit, for example `https://www.youtube.com/watch?v=lbZ81TIfWCE`, then try these.

### Questions (start with a question word)

| Type this | Expected result |
|---|---|
| `Who are the leaders joined during ASEAN Summit 2026?` | The PCO sentence listing Brunei, Cambodia, Indonesia, Laos, Malaysia, Myanmar, Singapore, Thailand, Timor-Leste and Vietnam · **SUPPORTED** |
| `Where did the ASEAN Summit 2026 was being held?` | "The summit was held in Cebu" · **SUPPORTED** |
| `When did the 48th ASEAN Summit start?` | The summit proper started on May 8 at Mactan Expo · **SUPPORTED** |
| `What did Marcos say about the ICC?` | Marcos's statements on the ICC (no jurisdiction, no cooperation) · **SUPPORTED** |

### Claims and yes/no questions

| Type this | Expected result |
|---|---|
| `Was the 48th ASEAN Summit held in Manila?` | **CONTRADICTED**: PCO says it was held in Cebu |
| `Marcos said the ICC has no jurisdiction over the Philippines.` | **SUPPORTED** |
| `Marcos said the Philippines will cooperate with the ICC investigation.` | **CONTRADICTED** |
| `Duterte announced a new scholarship program.` | **INSUFFICIENT EVIDENCE**: no PCO article covers it |

### Other languages

The chat shows the detected language and an "understood as: …" line with the English translation it checked.

| Language | Type this | Should be understood as |
|---|---|---|
| Tagalog | `Sino-sino ang mga pinuno na dumalo sa 48th ASEAN Summit sa Cebu?` | Who are the leaders who attended the 48th ASEAN Summit in Cebu? |
| Taglish | `Totoo ba na the ICC has no jurisdiction daw sa Philippines?` | Is it true that the ICC has no jurisdiction in the Philippines? (checked as a claim) |
| Bisaya | `Kinsa ang mga lider nga mitambong sa 48th ASEAN Summit sa Cebu?` | Who are the leaders who attended the 48th ASEAN Summit in Cebu? |
| Bisglish | `Unsa man ang gisulti ni President Marcos about the ICC?` | What did President Marcos say about the ICC? |

### Tips for good results

- **Start questions with a question word.** "Base on this video, who are the leaders…?" starts with "Base", so it is checked as a claim and gives INSUFFICIENT EVIDENCE. Ask "Who are the leaders…?" instead.
- **Use standard, written Tagalog and Bisaya.** Informal spelling can be mistranslated. For example, "kinsa ang mga leader na ni apil…" was translated as "blenders". "Kinsa ang mga lider nga mitambong…" works better.
- **Use the same names PCO uses,** such as "48th ASEAN Summit", "Cebu" and "ICC", so the search finds the right article.
- **Check the "understood as" line** for Tagalog and Bisaya. If the English is wrong, the answer will be too.

## Limitations

- The verdict is only as good as the PCO articles in the collection. If no PCO article covers a topic, the answer is INSUFFICIENT EVIDENCE, which is not the same as false.
- The `pco_icc_*`, `pco_cebu_*` and `pco_0*` files contain short summaries of the PCO releases, not the full text, so a detail missing from a summary can't be answered. For better answers, add the same articles again by link with "Add PCO source", which stores the full text, then delete the old summary file.
- PCO releases name the member states, not always the individual leaders. The app can only answer with what PCO actually published.
- The four mirror.pco.gov.ph releases don't show a publication date, so their DATE field is empty.
- Translation quality limits the non-English results. On the Tatoeba benchmark the Tagalog→English model scores 35.0 BLEU and the Cebuano→English model 21.5 BLEU, so Bisaya is translated less accurately than Tagalog. Always check the "understood as" line. Language detection uses word lists, so very short or unusual messages can be labelled with the wrong language.
- For questions, SUPPORTED means PCO had a sentence that matched the question's words. It does not check that the sentence really answers the question. When a Tagalog or Bisaya question is mistranslated, the app can show an unrelated sentence and still say SUPPORTED, so always read the answer.
- TF-IDF can miss paraphrases and Filipino/English wording differences. The NLI model can misread claims, and its confidence is not factual certainty.
- PCO is the government's own communications office. A claim being "SUPPORTED" means it matches what PCO published, not that it is independently verified.
- This is an academic MVP, not a production fact-checking service.