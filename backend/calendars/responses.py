"""
Unified API response wrapper. Catalog §1: status, message, data.
"""
from rest_framework.response import Response


def api_response(data=None, message="", status_code=200):
    """Return JSON { status, message, data } with given status_code."""
    payload = {"status": status_code, "message": message, "data": data}
    return Response(payload, status=status_code)
