from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.csrf import ensure_csrf_cookie
from django.middleware.csrf import get_token
from django.contrib.auth.models import User
from django.contrib.auth import authenticate, login, logout
import json

def home(request):
    return JsonResponse({
        "message": "Welcome to ShopEasy Backend!"
    })
@csrf_exempt
def signup(request):
    if request.method != "POST":
        return JsonResponse({
            "message": "Only POST requests are allowed."
        }, status=405)

    try:
        data = json.loads(request.body)

        name = data.get("name", "").strip()
        email = data.get("email", "").lower().strip()
        password = data.get("password", "")

        if not name or not email or not password:
            return JsonResponse({
                "message": "All fields are required!"
            }, status=400)

        from django.core.validators import validate_email
        from django.core.exceptions import ValidationError

        try:
            validate_email(email)
        except ValidationError:
            return JsonResponse({
                "message": "Enter a valid email address!"
            }, status=400)

        if len(password) < 6:
            return JsonResponse({
                "message": "Password must contain at least 6 characters!"
            }, status=400)

        if User.objects.filter(username=email).exists():
            return JsonResponse({
                "message": "Email already registered!"
            }, status=400)

        user = User.objects.create_user(
            username=email,
            email=email,
            first_name=name,
            password=password
        )

        return JsonResponse({
            "message": "Registration successful!"
        }, status=201)

    except json.JSONDecodeError:
        return JsonResponse({
            "message": "Invalid request data!"
        }, status=400)
@csrf_exempt
def user_login(request):
    if request.method == "POST":
        data = json.loads(request.body)

        email = data.get("email", "").lower().strip()
        password = data.get("password", "")

        user = authenticate(
            request,
            username=email,
            password=password
        )

        if user is not None:
            login(request, user)

            return JsonResponse({
                "message": "Login successful!"
            })

        return JsonResponse({
            "message": "Invalid email or password!"
        }, status=400)

    return JsonResponse({
        "message": "Only POST requests are allowed."
    }, status=405)
@csrf_exempt
def user_logout(request):
    if request.method == "POST":
        logout(request)

        return JsonResponse({
            "message": "Logout successful!"
        })

    return JsonResponse({
        "message": "Only POST requests are allowed."
    }, status=405)
@ensure_csrf_cookie
def check_login(request):
    if request.user.is_authenticated:
        return JsonResponse({
            "logged_in": True,
            "csrfToken": get_token(request)
        })

    return JsonResponse({
        "logged_in": False,
        "csrfToken": get_token(request)
    })