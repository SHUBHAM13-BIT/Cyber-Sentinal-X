"""Autonomous Knowledge Ingestion, Validation & Continuous Training Coordinator."""

import logging
from typing import Any, Dict, List

from sqlalchemy.orm import Session

from app.models.models import DatasetVersion, KnowledgeCase, ModelVersion
from app.services.knowledge.dataset_seeder import build_initial_1050_cases, compute_content_hash
from app.services.knowledge.ml_engine import train_and_evaluate_models
from app.services.knowledge.rag_engine import build_and_index_embeddings

logger = logging.getLogger("cyber_sentinel_x.pipeline")


def ensure_initial_knowledge_base(db: Session) -> Dict[str, Any]:
    """Seed 1,050+ verified cases, build RAG vector index, and train baseline ML model if empty."""
    existing_count = db.query(KnowledgeCase).count()
    if existing_count >= 1000:
        if db.query(ModelVersion).count() == 0:
            train_and_evaluate_models(db, "v1.0.0")
        return {"seeded": False, "total_cases": existing_count}

    cases_data = build_initial_1050_cases("v1.0.0")
    existing_hashes = {row[0] for row in db.query(KnowledgeCase.content_hash).all()}

    new_objects: List[KnowledgeCase] = []
    for item in cases_data:
        if item["content_hash"] in existing_hashes:
            continue
        existing_hashes.add(item["content_hash"])
        new_objects.append(KnowledgeCase(**item))

    if new_objects:
        db.bulk_save_objects(new_objects)
        db.commit()

    total = db.query(KnowledgeCase).count()
    verified = db.query(KnowledgeCase).filter(KnowledgeCase.verification_status == "verified").count()

    if not db.query(DatasetVersion).filter(DatasetVersion.version == "v1.0.0").first():
        db.add(
            DatasetVersion(
                version="v1.0.0",
                total_cases=total,
                verified_cases=verified,
                notes="Initial 1,050 curated & licensed defensive cybersecurity cases (synthetic/educational tagged).",
            )
        )
        db.commit()

    rag_info = build_and_index_embeddings(db)
    ml_info = train_and_evaluate_models(db, "v1.0.0")
    logger.info("Knowledge Engine initialized: %d cases, RAG=%s, ML=%s", total, rag_info, ml_info["version_tag"])
    return {"seeded": True, "total_cases": total, "rag": rag_info, "ml": ml_info}


def ingest_cases_batch(
    db: Session,
    items: List[Dict[str, Any]],
    dataset_version: str = "v1.1.0",
) -> Dict[str, Any]:
    """Validate, deduplicate, and ingest a batch of new cybersecurity cases."""
    inserted = 0
    duplicates = 0
    existing_hashes = {row[0] for row in db.query(KnowledgeCase.content_hash).all()}
    base_seq = db.query(KnowledgeCase).count() + 1

    for idx, item in enumerate(items):
        chash = compute_content_hash(item["category"], item["subcategory"], item["input_indicators"])
        if chash in existing_hashes:
            duplicates += 1
            continue
        existing_hashes.add(chash)

        # New external/user-submitted cases default to 'pending' unless explicitly verified with valid source & license
        has_provenance = bool(item.get("source_reference")) and bool(item.get("license_info"))
        status = item.get("verification_status", "pending")
        if status == "verified" and not has_provenance:
            status = "pending"

        mod = (base_seq + idx) % 20
        split_group = "train" if mod < 14 else ("val" if mod < 17 else "test")

        db.add(
            KnowledgeCase(
                case_id=item.get("case_id") or f"CSX-CASE-{base_seq + idx:04d}",
                category=item["category"],
                subcategory=item["subcategory"],
                input_indicators=item["input_indicators"],
                expected_classification=item["expected_classification"],
                severity=item["severity"],
                technical_explanation=item["technical_explanation"],
                recommended_action=item["recommended_action"],
                source_reference=item.get("source_reference", "user-submitted"),
                license_info=item.get("license_info", "Unspecified"),
                is_synthetic=bool(item.get("is_synthetic", True)),
                verification_status=status,
                split_group=split_group,
                dataset_version=dataset_version,
                content_hash=chash,
            )
        )
        inserted += 1

    db.commit()

    total = db.query(KnowledgeCase).count()
    verified = db.query(KnowledgeCase).filter(KnowledgeCase.verification_status == "verified").count()
    dv = db.query(DatasetVersion).filter(DatasetVersion.version == dataset_version).first()
    if dv:
        dv.total_cases = total
        dv.verified_cases = verified
    else:
        db.add(DatasetVersion(version=dataset_version, total_cases=total, verified_cases=verified, notes="Batch ingestion"))
    db.commit()

    if inserted > 0:
        build_and_index_embeddings(db)

    return {"inserted": inserted, "duplicates_skipped": duplicates, "total_cases": total}
