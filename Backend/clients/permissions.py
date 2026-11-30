
from rest_framework.permissions import BasePermission

from .models import Client


def is_client_user(user):
    """
    Return True when the authenticated user is linked
    to a Client record.
    """
    if not user or not user.is_authenticated:
        return False

    return Client.objects.filter(user_id=user.id).exists()


class IsNotClientUser(BasePermission):
    """
    Allow authenticated non-client users.
    Block users linked to a Client account.
    """

    message = "Client accounts cannot access this module."

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and not is_client_user(request.user)
        )
