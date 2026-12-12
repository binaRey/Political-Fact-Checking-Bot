import re

# Compact multilingual sentence embeddings support cross-language retrieval;
# they do not translate or verify a claim.
EMBEDDING_MODEL_NAME = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"


def clean_claim(text):

    return re.sub(r"\s+", " ", text).strip()


def embed_claim(claim, embedding_model):
    return embedding_model.encode(claim, normalize_embeddings=True)
