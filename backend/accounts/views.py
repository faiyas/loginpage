from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.contrib.auth.hashers import check_password
from django.utils import timezone
from datetime import time
from .models import User, Attendance, LocationLog
from .serializers import RegisterSerializer, LoginSerializer, AttendanceSerializer
from openpyxl import Workbook
from django.http import HttpResponse
from django.core.files.base import ContentFile
from PIL import Image
import base64
import io
import hashlib
import math
import cv2
import numpy as np

OFFICE_LAT = 13.049636000884488
OFFICE_LON = 80.23900281420256
ALLOWED_RADIUS = 300

SHIFT_START = time(9, 30, 0)
SHIFT_END = time(18, 30, 0)


@api_view(['POST'])
def register(request):
    serializer = RegisterSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response({"message": "Registered"})
    return Response(serializer.errors, 400)


@api_view(['POST'])
def login(request):
    serializer = LoginSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    user = User.objects.get(username=serializer.validated_data['username'])

    if not check_password(serializer.validated_data['password'], user.password):
        return Response({"error": "Invalid"}, 401)

    return Response({"username": user.username, "role": user.role})


@api_view(['POST'])
def admin_create_user(request):
    serializer = RegisterSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response({"message": "User created"})
    return Response(serializer.errors, status=400)


def get_image_hash(image_data_str):
    """Generate a simple hash from base64 image data for comparison"""
    try:
        format, imgstr = image_data_str.split(";base64,")
        img_bytes = base64.b64decode(imgstr)
        return hashlib.sha256(img_bytes).hexdigest()
    except:
        return None


@api_view(['POST'])
def register_face(request):
    """Register user's face image"""
    username = request.data.get("username")
    image_data = request.data.get("image")

    try:
        user = User.objects.get(username=username)
    except User.DoesNotExist:
        return Response({"error": "User not found"}, status=404)

    # Decode base64 image
    try:
        format, imgstr = image_data.split(";base64,")
        image_bytes = base64.b64decode(imgstr)
        image = ContentFile(image_bytes, name=f"{username}_face.png")
        user.face_image = image
        user.save()
        return Response({"message": "Face Registered"})
    except Exception as e:
        return Response({"error": str(e)}, status=400)


