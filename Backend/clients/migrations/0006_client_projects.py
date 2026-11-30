from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('clients', '0005_client_user'),
        ('projects', '0010_remove_projectmember_unique_user_per_project_and_more'),
    ]

    operations = [
        migrations.AddField(
            model_name='client',
            name='projects',
            field=models.ManyToManyField(
                blank=True,
                related_name='clients',
                to='projects.project',
            ),
        ),
    ]
