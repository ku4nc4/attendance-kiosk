import uuid
import datetime

from fastapi import APIRouter, HTTPException
from models import RegistrationInput, RecognizeInput, FixNameInput, GraduateInput, KidResponse, AttendanceRecord
from database import get_db
from face_engine import base64_to_image, get_embedding, validate_quality, IS_AVAILABLE
from matcher import FaceMatcher

router = APIRouter(prefix="/api")
matcher = FaceMatcher()


@router.post("/recognize")
def recognize(data: RecognizeInput):
    try:
        img = base64_to_image(data.image)
    except Exception as e:
        raise HTTPException(400, f"Invalid image: {e}")

    embedding = get_embedding(img)
    if embedding is None:
        raise HTTPException(400, "No face detected in image")

    kid_id, similarity = matcher.find_match(embedding)
    if kid_id is None:
        return {"recognized": False, "kid": None, "similarity": similarity, "message": "No match found"}

    conn = get_db()
    try:
        today = datetime.date.today().isoformat()
        conn.execute(
            "INSERT INTO attendance (id, kid_id, attendance_date) VALUES (?, ?, ?)",
            (str(uuid.uuid4()), kid_id, today),
        )
        conn.commit()
    except Exception:
        conn.rollback()
    finally:
        conn.close()

    matcher.add_embedding(kid_id, embedding)

    conn = get_db()
    row = conn.execute("SELECT * FROM kids WHERE id = ?", (kid_id,)).fetchone()
    conn.close()
    if row is None:
        raise HTTPException(500, "Matched kid not found in database")

    kid = KidResponse(id=row["id"], name=row["name"], birth_year=row["birth_year"], class_=row["class"], graduated=bool(row["graduated"]))
    return {"recognized": True, "kid": kid, "similarity": similarity, "message": "Attendance recorded"}


@router.post("/register")
def register(data: RegistrationInput):
    if not IS_AVAILABLE:
        raise HTTPException(500, "Face engine not available")

    kid_id = str(uuid.uuid4())
    conn = get_db()
    try:
        conn.execute(
            "INSERT INTO kids (id, name, birth_year, class) VALUES (?, ?, ?, ?)",
            (kid_id, data.name, data.birth_year, data.class_),
        )
        conn.commit()
    except Exception as e:
        conn.close()
        raise HTTPException(400, f"Failed to create kid: {e}")
    conn.close()

    for img_data in data.images:
        try:
            img = base64_to_image(img_data)
        except Exception as e:
            raise HTTPException(400, f"Invalid image: {e}")

        valid, msg = validate_quality(img)
        if not valid:
            raise HTTPException(400, f"Image quality check failed: {msg}")

        embedding = get_embedding(img)
        if embedding is None:
            raise HTTPException(400, "No face detected in image")

        matcher.add_embedding(kid_id, embedding)

    kid = KidResponse(id=kid_id, name=data.name, birth_year=data.birth_year, class_=data.class_, graduated=False)
    return {"success": True, "kid": kid}


@router.post("/fix-name")
def fix_name(data: FixNameInput):
    conn = get_db()
    conn.execute("UPDATE kids SET name = ? WHERE id = ?", (data.corrected_name, data.kid_id))
    conn.commit()
    conn.close()
    return {"success": True}


@router.post("/graduate")
def graduate(data: GraduateInput):
    conn = get_db()
    conn.execute("UPDATE kids SET graduated = 1 WHERE id = ?", (data.kid_id,))
    conn.commit()
    conn.close()
    return {"success": True}


@router.get("/attendance/today")
def attendance_today():
    today = datetime.date.today().isoformat()
    conn = get_db()
    rows = conn.execute(
        """SELECT a.id, a.kid_id, a.attendance_date, a.created_at, k.name, k.class
           FROM attendance a
           JOIN kids k ON k.id = a.kid_id
           WHERE a.attendance_date = ?
           ORDER BY a.created_at""",
        (today,),
    ).fetchall()
    conn.close()

    records = []
    by_class = {}
    for row in rows:
        rec = AttendanceRecord(
            id=row["id"],
            kid_id=row["kid_id"],
            attendance_date=row["attendance_date"],
            name=row["name"],
            class_=row["class"],
            created_at=row["created_at"],
        )
        records.append(rec)
        cls = row["class"]
        by_class[cls] = by_class.get(cls, 0) + 1

    return {"total": len(records), "by_class": by_class, "records": records}


@router.get("/kids/search")
def search_kids(q: str = ""):
    conn = get_db()
    rows = conn.execute(
        "SELECT * FROM kids WHERE name LIKE ? ORDER BY name LIMIT 20",
        (f"%{q}%",),
    ).fetchall()
    conn.close()

    return [
        KidResponse(id=row["id"], name=row["name"], birth_year=row["birth_year"], class_=row["class"], graduated=bool(row["graduated"]))
        for row in rows
    ]