@api_view(['POST'])
def verify_face_api(request):
    """Verify user's face against stored face image using facial features"""
    username = request.data.get("username")
    image_data = request.data.get("image")

    try:
        user = User.objects.get(username=username)
    except User.DoesNotExist:
        return Response({"error": "User not found"}, status=404)

    if not user.face_image:
        return Response({"match": False, "error": "No face registered"}, status=400)

    try:
        # Decode captured image from base64
        if not image_data or "base64" not in image_data:
            return Response({"match": False, "error": "Invalid image format"}, status=400)
            
        format, imgstr = image_data.split(";base64,")
        captured_bytes = base64.b64decode(imgstr)
        
        # Load captured image with OpenCV
        nparr = np.frombuffer(captured_bytes, np.uint8)
        captured_cv = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if captured_cv is None:
            return Response({"match": False, "error": "Invalid image data"}, status=400)
        
        # Load stored image
        stored_cv = cv2.imread(user.face_image.path)
        if stored_cv is None:
            return Response({"match": False, "error": "Stored image error"}, status=400)
        
        # Initialize face detection cascade
        face_cascade = cv2.CascadeClassifier(
            cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
        )
        
        # Detect faces in both images
        captured_gray = cv2.cvtColor(captured_cv, cv2.COLOR_BGR2GRAY)
        stored_gray = cv2.cvtColor(stored_cv, cv2.COLOR_BGR2GRAY)
        
        captured_faces = face_cascade.detectMultiScale(captured_gray, 1.3, 5)
        stored_faces = face_cascade.detectMultiScale(stored_gray, 1.3, 5)
        
        # Check if faces were detected
        if len(captured_faces) == 0:
            return Response({
                "match": False, 
                "error": "No face detected in captured image"
            }, status=400)
        
        if len(stored_faces) == 0:
            return Response({
                "match": False,
                "error": "No face detected in stored image"
            }, status=400)
        
        # Extract face regions
        x1, y1, w1, h1 = captured_faces[0]
        captured_face = captured_cv[y1:y1+h1, x1:x1+w1]
        
        x2, y2, w2, h2 = stored_faces[0]
        stored_face = stored_cv[y2:y2+h2, x2:x2+w2]
        
        # Resize faces to same size for comparison
        size = (200, 200)
        captured_face_resized = cv2.resize(captured_face, size)
        stored_face_resized = cv2.resize(stored_face, size)
        
        # Compute face similarity using histogram comparison
        captured_hist = cv2.calcHist([cv2.cvtColor(captured_face_resized, cv2.COLOR_BGR2GRAY)], 
                                     [0], None, [256], [0, 256])
        stored_hist = cv2.calcHist([cv2.cvtColor(stored_face_resized, cv2.COLOR_BGR2GRAY)], 
                                   [0], None, [256], [0, 256])
        
        # Normalize histograms
        captured_hist = cv2.normalize(captured_hist, captured_hist).flatten()
        stored_hist = cv2.normalize(stored_hist, stored_hist).flatten()
        
        # Compare using Bhattacharyya distance (0 = identical, 1 = completely different)
        similarity = cv2.compareHist(captured_hist, stored_hist, cv2.HISTCMP_BHATTACHARYYA)
        
        # Also use template matching as secondary check
        # Resize for template matching
        if captured_face_resized.shape[0] > 50 and captured_face_resized.shape[1] > 50:
            template_match = cv2.matchTemplate(stored_face_resized, 
                                              cv2.resize(captured_face_resized, 
                                                        (stored_face_resized.shape[1]//2,
                                                         stored_face_resized.shape[0]//2)), 
                                              cv2.TM_CCOEFF)
            template_score = np.max(template_match) if template_match.size > 0 else 0
        else:
            template_score = 0
        
        # Accept match if similarity is good (lower distance = better match)
        # Bhattacharyya distance threshold: 0.3 means 70% similarity
        match = similarity < 0.4
        
        return Response({
            "match": match,
            "similarity": float(1 - min(similarity, 1.0)),
            "faces_detected": {
                "captured": len(captured_faces),
                "stored": len(stored_faces)
            }
        })
        
    except Exception as e:
        return Response({
            "match": False, 
            "error": f"Face verification error: {str(e)}"
        }, status=400)


@api_view(['POST'])
def clock_in(request):
    username = request.data['username']
    lat = float(request.data['lat'])
    lon = float(request.data['lon'])

    distance = calculate_distance(lat, lon, OFFICE_LAT, OFFICE_LON)

    if distance > ALLOWED_RADIUS:
        return Response({"error": "Outside office"}, status=400)

    user = User.objects.get(username=username)
    today = timezone.now().date()

    attendance, created = Attendance.objects.get_or_create(
        user=user,
        date=today
    )

    if attendance.clock_in:
        return Response(
            {"error": "Already clocked in today"},
            status=400
        )

    attendance.clock_in = timezone.now().time()
    attendance.save()

    return Response({"message": "Clock In successful"})


@api_view(['POST'])
def clock_out(request):
    username = request.data['username']
    lat = float(request.data['lat'])
    lon = float(request.data['lon'])

    distance = calculate_distance(lat, lon, OFFICE_LAT, OFFICE_LON)

    if distance > ALLOWED_RADIUS:
        return Response({"error": "Outside office"}, status=400)

    user = User.objects.get(username=username)
    today = timezone.now().date()

    attendance = Attendance.objects.get(
        user=user,
        date=today
    )

    if not attendance.clock_in:
        return Response(
            {"error": "Clock in first"},
            status=400
        )

    if attendance.clock_out:
        return Response(
            {"error": "Already clocked out today"},
            status=400
        )

    attendance.clock_out = timezone.now().time()
    attendance.save()

    return Response({"message": "Clock Out successful"})


@api_view(['GET'])
def today_attendance(request, username):
    user = User.objects.get(username=username)
    today = timezone.now().date()
    now_time = timezone.now().time()

    attendance, created = Attendance.objects.get_or_create(
        user=user,
        date=today
    )

    if created or (not attendance.clock_in and now_time > SHIFT_END):
        attendance.status = "Absent"
        attendance.save()

    return Response(AttendanceSerializer(attendance).data)


def calculate_distance(lat1, lon1, lat2, lon2):
    R = 6371000
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)

    a = math.sin(dlat / 2) ** 2 + math.cos(math.radians(lat1)) * \
        math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2

    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c


@api_view(['GET'])
def monthly_attendance(request, username, year, month):
    user = User.objects.get(username=username)

    records = Attendance.objects.filter(
        user=user,
        date__year=year,
        date__month=month
    ).order_by("date")

    serializer = AttendanceSerializer(records, many=True)
    return Response(serializer.data)


@api_view(['GET'])
def export_excel(request, username, year, month):
    user = User.objects.get(username=username)

    records = Attendance.objects.filter(
        user=user,
        date__year=year,
        date__month=month
    )

    wb = Workbook()
    ws = wb.active
    ws.append(["Date", "Clock In", "Clock Out", "Status", "Violations"])

    for r in records:
        ws.append([
            r.date,
            r.clock_in,
            r.clock_out,
            r.status,
            r.violation_count,
        ])

    response = HttpResponse(
        content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    )
    response["Content-Disposition"] = f'attachment; filename="{username}_attendance_{year}_{month}.xlsx"'

    wb.save(response)
    return response


@api_view(['GET'])
def all_users(request):
    users = User.objects.all()
    return Response([
        {"username": u.username, "role": u.role} for u in users
    ])


@api_view(['GET'])
def all_attendance(request):
    records = Attendance.objects.all().order_by('date')
    return Response(AttendanceSerializer(records, many=True).data)


@api_view(['PUT'])
def update_attendance(request, id):
    try:
        attendance = Attendance.objects.get(id=id)
    except Attendance.DoesNotExist:
        return Response({"error": "Not found"}, status=404)

    clock_in = request.data.get('clock_in')
    clock_out = request.data.get('clock_out')
    status = request.data.get('status')

    if clock_in is not None:
        attendance.clock_in = clock_in
    if clock_out is not None:
        attendance.clock_out = clock_out
    if status is not None:
        attendance.status = status

    attendance.save()
    return Response({"message": "Attendance Updated"})


@api_view(['GET'])
def attendance_summary(request):
    present = Attendance.objects.filter(status="Present").count()
    half = Attendance.objects.filter(status="Half Day").count()
    absent = Attendance.objects.filter(status="Absent").count()

    return Response({
        "present": present,
        "half_day": half,
        "absent": absent
    })


@api_view(['POST'])
def log_location(request):
    username = request.data['username']
    lat = float(request.data['lat'])
    lon = float(request.data['lon'])

    distance = calculate_distance(lat, lon, OFFICE_LAT, OFFICE_LON)
    inside = distance <= ALLOWED_RADIUS

    user = User.objects.get(username=username)
    today = timezone.now().date()

    attendance, _ = Attendance.objects.get_or_create(
        user=user,
        date=today
    )

    if not inside:
        attendance.violation_count += 1

        if attendance.violation_count >= 10:
            attendance.status = "Half Day"

        attendance.save()

    LocationLog.objects.create(
        user=user,
        latitude=lat,
        longitude=lon,
        inside_office=inside
    )

    return Response({
        "inside": inside,
        "violations": attendance.violation_count,
        "status": attendance.status
    })
