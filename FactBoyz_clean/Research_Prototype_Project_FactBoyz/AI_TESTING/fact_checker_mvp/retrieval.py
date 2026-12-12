"""PCO evidence retrieval helpers for the terminal and web MVPs."""
import json
from pathlib import Path

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


def load_evidence_json(evidence_path):
    """Load the small, traceable PCO article collection from JSON."""
    with Path(evidence_path).open(encoding="utf-8-sig") as evidence_file:
        return json.load(evidence_file)


def build_tfidf_index(evidence):
    """Fit a small TF-IDF index over article titles and content."""
    search_texts = [f"{item['title']} {item['content']}" for item in evidence]
    vectorizer = TfidfVectorizer(ngram_range=(1, 2), stop_words="english")
    document_vectors = vectorizer.fit_transform(search_texts)
    return vectorizer, document_vectors


def search_pco_documents(message, evidence, vectorizer, document_vectors, limit=8):
    """Return the highest scoring local PCO documents for this message."""
    query_vector = vectorizer.transform([message])
    scores = cosine_similarity(query_vector, document_vectors)[0]
    ranked_indices = scores.argsort()[::-1][:min(limit, len(evidence))]
    results = []
    for index in ranked_indices:
        result = dict(evidence[index])
        result["similarity"] = float(scores[index])
        result["document_id"] = result.get("document_id", index + 1)
        results.append(result)
    return results


# The original terminal prototype functions are retained for its existing CLI.
def load_documents(documents_folder, embedding_model):
    """Read numbered local evidence files and encode each excerpt once."""
    records = []
    for path in sorted(Path(documents_folder).glob("pco_[0-9]*.txt")):
        raw_text = path.read_text(encoding="utf-8-sig")
        fields = {}
        current_field = None
        for line in raw_text.splitlines():
            if line in {"SOURCE:", "TITLE:", "DATE:", "URL:", "TEXT:"}:
                current_field = line[:-1].lower()
                fields[current_field] = ""
            elif current_field:
                fields[current_field] += ("\n" if fields[current_field] else "") + line
        record = {
            "name": path.name,
            "source": fields.get("source", ""),
            "title": fields.get("title", ""),
            "date": fields.get("date", ""),
            "url": fields.get("url", ""),
            "text": fields.get("text", "").strip(),
        }
        if record["text"]:
            record["embedding"] = embedding_model.encode(
                record["text"], normalize_embeddings=True
            )
            records.append(record)
    return records


def retrieve_documents(claim_embedding, documents, top_k=3):
    """Rank local documents with sentence-embedding cosine similarity."""
    if not documents:
        return []
    vectors = [record["embedding"] for record in documents]
    scores = cosine_similarity([claim_embedding], vectors)[0]
    ranked = []
    for index, document in enumerate(documents):
        ranked.append({key: value for key, value in document.items() if key != "embedding"}
                      | {"similarity": float(scores[index])})
    ranked.sort(key=lambda record: record["similarity"], reverse=True)
    return ranked[:top_k]
