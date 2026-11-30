
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from clients.permissions import IsNotClientUser
from .models import Milestone
from .serializers import MilestoneSerializer


class MilestoneListView(generics.ListAPIView):
    queryset = Milestone.objects.all()
    serializer_class = MilestoneSerializer
    permission_classes = [IsAuthenticated, IsNotClientUser]


class MilestoneCreateView(generics.CreateAPIView):
    queryset = Milestone.objects.all()
    serializer_class = MilestoneSerializer
    permission_classes = [IsAuthenticated, IsNotClientUser]


class MilestoneDetailView(generics.RetrieveAPIView):
    queryset = Milestone.objects.all()
    serializer_class = MilestoneSerializer
    permission_classes = [IsAuthenticated, IsNotClientUser]


class MilestoneUpdateView(generics.UpdateAPIView):
    queryset = Milestone.objects.all()
    serializer_class = MilestoneSerializer
    permission_classes = [IsAuthenticated, IsNotClientUser]


class MilestoneDeleteView(generics.DestroyAPIView):
    queryset = Milestone.objects.all()
    serializer_class = MilestoneSerializer
    permission_classes = [IsAuthenticated, IsNotClientUser]
