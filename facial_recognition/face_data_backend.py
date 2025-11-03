from fastapi import FastAPI, File, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
import numpy as np
import cv2
import os
import io

app = FastAPI()

# Allow frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # change this to your frontend domain for security
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load Haar cascade for face detection
face_cascade = cv2.CascadeClassifier("haarcascade_frontalface_alt.xml")

DATASET_PATH = "./face_dataset/"
os.makedirs(DATASET_PATH, exist_ok=True)

@app.post("/register-face")
async def register_face(name: str = Form(...), file: UploadFile = File(...)):
    """Receive a face image and save processed data"""
    try:
        # Convert uploaded file to numpy image
        image_bytes = await file.read()
        img_array = np.frombuffer(image_bytes, np.uint8)
        frame = cv2.imdecode(img_array, cv2.IMREAD_COLOR)

        # Convert to grayscale for detection
        gray_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        faces = face_cascade.detectMultiScale(gray_frame, 1.3, 5)

        if len(faces) == 0:
            return {"success": False, "message": "No face detected"}

        # Sort and take the largest face
        faces = sorted(faces, key=lambda x: x[2]*x[3], reverse=True)
        x, y, w, h = faces[0]

        offset = 5
        face_offset = frame[y-offset:y+h+offset, x-offset:x+w+offset]
        face_selection = cv2.resize(face_offset, (100, 100))

        # Save face data to npy file
        file_path = os.path.join(DATASET_PATH, f"{name}.npy")
        if os.path.exists(file_path):
            existing_data = np.load(file_path)
            updated_data = np.vstack([existing_data, face_selection.reshape(1, -1)])
        else:
            updated_data = face_selection.reshape(1, -1)

        np.save(file_path, updated_data)

        return {"success": True, "message": f"Face data saved for {name}", "count": len(updated_data)}

    except Exception as e:
        return {"success": False, "error": str(e)}
