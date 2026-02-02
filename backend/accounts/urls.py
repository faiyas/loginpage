from django.urls import path
from .views import register, login, clock_in, clock_out, today_attendance, log_location, monthly_attendance, export_excel, all_users, all_attendance, admin_create_user, update_attendance, attendance_summary, register_face, verify_face_api

urlpatterns = [
 path("register/",register),
 path("login/",login),
 path("clock-in/",clock_in),
 path("clock-out/",clock_out),
 path("attendance/<str:username>/",today_attendance),
 path("log-location/", log_location),
	path("monthly/<str:username>/<int:year>/<int:month>/", monthly_attendance),
	path("export/<str:username>/<int:year>/<int:month>/", export_excel),
	path("register-face/", register_face),
	path("verify-face/", verify_face_api),
	path("admin/users/", all_users),
	path("admin/attendance/", all_attendance),
	path("admin/create-user/", admin_create_user),
	path("admin/update-attendance/<int:id>/", update_attendance),
	path("admin/summary/", attendance_summary),
]
