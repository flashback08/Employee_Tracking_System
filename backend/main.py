import os
import sys

# Patch for Python 3.12+ pkg_resources model path detection
import face_recognition_models
os.environ['FACE_RECOGNITION_MODELS'] = face_recognition_models.__path__[0]

# Now import the rest of your modules
import io
import base64
import numpy as np
import cv2
import face_recognition
import psycopg2
from psycopg2.extras import RealDictCursor
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="Biometric Face Recognition Service")

# Allow CORS requests from Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATABASE_URL = os.getenv("DATABASE_URL")


def get_db_connection():
    try:
        conn = psycopg2.connect(DATABASE_URL)
        return conn
    except Exception as e:
        print(f"Database Connection Error: {e}")
        raise HTTPException(status_code=500, detail="Database connection failed")


def decode_base64_image(base64_str: str) -> np.ndarray:
    """Decodes a base64 Data URL frame into an RGB OpenCV / face_recognition image."""
    try:
        if "," in base64_str:
            base64_str = base64_str.split(",")[1]

        image_bytes = base64.b64decode(base64_str)
        image = cv2.imdecode(np.frombuffer(image_bytes, np.uint8), cv2.IMREAD_COLOR)

        if image is None:
            raise ValueError("Could not decode image string")

        # Convert BGR (OpenCV) to RGB (face_recognition)
        rgb_image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
        return rgb_image
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid image format: {str(e)}")


class EnrollRequest(BaseModel):
    employee_id: str
    name: str
    email: str | None = None
    department: str = "General"
    image: str  # Base64 string from camera


class ScanRequest(BaseModel):
    image: str  # Base64 string from camera
    location: str = "Front Entrance"


@app.get("/health")
def health_check():
    return {"status": "online", "service": "Face Recognition Python API"}


# -------------------------------------------------------------------
# 1. ENROLLMENT API: Extract face vector & store in Neon DB
# -------------------------------------------------------------------
@app.post("/api/py/enroll")
def enroll_employee(req: EnrollRequest):
    rgb_img = decode_base64_image(req.image)

    # Detect face bounding boxes and calculate 128-d descriptor vector
    face_locations = face_recognition.face_locations(rgb_img)
    if len(face_locations) == 0:
        raise HTTPException(status_code=400, detail="No face detected in the photo. Please align with the camera.")

    if len(face_locations) > 1:
        raise HTTPException(status_code=400, detail="Multiple faces detected. Ensure only one person is in frame.")

    # Generate 128-dimensional embedding array
    encodings = face_recognition.face_encodings(rgb_img, face_locations)
    embedding_vector = encodings[0].tolist()
    vector_str = f"[{','.join(map(str, embedding_vector))}]"

    conn = get_db_connection()
    cursor = conn.cursor(cursor_factory=RealDictCursor)

    try:
        # Check duplicate employee_id
        cursor.execute("SELECT employee_id FROM employees WHERE employee_id = %s", (req.employee_id,))
        if cursor.fetchone():
            raise HTTPException(status_code=400, detail=f"Employee ID '{req.employee_id}' is already registered.")

        user_email = req.email or f"{req.employee_id.lower()}@company.com"

        # Insert employee profile
        cursor.execute(
            """
            INSERT INTO employees (employee_id, name, email, department, is_active)
            VALUES (%s, %s, %s, %s, true)
            """,
            (req.employee_id, req.name, user_email, req.department)
        )

        # Insert 128-d vector into employee_embeddings table
        cursor.execute(
            """
            INSERT INTO employee_embeddings (employee_id, face_embedding, model_version)
            VALUES (%s, %s::vector, 'dlib-resnet-128d')
            """,
            (req.employee_id, vector_str)
        )

        conn.commit()
        return {
            "success": True,
            "message": f"Employee {req.name} registered successfully with face biometrics!",
            "employee": {"employee_id": req.employee_id, "name": req.name},
        }
    except HTTPException as he:
        conn.rollback()
        raise he
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        cursor.close()
        conn.close()


# -------------------------------------------------------------------
# 2. SCAN API: Identify real face dynamically using pgvector
# -------------------------------------------------------------------
@app.post("/api/py/scan")
def scan_and_identify(req: ScanRequest):
    rgb_img = decode_base64_image(req.image)

    # Extract live face descriptor
    face_locations = face_recognition.face_locations(rgb_img)
    if len(face_locations) == 0:
        return {
            "match": False,
            "message": "No face detected in camera frame.",
        }

    encodings = face_recognition.face_encodings(rgb_img, face_locations)
    live_vector = encodings[0].tolist()
    vector_str = f"[{','.join(map(str, live_vector))}]"

    conn = get_db_connection()
    cursor = conn.cursor(cursor_factory=RealDictCursor)

    try:
        # Query nearest vector using pgvector Cosine Distance operator <=>
        # Cosine Similarity = 1 - Cosine Distance
        cursor.execute(
            """
            SELECT
                e.employee_id AS emp_code,
                e.name AS emp_name,
                (1 - (ee.face_embedding <=> %s::vector)) AS similarity
            FROM employees e
            INNER JOIN employee_embeddings ee ON e.employee_id = ee.employee_id
            WHERE e.is_active = true
            ORDER BY ee.face_embedding <=> %s::vector ASC
            LIMIT 1;
            """,
            (vector_str, vector_str),
        )

        match = cursor.fetchone()

        if not match:
            return {
                "match": False,
                "message": "No registered employees found in database.",
            }

        confidence = round(float(match["similarity"]), 2)
        threshold = 0.82  # Required similarity threshold for a true positive match

        if confidence >= threshold:
            emp_code = match["emp_code"]
            emp_name = match["emp_name"]

            # Log/Update attendance record
            cursor.execute(
                """
                INSERT INTO employee_attendance (employee_id, name, date, is_present, entry_time)
                VALUES (%s, %s, CURRENT_DATE, true, CURRENT_TIMESTAMP)
                ON CONFLICT (employee_id, date)
                DO UPDATE SET entry_time = CURRENT_TIMESTAMP, is_present = true;
                """,
                (emp_code, emp_name),
            )

            conn.commit()
            return {
                "match": True,
                "employeeId": emp_code,
                "name": emp_name,
                "confidence": confidence,
                "message": f"Welcome back, {emp_name}!",
            }

        # Log unresolved attempt if threshold is not met
        cursor.execute(
            """
            INSERT INTO unidentified_logs (camera_location, status)
            VALUES (%s, 'UNRESOLVED');
            """,
            (req.location,),
        )
        conn.commit()

        return {
            "match": False,
            "confidence": confidence,
            "message": "Unrecognized face. Access logged to security queue.",
        }

    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Scan processing error: {str(e)}")
    finally:
        cursor.close()
        conn.close()


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
