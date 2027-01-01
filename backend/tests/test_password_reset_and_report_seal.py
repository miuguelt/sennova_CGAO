"""Pruebas de recuperación de contraseña y sellos persistentes de reportes."""

import os
import re
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from db_support import db_path_for, sqlite_url_for

TEST_DB_FILE = db_path_for("test_sennova_reset_and_seals.db")
TEST_DB_URL = sqlite_url_for(TEST_DB_FILE)

os.environ["DATABASE_URL"] = TEST_DB_URL
os.environ["DEBUG"] = "true"

from app.auth import create_access_token, create_password_reset_token, get_password_hash
from app.database import Base, get_db
from app.main import app
from app.models import Actividad, User

test_engine = create_engine(TEST_DB_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture()
def env():
    previous = app.dependency_overrides.get(get_db)
    app.dependency_overrides[get_db] = override_get_db
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)
    db = TestingSessionLocal()
    client = TestClient(app)
    try:
        yield client, db
    finally:
        db.close()
        if previous is None:
            app.dependency_overrides.pop(get_db, None)
        else:
            app.dependency_overrides[get_db] = previous


def _seed_user(db, email, rol="investigador", password="oldpassword1"):
    user = User(
        email=email,
        password_hash=get_password_hash(password),
        nombre="Usuario Prueba",
        rol=rol,
        sede="CGAO",
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def test_password_reset_end_to_end_and_single_use(env):
    client, db = env
    user = _seed_user(db, "investigadora@sena.edu.co", rol="investigador")

    captured = {}

    def fake_send_email_async(to_email, subject, body_html, background_tasks):
        captured["to_email"] = to_email
        captured["subject"] = subject
        captured["body_html"] = body_html

    # Correo inexistente devuelve exactamente la misma respuesta genérica
    res_unknown = client.post("/auth/forgot-password", json={"email": "nadie@sena.edu.co"})
    assert res_unknown.status_code == 200
    assert "token" not in res_unknown.json()

    with patch("app.routers.auth.EmailService.send_email_async", side_effect=fake_send_email_async):
        res_known = client.post("/auth/forgot-password", json={"email": user.email})
    assert res_known.status_code == 200
    assert res_known.json()["message"] == res_unknown.json()["message"]
    assert captured["to_email"] == user.email
    assert "#/restablecer?token=" in captured["body_html"]

    match = re.search(r"<pre>([^<]+)</pre>", captured["body_html"])
    assert match is not None
    reset_token = match.group(1)

    # El token de recuperación no sirve como sesión normal
    me_res = client.get("/auth/me", headers={"Authorization": f"Bearer {reset_token}"})
    assert me_res.status_code == 401

    # Un token normal tampoco sirve para restablecer la contraseña
    session_token = create_access_token(user.id, user.email, user.rol)
    bad_purpose = client.post(
        "/auth/reset-password",
        json={"token": session_token, "new_password": "newpassword1"},
    )
    assert bad_purpose.status_code == 400

    # Restablecimiento válido
    reset_res = client.post(
        "/auth/reset-password",
        json={"token": reset_token, "new_password": "newpassword1"},
    )
    assert reset_res.status_code == 200

    # El mismo token no puede reutilizarse tras el cambio de contraseña
    reuse_res = client.post(
        "/auth/reset-password",
        json={"token": reset_token, "new_password": "otherpassword2"},
    )
    assert reuse_res.status_code == 400

    # El login con la nueva clave funciona y la anterior falla
    assert client.post("/auth/login", json={"email": user.email, "password": "oldpassword1"}).status_code == 401
    assert client.post("/auth/login", json={"email": user.email, "password": "newpassword1"}).status_code == 200

    # Token inválido
    assert client.post(
        "/auth/reset-password",
        json={"token": "token.invalido.1234", "new_password": "newpassword1"},
    ).status_code == 400


def test_report_seal_persists_and_requires_staff(env):
    client, db = env
    staff = _seed_user(db, "staff@sena.edu.co", rol="investigador")
    learner = _seed_user(db, "aprendiz@sena.edu.co", rol="aprendiz")

    learner_headers = {"Authorization": f"Bearer {create_access_token(learner.id, learner.email, learner.rol)}"}
    staff_headers = {"Authorization": f"Bearer {create_access_token(staff.id, staff.email, staff.rol)}"}

    assert client.post("/reportes/sello-revision", json={}, headers=learner_headers).status_code == 403
    assert client.get("/reportes/sellos-recientes", headers=learner_headers).status_code == 403

    create_res = client.post(
        "/reportes/sello-revision",
        json={"tipo_reporte": "Consolidados institucionales", "detalle": "Vigencia 2027"},
        headers=staff_headers,
    )
    assert create_res.status_code == 200
    body = create_res.json()
    assert body["code"].startswith("SENN-")
    assert body["firmado_por"] == staff.nombre
    assert body["tipo_reporte"] == "Consolidados institucionales"

    # Persistido en Actividad
    row = db.query(Actividad).filter(Actividad.tipo_accion == "sello_reporte").first()
    assert row is not None
    assert body["code"] in row.descripcion

    list_res = client.get("/reportes/sellos-recientes?limit=5", headers=staff_headers)
    assert list_res.status_code == 200
    items = list_res.json()
    assert len(items) == 1
    assert items[0]["code"] == body["code"]
    assert items[0]["firmado_por"] == staff.nombre
