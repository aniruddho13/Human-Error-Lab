"""Aggregate bounded, de-identified run records. No evidence bytes or credentials."""
from collections import Counter
import numpy as np
import pandas as pd
from fastapi import FastAPI
from pydantic import BaseModel, Field
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.cluster import AgglomerativeClustering

app = FastAPI(title="HumanErrorLab Analysis", version="1.0")


class Finding(BaseModel):
    signature: str
    classification: str
    attempts: int = Field(ge=0, default=0)
    successes: int = Field(ge=0, default=0)
    reduction: float | None = None


class Run(BaseModel):
    id: int
    status: str
    browser: str
    engine: str
    duration: int = Field(ge=0)
    ids: list[int] = Field(max_length=8)
    findings: list[Finding] = Field(default_factory=list)


class Batch(BaseModel):
    runs: list[Run] = Field(max_length=10000)


def ratio(n, total):
    return round(100 * n / total, 1) if total else None


@app.get("/health")
def health():
    return {"ok": True}


@app.post("/reliability")
def reliability(data: Batch):
    counts = Counter(r.status for r in data.runs)
    return {"counts": counts, "score": ratio(counts["passed"], counts["passed"] + counts["failed"])}


@app.post("/classify")
def classify(data: Batch):
    return Counter(f.classification for r in data.runs for f in r.findings) + Counter(
        {"Automation infrastructure failure": sum(r.status == "inconclusive" for r in data.runs)}
    )


@app.post("/compare")
def compare(data: Batch):
    individual, combined = set(), set()
    for run in data.runs:
        target = combined if len(run.ids) > 1 else individual
        target.update(f.signature for f in run.findings)
    frame = pd.DataFrame([r.model_dump() for r in data.runs])
    comparisons = {}
    if not frame.empty:
        frame["failed"] = frame["status"] == "failed"
        for field in ("browser", "engine"):
            comparisons[field] = frame.groupby(field).agg(
                runs=("id", "size"), failures=("failed", "sum"), meanMs=("duration", "mean")
            ).round(1).reset_index().to_dict("records")
    return {"gain": len(combined - individual), "additional": sorted(combined - individual), **comparisons}


@app.post("/cluster")
def cluster(data: Batch):
    records = [(r.id, f) for r in data.runs for f in r.findings]
    if len(records) < 10 or len({f.signature for _, f in records}) < 3:
        return {"available": False, "reason": "Needs 10 observed failures and 3 distinct signatures.", "groups": []}
    documents = [f.classification + " " + f.signature for _, f in records]
    unique = sorted(set(documents))
    vectors = TfidfVectorizer().fit_transform(unique).toarray()
    labels = AgglomerativeClustering(n_clusters=min(5, max(2, len(unique) // 2))).fit_predict(vectors)
    mapping = dict(zip(unique, labels.tolist()))
    return {"available": True, "groups": [
        {"runId": run_id, "signature": f.signature, "label": mapping[text]}
        for (run_id, f), text in zip(records, documents)
    ]}


@app.post("/analyze")
def analyze(data: Batch):
    findings = [f for r in data.runs for f in r.findings]
    reductions = [f.reduction for f in findings if f.reduction is not None]
    complete = [r.duration for r in data.runs if r.status in ("passed", "failed")]
    return {**reliability(data), **compare(data), "types": classify(data), "clusters": cluster(data),
            "reproduction": ratio(sum(f.successes for f in findings), sum(f.attempts for f in findings)),
            "reduction": round(float(np.mean(reductions)), 1) if reductions else None,
            "medianMs": float(np.median(complete)) if complete else None}

