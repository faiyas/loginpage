from django.db import models
from django.contrib.auth.hashers import make_password

class User(models.Model):
    ROLE_CHOICES = (
        ("admin", "admin"),
        ("employee", "employee"),
    )
    username = models.CharField(max_length=100, unique=True)
    email = models.EmailField(unique=True)
    password = models.CharField(max_length=255)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default="employee")
    face_image = models.ImageField(upload_to="faces/", null=True, blank=True)

    def save(self,*args,**kwargs):
        if not self.password.startswith("pbkdf2_"):
            self.password = make_password(self.password)
        super().save(*args,**kwargs)

    def __str__(self):
        return self.username


class Attendance(models.Model):
    user = models.ForeignKey(User,on_delete=models.CASCADE)
    date = models.DateField()
    clock_in = models.TimeField(null=True)
    clock_out = models.TimeField(null=True)
    violation_count = models.IntegerField(default=0)
    status = models.CharField(
        max_length=20,
        default="Present"
    )

class LocationLog(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    latitude = models.FloatField()
    longitude = models.FloatField()
    timestamp = models.DateTimeField(auto_now_add=True)
    inside_office = models.BooleanField()

    def __str__(self):
        return f"{self.user.username} - {self.timestamp}"
