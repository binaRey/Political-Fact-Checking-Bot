

# Distilled six-layer MiniLM NLI model: smaller/faster than mDeBERTa base,
# with some expected reduction in NLI accuracy.
NLI_MODEL_NAME = "MoritzLaurer/multilingual-MiniLMv2-L6-mnli-xnli"


def load_nli_model():
  
    from transformers import AutoModelForSequenceClassification, AutoTokenizer
    tokenizer = AutoTokenizer.from_pretrained(NLI_MODEL_NAME)
    model = AutoModelForSequenceClassification.from_pretrained(NLI_MODEL_NAME)
    model.eval()
    return tokenizer, model


def classify_pair(premise, hypothesis, tokenizer, model):

    import torch
    inputs = tokenizer(premise, hypothesis, return_tensors="pt",
                       truncation=True, max_length=512)
    with torch.no_grad():
        probabilities = torch.softmax(model(**inputs).logits[0], dim=-1)
    best_index = int(torch.argmax(probabilities).item())
    labels = model.config.id2label
    raw_label = str(labels.get(best_index, labels.get(str(best_index), ""))).lower()
    if "entail" in raw_label:
        label = "ENTAILMENT"
    elif "contrad" in raw_label:
        label = "CONTRADICTION"
    elif "neutral" in raw_label:
        label = "NEUTRAL"
    else:
        # Fallback order documented on this model's model card.
        label = ["ENTAILMENT", "NEUTRAL", "CONTRADICTION"][best_index]
    return {"label": label, "confidence": float(probabilities[best_index].item())}


def check_evidence(claim, evidence_documents, tokenizer, model):

    comparisons = []
    for document in evidence_documents:
        comparisons.append({**document, **classify_pair(
            document["text"], claim, tokenizer, model
        )})
    decisive = [item for item in comparisons
                if item["similarity"] >= 0.25 and item["confidence"] >= 0.55
                and item["label"] in {"ENTAILMENT", "CONTRADICTION"}]
    labels = {item["label"] for item in decisive}
    if len(labels) != 1:
        result = "INSUFFICIENT EVIDENCE"
    elif "ENTAILMENT" in labels:
        result = "SUPPORTED"
    else:
        result = "CONTRADICTED"
    strongest = max(comparisons, key=lambda item: item["confidence"])
    return result, strongest, comparisons
