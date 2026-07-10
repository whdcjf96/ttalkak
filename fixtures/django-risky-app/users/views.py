from django.http import JsonResponse

DEBUG = True


def profile(request):
    return JsonResponse({"ok": True})
