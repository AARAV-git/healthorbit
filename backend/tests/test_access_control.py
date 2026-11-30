import os, sys

import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))
from common import auth, db                       # noqa: E402
from common.responses import ApiError             # noqa: E402

LINKS = {}


@pytest.fixture(autouse=True)
def fake_db(monkeypatch):
    LINKS.clear()
    monkeypatch.setattr(db, "get_item", lambda table, key, consistent=False: LINKS.get((key["patientId"], key["linkedUserId"])))


def link(patient, user, status="ACTIVE", relation="FAMILY"):
    LINKS[(patient, user)] = {"patientId": patient, "linkedUserId": user, "status": status, "relation": relation}


def test_patient_can_access_self():
    assert auth.can_access_patient("p1", "p1")


def test_no_link_no_access():
    assert not auth.can_access_patient("doc", "p1")


@pytest.mark.parametrize("status,expected", [("ACTIVE", True), ("PENDING", False), ("REVOKED", False)])
def test_only_active_link_grants_access(status, expected):
    link("p1", "doc", status, "PHYSICIAN")
    assert auth.can_access_patient("doc", "p1") is expected


def test_link_is_directional_and_per_patient():
    link("p1", "doc", relation="PHYSICIAN")
    assert not auth.can_access_patient("doc", "p2")     # other patient
    assert not auth.can_access_patient("p1", "doc")     # reverse direction


def test_relation_restriction():
    link("p1", "fam", relation="FAMILY")
    assert auth.can_access_patient("fam", "p1")
    assert not auth.can_access_patient("fam", "p1", relations=("PHYSICIAN",))


def test_assert_raises_403():
    with pytest.raises(ApiError) as e:
        auth.assert_patient_access("stranger", "p1")
    assert e.value.status == 403


def test_empty_ids_denied():
    assert not auth.can_access_patient("", "p1") and not auth.can_access_patient("p1", "")


def test_role_parsing_and_require_role():
    ev = {"requestContext": {"authorizer": {"claims": {"sub": "u1", "cognito:groups": "[PHYSICIAN]"}}}}
    assert auth.get_role(ev) == "PHYSICIAN"
    assert auth.require_role(ev, "PHYSICIAN")["userId"] == "u1"
    with pytest.raises(ApiError):
        auth.require_role(ev, "PATIENT")
    with pytest.raises(ApiError):
        auth.current_user({})
