
from rest_framework import serializers
from .models import Client
from projects.models import Project
import re


class ClientSerializer(serializers.ModelSerializer):
    projects = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=Project.objects.all(),
        required=False
    )

    project_names = serializers.StringRelatedField(
        source="projects",
        many=True,
        read_only=True
    )

    has_account = serializers.SerializerMethodField()
    account_username = serializers.SerializerMethodField()

    class Meta:
        model = Client

        fields = [
            "id",
            "client_name",
            "project_name",
            "projects",
            "project_names",
            "email",
            "phone_number",
            "address",
            "user",
            "has_account",
            "account_username",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "user",
            "has_account",
            "account_username",
            "created_at",
            "updated_at",
        ]

    def get_has_account(self, obj):
        return bool(obj.user_id)

    def get_account_username(self, obj):
        return obj.user.username if obj.user_id else None

    def validate_client_name(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Client name is required."
            )

        return value

    def validate_email(self, value):
        value = value.strip()

        if value and not re.match(
            r"^[^@\s]+@[^@\s]+\.[^@\s]+$", value
        ):
            raise serializers.ValidationError(
                "Enter a valid email address."
            )

        return value

    def validate_phone_number(self, value):
        value = value.strip()

        if value and not re.fullmatch(r"[0-9]{10}", value):
            raise serializers.ValidationError(
                "Phone number must contain exactly 10 digits."
            )

        return value
