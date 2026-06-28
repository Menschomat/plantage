"""
MicroPython ESP32-S3-CAM camera initialization and frame capture wrapper.
"""

try:
    import camera
except ImportError:
    camera = None


def init_camera():
    if camera is None:
        print("camera: hardware module not present (running in emulator)")
        return False
    try:
        # Standard OV2640 camera initialization for ESP32-S3-CAM
        camera.init(0, format=camera.JPEG)
        return True
    except Exception as e:
        print("camera: init failed", e)
        return False


def capture_jpeg():
    if camera is None:
        return None
    try:
        return camera.capture()
    except Exception as e:
        print("camera: capture failed", e)
        return None
