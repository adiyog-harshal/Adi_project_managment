
from django.contrib.auth import get_user_model
from django.utils.crypto import get_random_string
from django.utils.text import slugify
from django.db import transaction

from rest_framework import viewsets, filters, status
from rest_framework.decorators import action
from rest_framework.permissions import BasePermission
from rest_framework.response import Response

from .models import Client
from .serializers import ClientSerializer
from history.services import log_activity


User = get_user_model()


class IsSuperUser(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.is_superuser
        )


class ClientViewSet(viewsets.ModelViewSet):
    queryset = Client.objects.all().select_related(
        "user"
    ).prefetch_related("projects")

    serializer_class = ClientSerializer
    permission_classes = [IsSuperUser]

    filter_backends = [filters.SearchFilter]
    search_fields = [
        "client_name",
        "project_name",
        "address",
    ]

    def get_client_values(self, client):
        return {
            "client_name": client.client_name,
            "project_name": client.project_name,
            "email": client.email,
            "phone_number": client.phone_number,
            "address": client.address,
        }

    # CLIENT ACTIVITY HISTORY

    def perform_create(self, serializer):
        client = serializer.save()

        log_activity(
            user=self.request.user,
            module="Clients",
            action="Created",
            object_id=client.id,
            object_name=client.client_name,
            description=f"Client '{client.client_name}' was created.",
            new_values=self.get_client_values(client),
        )

    def perform_update(self, serializer):
        client = self.get_object()
        old_values = self.get_client_values(client)

        client = serializer.save()
        new_values = self.get_client_values(client)

        changed_fields = [
            field for field in old_values
            if old_values[field] != new_values[field]
        ]

        if changed_fields:
            log_activity(
                user=self.request.user,
                module="Clients",
                action="Updated",
                object_id=client.id,
                object_name=client.client_name,
                description=(
                    f"Client '{client.client_name}' was updated. "
                    f"Changed fields: {', '.join(changed_fields)}."
                ),
                old_values={
                    field: old_values[field]
                    for field in changed_fields
                },
                new_values={
                    field: new_values[field]
                    for field in changed_fields
                },
            )

    def perform_destroy(self, instance):
        old_values = self.get_client_values(instance)

        log_activity(
            user=self.request.user,
            module="Clients",
            action="Deleted",
            object_id=instance.id,
            object_name=instance.client_name,
            description=f"Client '{instance.client_name}' was deleted.",
            old_values=old_values,
        )

        instance.delete()

    # CREATE CLIENT LOGIN ACCOUNT

    @action(
        detail=True,
        methods=["post"],
        url_path="create-account",
        permission_classes=[IsSuperUser],
    )
    def create_account(self, request, pk=None):
        client = self.get_object()

        if client.user_id:
            return Response(
                {"error": "This client already has a login account."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        base_username = (
            slugify(client.client_name).replace("-", "_")[:140]
            or "client"
        )

        username = base_username
        counter = 1

        while User.objects.filter(username=username).exists():
            suffix = f"_{counter}"
            username = base_username[:150 - len(suffix)] + suffix
            counter += 1

        password = get_random_string(16)

        with transaction.atomic():
            user = User.objects.create_user(
                username=username,
                email=client.email,
                first_name=client.client_name[:150],
                password=password,
            )

            client.user = user
            client.save(update_fields=["user", "updated_at"])

            log_activity(
                user=request.user,
                module="Clients",
                action="Created",
                object_id=client.id,
                object_name=client.client_name,
                description=(
                    f"Login account was created for client "
                    f"'{client.client_name}'. Username: {username}."
                ),
                new_values={"account_username": username},
            )

        return Response(
            {
                "message": "Client account created successfully.",
                "username": username,
                "password": password,
            },
            status=status.HTTP_201_CREATED,
        )

    # RESET CLIENT LOGIN PASSWORD

    @action(
        detail=True,
        methods=["post"],
        url_path="reset-account-password",
        permission_classes=[IsSuperUser],
    )
    def reset_account_password(self, request, pk=None):
        client = self.get_object()

        if not client.user_id:
            return Response(
                {"error": "This client does not have a login account."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        password = get_random_string(16)

        with transaction.atomic():
            client.user.set_password(password)
            client.user.save(update_fields=["password"])

            log_activity(
                user=request.user,
                module="Clients",
                action="Updated",
                object_id=client.id,
                object_name=client.client_name,
                description=(
                    f"Login password was reset for client "
                    f"'{client.client_name}'."
                ),
            )

        return Response({
            "message": "Client password reset successfully.",
            "username": client.user.username,
            "password": password,
        })
