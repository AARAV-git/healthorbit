"""Cognito PostConfirmation trigger: creates the Users row and adds the user to a role group."""
import logging

from common import db
from common.constants import ALL_ROLES, LANGUAGES, SELF_SIGNUP_ROLES, Role, iso_utc, now_utc

log = logging.getLogger()


def handler(event, context):
    if event.get("triggerSource") != "PostConfirmation_ConfirmSignUp":
        return event
    attrs = event["request"]["userAttributes"]
    role = attrs.get("custom:role", Role.PATIENT)
    if role not in SELF_SIGNUP_ROLES:     # HOSPITAL_ADMIN must be assigned manually
        role = Role.PATIENT
    lang = attrs.get("locale", "en")
    item = {
        "userId": attrs["sub"], "name": attrs.get("name") or attrs.get("email", "").split("@")[0],
        "role": role, "email": attrs.get("email"), "phone": attrs.get("phone_number"),
        "language": lang if lang in LANGUAGES else "en", "createdAt": iso_utc(now_utc()),
    }
    db.put_item("users", item)

    import boto3
    boto3.client("cognito-idp").admin_add_user_to_group(
        UserPoolId=event["userPoolId"], Username=event["userName"], GroupName=role)
    log.info("Created user %s as %s", attrs["sub"], role)
    return event          # Cognito requires the event to be returned
