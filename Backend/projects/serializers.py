from rest_framework import serializers
from .models import Project, ProjectComment, Notification, Resource, Attachment


class ProjectSerializer(serializers.ModelSerializer):

    progress = serializers.SerializerMethodField()

    client_name = serializers.CharField(
        source="client.client_name",
        read_only=True
    )

    class Meta:
        model = Project
        fields = '__all__'
        read_only_fields = ['completed_at']

    def get_fields(self):
        fields = super().get_fields()

        request = self.context.get("request")

        if not request or not request.user.is_superuser:
            fields.pop("client_name", None)

        return fields

    def validate_project_name(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Project name cannot be empty."
            )

        existing_projects = Project.objects.filter(
            project_name__iexact=value
        )

        # Allow the current project name while editing that project
        if self.instance:
            existing_projects = existing_projects.exclude(
                id=self.instance.id
            )

        if existing_projects.exists():
            raise serializers.ValidationError(
                "A project with this name already exists."
            )

        return value

    def get_progress(self, obj):
        total_tasks = getattr(obj, 'total_tasks', 0)
        completed_tasks = getattr(obj, 'completed_tasks', 0)

        if total_tasks == 0:
            return 0

        return round((completed_tasks / total_tasks) * 100)

class NotificationSerializer(serializers.ModelSerializer):

    class Meta:
        model = Notification
        fields = [
            'id',
            'recipient',
            'message',
            'is_read',
            'created_at',
        ]
        read_only_fields = [
            'id',
            'recipient',
            'message',
            'created_at',
        ]


class ResourceSerializer(serializers.ModelSerializer):

    class Meta:
        model = Resource
        fields = [
            'id',
            'resource_name',
            'resource_type',
            'project',
            'task',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'created_at',
            'updated_at',
        ]


class AttachmentSerializer(serializers.ModelSerializer):

    class Meta:
        model = Attachment
        fields = [
            'id',
            'file',
            'project',
            'task',
            'comment',
            'uploaded_by',
            'created_at',
        ]
        read_only_fields = [
            'id',
            'uploaded_by',
            'created_at',
        ]

    def validate_file(self, file):
        max_size = 50 * 1024 * 1024

        if file.size > max_size:
            raise serializers.ValidationError(
                'File size cannot exceed 50 MB.'
            )

        return file


class ProjectCommentSerializer(serializers.ModelSerializer):

    username = serializers.CharField(
        source='user.username',
        read_only=True
    )

    class Meta:
        model = ProjectComment
        fields = [
            'id',
            'project',
            'user',
            'username',
            'message',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'project',
            'user',
            'username',
            'created_at',
            'updated_at',
        ]

    def validate_message(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                'Comment cannot be empty.'
            )

        return value

class ClientProjectSerializer(serializers.ModelSerializer):

    class Meta:
        model = Project
        fields = [
            'id',
            'project_name',
            'description',
            'start_date',
            'end_date',
            'status',
            'created_at',
            'updated_at',
        ]

        read_only_fields = fields
