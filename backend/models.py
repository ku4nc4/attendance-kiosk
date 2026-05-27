from pydantic import BaseModel, Field
from typing import Optional


class RegistrationInput(BaseModel):
    name: str
    birth_year: Optional[int] = None
    class_: str = Field(alias="class")
    images: list[str]

    model_config = {"populate_by_name": True}


class RecognizeInput(BaseModel):
    image: str


class FixNameInput(BaseModel):
    kid_id: str
    corrected_name: str


class GraduateInput(BaseModel):
    kid_id: str


class KidResponse(BaseModel):
    id: str
    name: str
    birth_year: Optional[int] = None
    class_: str = Field(alias="class")
    graduated: bool

    model_config = {"populate_by_name": True}


class AttendanceRecord(BaseModel):
    id: str
    kid_id: str
    attendance_date: str
    name: str
    class_: str = Field(alias="class")
    created_at: str

    model_config = {"populate_by_name": True}


class HealthResponse(BaseModel):
    status: str = "ok"
