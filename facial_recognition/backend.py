from fastapi import FastAPI, File, Form, UploadFile
from fastapi.middleware.cors import CORSMiddleware
import numpy as np
import cv2
import os

app = FastAPI()

# Allow frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Change to your site domain in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Paths
DATASET_PATH = "/Users/aryansahni/software/facial_recognition/face_dataset/"
os.makedirs(DATASET_PATH, exist_ok=True)
FACE_CASCADE_PATH = "/Users/aryansahni/software/facial_recognition/haarcascade_frontalface_alt.xml"

# Load Haar Cascade
face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_alt.xml')

########## KNN CODE ############
def distance(v1, v2):
    return np.sqrt(((v1 - v2) ** 2).sum())

def knn(train, test, k=5):
    dist = []
    for i in range(train.shape[0]):
        ix = train[i, :-1]
        iy = train[i, -1]
        d = distance(test, ix)
        dist.append([d, iy])
    dk = sorted(dist, key=lambda x: x[0])[:k]
    labels = np.array(dk)[:, -1]
    output = np.unique(labels, return_counts=True)
    index = np.argmax(output[1])
    return output[0][index]
################################

def load_dataset():
    face_data = []
    labels = []
    class_id = 0
    names = {}

    for fx in os.listdir(DATASET_PATH):
        if fx.endswith(".npy"):
            names[class_id] = fx[:-4]
            data_item = np.load(os.path.join(DATASET_PATH, fx))
            face_data.append(data_item)
            target = class_id * np.ones((data_item.shape[0],))
            labels.append(target)
            class_id += 1

    if not face_data:
        raise ValueError("No face data found in dataset path!")

    face_dataset = np.concatenate(face_data, axis=0)
    face_labels = np.concatenate(labels, axis=0).reshape((-1, 1))
    trainset = np.concatenate((face_dataset, face_labels), axis=1)
    return trainset, names

@app.post("/register-face")
async def register_face(name: str = Form(...), file: UploadFile = File(...)):
    """
    Register a new face image under a user's name.
    """
    try:
        image_bytes = await file.read()
        img_array = np.frombuffer(image_bytes, np.uint8)
        frame = cv2.imdecode(img_array, cv2.IMREAD_COLOR)

        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        faces = face_cascade.detectMultiScale(gray, 1.3, 5)

        if len(faces) == 0:
            return {"success": False, "message": "No face detected"}

        # Take the largest face
        faces = sorted(faces, key=lambda x: x[2] * x[3], reverse=True)
        x, y, w, h = faces[0]

        offset = 5
        face_section = frame[y-offset:y+h+offset, x-offset:x+w+offset]
        face_section = cv2.resize(face_section, (100, 100))

        save_path = os.path.join(DATASET_PATH, f"{name}.npy")
        if os.path.exists(save_path):
            existing_data = np.load(save_path)
            new_data = np.append(existing_data, [face_section.flatten()], axis=0)
        else:
            new_data = np.array([face_section.flatten()])

        np.save(save_path, new_data)
        return {"success": True, "message": f"Face registered for {name}"}

    except Exception as e:
        return {"success": False, "error": str(e)}

@app.post("/verify-face")
async def verify_face(file: UploadFile = File(...)):
    """
    Verify uploaded face image against the dataset.
    """
    try:
        image_bytes = await file.read()
        img_array = np.frombuffer(image_bytes, np.uint8)
        frame = cv2.imdecode(img_array, cv2.IMREAD_COLOR)

        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        faces = face_cascade.detectMultiScale(gray, 1.3, 5)

        if len(faces) == 0:
            return {"success": False, "message": "No face detected"}

        trainset, names = load_dataset()

        # Take largest face
        faces = sorted(faces, key=lambda x: x[2] * x[3], reverse=True)
        x, y, w, h = faces[0]
        offset = 5
        face_section = frame[y-offset:y+h+offset, x-offset:x+w+offset]
        face_section = cv2.resize(face_section, (100, 100))

        out = knn(trainset, face_section.flatten())
        name = names[int(out)]

        return {"success": True, "name": name}

    except Exception as e:
        return {"success": False, "error": str(e)}

import uvicorn

if __name__ == "__main__":
    uvicorn.run("backend:app", host="127.0.0.1", port=8000, reload=True)
