"""DynamoDB helpers. No other module talks to boto3 for DynamoDB directly.

boto3 is imported lazily so pure-logic unit tests run without AWS config.
"""
import json
from decimal import Decimal

from .constants import TABLE_PREFIX

_resource = None


class ConditionFailed(Exception):
    """A conditional write was rejected."""


def _res():
    global _resource
    if _resource is None:
        import boto3
        _resource = boto3.resource("dynamodb")
    return _resource


def table(name: str):
    return _res().Table(f"{TABLE_PREFIX}-{name}")


def Key(name):
    from boto3.dynamodb.conditions import Key as _K
    return _K(name)


def Attr(name):
    from boto3.dynamodb.conditions import Attr as _A
    return _A(name)


def clean(obj):
    """Floats -> Decimal, drop None values (DynamoDB rejects floats)."""
    def strip(o):
        if isinstance(o, dict):
            return {k: strip(v) for k, v in o.items() if v is not None}
        if isinstance(o, list):
            return [strip(v) for v in o]
        return o
    return json.loads(json.dumps(strip(obj), default=str), parse_float=Decimal)


def _is_cond_fail(exc) -> bool:
    return getattr(exc, "response", {}).get("Error", {}).get("Code") == "ConditionalCheckFailedException"


def get_item(name, key, consistent=False):
    return table(name).get_item(Key=key, ConsistentRead=consistent).get("Item")


def put_item(name, item, condition=None):
    kwargs = {"Item": clean(item)}
    if condition is not None:
        kwargs["ConditionExpression"] = condition
    try:
        table(name).put_item(**kwargs)
    except Exception as exc:
        if _is_cond_fail(exc):
            raise ConditionFailed() from exc
        raise
    return item


def update_item(name, key, update_expression, values=None, names=None, condition=None):
    """Returns the updated item (ALL_NEW). Raises ConditionFailed if condition fails."""
    kwargs = {"Key": key, "UpdateExpression": update_expression, "ReturnValues": "ALL_NEW"}
    if values:
        kwargs["ExpressionAttributeValues"] = clean(values)
    if names:
        kwargs["ExpressionAttributeNames"] = names
    if condition:
        kwargs["ConditionExpression"] = condition
    try:
        return table(name).update_item(**kwargs).get("Attributes")
    except Exception as exc:
        if _is_cond_fail(exc):
            raise ConditionFailed() from exc
        raise


def delete_item(name, key):
    table(name).delete_item(Key=key)


def query(name, key_condition, index=None, filter_expression=None, limit=None, scan_forward=True):
    """Paginated query. `limit` caps the number of returned items."""
    kwargs = {"KeyConditionExpression": key_condition, "ScanIndexForward": scan_forward}
    if index:
        kwargs["IndexName"] = index
    if filter_expression is not None:
        kwargs["FilterExpression"] = filter_expression
    t = table(name)
    items = []
    while True:
        if limit:
            kwargs["Limit"] = limit - len(items) if not filter_expression else limit
        resp = t.query(**kwargs)
        items.extend(resp.get("Items", []))
        if limit and len(items) >= limit:
            return items[:limit]
        if "LastEvaluatedKey" not in resp:
            return items
        kwargs["ExclusiveStartKey"] = resp["LastEvaluatedKey"]


def scan(name, filter_expression=None):
    """Only for tiny tables (organizations) and daily maintenance jobs."""
    kwargs = {}
    if filter_expression is not None:
        kwargs["FilterExpression"] = filter_expression
    t = table(name)
    items = []
    while True:
        resp = t.scan(**kwargs)
        items.extend(resp.get("Items", []))
        if "LastEvaluatedKey" not in resp:
            return items
        kwargs["ExclusiveStartKey"] = resp["LastEvaluatedKey"]


def batch_put(name, items):
    with table(name).batch_writer() as bw:
        for it in items:
            bw.put_item(Item=clean(it))
