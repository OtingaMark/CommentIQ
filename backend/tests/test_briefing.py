from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def brief(*texts):
    response = client.post("/api/analyze", json={
        "local_only": True,
        "comments": [{"text": text} for text in texts],
    })
    assert response.status_code == 200
    rows = response.json()["findings"]
    for group in rows:
        ids = group["evidence_ids"]
        assert ids and len(ids) == len(set(ids))
        assert all(1 <= int(key) <= len(texts) for key in ids)
    return {group["key"]: group for group in rows}


def test_priority_and_evidence_overlap():
    groups = brief("Great tutorial", "Great lesson", "Great demo", "Kill yourself",
                   "You suck, the audio is too quiet and this is confusing.",
                   "The sound is low.", "The audio is too loud.", "Asante sana")
    assert next(iter(groups)) == "urgent"
    assert groups["praise"]["evidence_ids"] == ["1", "2", "3"]
    assert groups["quiet"]["evidence_ids"] == ["5", "6"]
    assert groups["care"]["evidence_ids"] == groups["clarity"]["evidence_ids"] == ["5"]
    assert groups["quiet"]["contrast"] == groups["loud"]["label"]
    assert groups["unknown"]["evidence_ids"] == ["8"]
    assert "You suck" not in str(groups)


def test_needs_and_conflicting_language():
    groups = brief("Please cover API authentication!", "Can you show login next?",
                   "The captions are missing", "I disagree with this approach",
                   "How did this work?", "Great tutorial lakini audio is low",
                   "The sound isn't too loud", "Please cover PostgreSQL")
    assert groups["auth"]["evidence_ids"] == ["1", "2"]
    assert groups["captions"]["evidence_ids"] == ["3"]
    assert groups["disagree"]["evidence_ids"] == ["4"]
    assert groups["questions"]["evidence_ids"] == ["5"]
    assert groups["unknown"]["evidence_ids"] == ["6", "7"]
    assert groups["postgres"]["evidence_ids"] == ["8"]
    assert "quiet" not in groups and "loud" not in groups


def test_unresolved_only_has_no_suggested_problem():
    assert list(brief("🙄", "Interesting...")) == ["unknown"]


def test_praise_requires_a_specific_cue():
    groups = brief("Great tutorial", "I love how you explain difficult topics in simple language.",
                   "Great examples!", "Great audio!", "This tutorial finally made database normalization make sense. Thank you!")
    assert groups["praise"]["evidence_ids"] == ["1"]
    assert groups["praise-clarity"]["evidence_ids"] == ["2", "5"]
    assert groups["praise-example"]["evidence_ids"] == ["3"]
    assert groups["praise-audio"]["evidence_ids"] == ["4"]


def test_direct_requests_and_inferred_resources_are_separate():
    groups = brief("Please cover API authentication!", "How did this work?",
                   "You suck, the audio is too quiet and this is confusing.",
                   "The audio is too loud.", "I disagree with the approach.")
    assert "tutorial" in groups["auth"]["suggestion"]
    assert "reply" in groups["questions"]["suggestion"]
    assert "resource" in groups["clarity"]["suggestion"]
    assert "Compare" in groups["quiet"]["suggestion"]
    assert groups["care"]["evidence_ids"] == ["3"]
    assert groups["disagree"]["evidence_ids"] == ["5"]


def test_captions_are_not_counted_as_two_issues():
    assert list(brief("Please add captions")) == ["captions"]
    assert "captions" not in brief("No problem with the captions. Great work!")


def test_promotional_language_and_negation():
    groups = brief("DM me for guaranteed 10x crypto returns. WhatsApp me now!",
                   "The audio isn't too loud", "The explanation was not unclear")
    assert groups["promotion"]["evidence_ids"] == ["1"]
    assert groups["unknown"]["evidence_ids"] == ["2", "3"]
    assert "loud" not in groups and "clarity" not in groups
