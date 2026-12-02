
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from .models import Designation
from .serializers import DesignationSerializer
from clients.permissions import IsNotClientUser


class DesignationListCreateView(generics.ListCreateAPIView):

    queryset = Designation.objects.all().order_by("name")
    serializer_class = DesignationSerializer

    permission_classes = [
        IsAuthenticated,
        IsNotClientUser
    ]


class DesignationDetailView(generics.RetrieveUpdateDestroyAPIView):

    queryset = Designation.objects.all()
    serializer_class = DesignationSerializer

    permission_classes = [
        IsAuthenticated,
        IsNotClientUser
    ]
