"""Identity + privacy control. Every patient-data read goes through can_access_patient()."""
from . import db
from .constants import ALL_ROLES, LinkStatus
from .responses import ApiError


def get_claims(event) -> dict:
    return ((event.get("requestContext") or {}).get("authorizer") or {}).get("claims") or {}


def _parse_groups(raw):
    if not raw:
        return []
    if isinstance(raw, list):
        return [str(g) for g in raw]
    return [g for g in str(raw).strip("[]").replace(",", " ").split() if g]


def get_role(event):
    groups = _parse_groups(get_claims(event).get("cognito:groups"))
    for role in ALL_ROLES:          # fixed priority if someone is in several groups
        if role in groups:
            return role
    return None


def current_user(event) -> dict:
    claims = get_claims(event)
    uid = claims.get("sub")
    if not uid:
        raise ApiError(401, "UNAUTHENTICATED", "Missing identity")
    return {"userId": uid, "role": get_role(event), "email": claims.get("email"), "claims": claims}


def require_role(event, *roles) -> dict:
    user = current_user(event)
    if user["role"] not in roles:
        raise ApiError(403, "FORBIDDEN", f"Requires role: {', '.join(roles)}")
    return user


def can_access_patient(user_id: str, patient_id: str, relations=None) -> bool:
    """True if the user is the patient, or holds an ACTIVE care link to the patient.
    `relations` optionally restricts which link relations count (e.g. only PHYSICIAN)."""
    if not user_id or not patient_id:
        return False
    if user_id == patient_id:
        return True
    link = db.get_item("care-links", {"patientId": patient_id, "linkedUserId": user_id})
    if not link or link.get("status") != LinkStatus.ACTIVE:
        return False
    return relations is None or link.get("relation") in relations


def assert_patient_access(user_id, patient_id, relations=None):
    if not can_access_patient(user_id, patient_id, relations):
        raise ApiError(403, "NO_ACCESS", "You do not have an active care link with this patient")
