from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Matkul

app = FastAPI(title="API KRS")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DB = Annotated[Session, Depends(get_db)]


class MatkulIn(BaseModel):
    kode: str = Field(pattern=r"^IF\d{2}-\d{5}$")
    nama: str = Field(min_length=3)
    sks: int = Field(ge=1, le=6)


class MatkulOut(MatkulIn):
    model_config = ConfigDict(from_attributes=True)
    id: int


@app.get("/")
def beranda():
    return {"pesan": "API KRS berjalan"}


@app.get("/matkul", response_model=list[MatkulOut])
def daftar(db: DB, sks: int | None = None, batas: int = 10):
    stmt = select(Matkul).order_by(Matkul.id)
    if sks is not None:
        stmt = stmt.where(Matkul.sks == sks)
    return db.scalars(stmt.limit(batas)).all()


@app.get("/matkul/{kode}", response_model=MatkulOut)
def detail(kode: str, db: DB):
    m = db.scalar(select(Matkul).where(Matkul.kode == kode))
    if m is None:
        raise HTTPException(404, "Mata kuliah tidak ditemukan")
    return m


@app.post("/matkul", response_model=MatkulOut, status_code=201)
def tambah(m: MatkulIn, db: DB):
    if db.scalar(select(Matkul).where(Matkul.kode == m.kode)) is not None:
        raise HTTPException(409, "Kode sudah ada")
    baru = Matkul(**m.model_dump())
    db.add(baru)
    db.commit()
    db.refresh(baru)
    return baru


@app.put("/matkul/{kode}", response_model=MatkulOut)
def ubah(kode: str, m: MatkulIn, db: DB):
    item = db.scalar(select(Matkul).where(Matkul.kode == kode))
    if item is None:
        raise HTTPException(404, "Mata kuliah tidak ditemukan")
    if m.kode != kode and db.scalar(select(Matkul).where(Matkul.kode == m.kode)) is not None:
        raise HTTPException(409, "Kode sudah ada")
    item.kode, item.nama, item.sks = m.kode, m.nama, m.sks
    db.commit()
    db.refresh(item)
    return item


@app.delete("/matkul/{kode}", status_code=204)
def hapus(kode: str, db: DB):
    item = db.scalar(select(Matkul).where(Matkul.kode == kode))
    if item is None:
        raise HTTPException(404, "Mata kuliah tidak ditemukan")
    db.delete(item)
    db.commit()