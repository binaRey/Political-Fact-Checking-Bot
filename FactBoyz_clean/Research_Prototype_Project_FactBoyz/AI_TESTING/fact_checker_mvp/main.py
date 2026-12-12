from pathlib import Path
from time import perf_counter
from nli import NLI_MODEL_NAME, check_evidence, load_nli_model
from nlp import EMBEDDING_MODEL_NAME, clean_claim, embed_claim

PROJECT_FOLDER = Path(__file__).resolve().parent
DOCUMENTS_FOLDER = PROJECT_FOLDER / "documents"


def print_evidence(document, rank=None):
    if rank is not None:
        print(f"\n[{rank}] {document['name']} | Similarity: {document['similarity']:.3f}")
    print(f"SOURCE: {document['source']}")
    print(f"TITLE: {document['title']}")
    print(f"DATE: {document['date']}")
    print(f"URL: {document['url']}")
    print(f"EVIDENCE: {document['text']}")


def main():
    # Load optional ML/search dependencies inside main so the friendly error
    # below can explain how to install them when a package is missing.
    from sentence_transformers import SentenceTransformer
    from retrieval import load_documents, retrieve_documents

    print("=" * 48)
    print("REAL-TIME FACT-CHECKING MVP")
    print("Evidence source: Presidential Communications Office (PCO)")
    print("Local sample articles from across PCO Tri-Media | type q to quit")
    print("=" * 48)
    print("Loading compact pretrained models and local evidence once...")
    embedding_model = SentenceTransformer(EMBEDDING_MODEL_NAME)
    documents = load_documents(DOCUMENTS_FOLDER, embedding_model)
    if not documents:
        print(f"No PCO evidence files found in: {DOCUMENTS_FOLDER}")
        return
    tokenizer, nli_model = load_nli_model()
    print(f"Loaded {len(documents)} local PCO articles.")
    print(f"Embedding model: {EMBEDDING_MODEL_NAME}")
    print(f"NLI model: {NLI_MODEL_NAME}\n")

    while True:
        claim_input = input("Enter a political claim (q = quit):\n> ").strip()
        if claim_input.lower() == "q":
            print("Goodbye.")
            break
        claim = clean_claim(claim_input)
        if not claim:
            print("Please enter a claim, or type q to quit.\n")
            continue

        total_start = perf_counter()
        retrieval_start = perf_counter()
        claim_embedding = embed_claim(claim, embedding_model)
        retrieved = retrieve_documents(claim_embedding, documents, top_k=3)
        retrieval_seconds = perf_counter() - retrieval_start
        if not retrieved:
            print("No evidence was retrieved.\n")
            continue

        print("\nTOP EVIDENCE")
        for rank, document in enumerate(retrieved, start=1):
            print_evidence(document, rank)

        nli_start = perf_counter()
        result, strongest, comparisons = check_evidence(
            claim, retrieved, tokenizer, nli_model
        )
        nli_seconds = perf_counter() - nli_start
        total_seconds = perf_counter() - total_start
        print("\nFACT-CHECK")
        print(f"CLAIM: {claim}")
        print(f"RESULT: {result}")
        print(f"NLI: {strongest['label']}")
        print(f"NLI confidence: {strongest['confidence']:.3f} (model confidence, not factual certainty)")
        print("Evidence considered:")
        for item in comparisons:
            print_evidence(item)
        print(f"\nRetrieval time: {retrieval_seconds:.3f} seconds")
        print(f"NLI time: {nli_seconds:.3f} seconds")
        print(f"Total response time: {total_seconds:.3f} seconds")
        print("Initial model-loading time is excluded from response time.")
        print("Automated NLI comparisons are not proof of objective truth.\n")


if __name__ == "__main__":
    try:
        main()
    except ModuleNotFoundError as error:
        print(f"Missing Python package: {error.name or 'required package'}")
        print("Install dependencies with: python -m pip install -r requirements.txt")

