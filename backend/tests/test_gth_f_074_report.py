"""Pruebas unitarias y de API para el generador de borrador GTH-F-074 (.docx)."""

import os
from datetime import date
from io import BytesIO
from types import SimpleNamespace

import pytest
from docx import Document
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from db_support import db_path_for, sqlite_url_for

TEST_DB_FILE = db_path_for("test_sennova_gth_f_074.db")
TEST_DB_URL = sqlite_url_for(TEST_DB_FILE)

os.environ["DATABASE_URL"] = TEST_DB_URL
os.environ["DEBUG"] = "true"

from app.auth import create_access_token
from app.database import Base, get_db
from app.main import app
from app.models import Entregable, Producto, Proyecto, User, proyecto_equipo
from app.services.gth_f_074_report import (
    _format_date,
    build_gth_f_074_document,
    safe_filename_slug,
)

test_engine = create_engine(TEST_DB_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture()
def gth_env():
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


def _extract_docx_text(raw_bytes: bytes) -> str:
    doc = Document(BytesIO(raw_bytes))
    parts = [p.text for p in doc.paragraphs]
    for table in doc.tables:
        for row in table.rows:
            for cell in row.cells:
                parts.append(cell.text)
    return "\n".join(parts)


def test_build_gth_f_074_document_helpers_and_empty_sections():
    assert safe_filename_slug("Dra. Marta Rodríguez!") == "dra_marta_rodr_guez"
    assert safe_filename_slug("   ") == "usuario"
    assert _format_date(None) == "—"
    assert _format_date("2026-05-01") == "2026-05-01"
    assert _format_date(date(2026, 5, 1)) == "2026-05-01"

    user = SimpleNamespace(
        id="u-1",
        nombre="Investigador Prueba",
        email="inv@sena.edu.co",
        documento="123456",
        rol="investigador",
        rol_sennova=None,
        nivel_academico="Maestría",
        sede="CGAO Vélez",
        regional="Santander",
        estado_cv_lac="Actualizado",
        horas_mensuales=80,
        meses_vinculacion=12,
    )
    buffer = build_gth_f_074_document(user, [], [], [], 2026, 4)
    text = _extract_docx_text(buffer.getvalue())
    assert "Referencia GTH-F-074" in text
    assert "Abril 2026" in text
    assert "Verifique la versión oficial vigente" in text
    assert "No se registran proyectos vinculados" in text
    assert "No se registran entregables programados" in text
    assert "No se registran productos o resultados asociados" in text


def test_gth_f_074_endpoint_rbac_and_content(gth_env):
    client, db_session = gth_env
    admin = User(
        email="admin-gth@sena.edu.co",
        nombre="Admin GTH",
        password_hash="hash",
        rol="admin",
        is_active=True,
    )
    researcher = User(
        email="inv-gth@sena.edu.co",
        nombre="Marta Rodríguez",
        password_hash="hash",
        rol="investigador",
        rol_sennova="Investigador Experto",
        documento="998877",
        is_active=True,
    )
    other = User(
        email="other-gth@sena.edu.co",
        nombre="Otro Investigador",
        password_hash="hash",
        rol="investigador",
        is_active=True,
    )
    apprentice = User(
        email="apr-gth@sena.edu.co",
        nombre="Aprendiz GTH",
        password_hash="hash",
        rol="aprendiz",
        is_active=True,
    )
    db_session.add_all([admin, researcher, other, apprentice])
    db_session.commit()

    proyecto_propio = Proyecto(
        codigo_sgps="SGPS-101",
        nombre="Proyecto Cafetero CGAO",
        nombre_corto="Café CGAO",
        estado="En ejecución",
        vigencia=12,
        owner_id=researcher.id,
    )
    proyecto_equipo_ref = Proyecto(
        codigo_sgps="SGPS-202",
        nombre="Proyecto Panela Sostenible",
        nombre_corto="Panela",
        estado="Aprobado",
        vigencia=8,
        owner_id=other.id,
    )
    db_session.add_all([proyecto_propio, proyecto_equipo_ref])
    db_session.commit()

    db_session.execute(
        proyecto_equipo.insert().values(
            proyecto_id=proyecto_equipo_ref.id,
            user_id=researcher.id,
            rol_en_proyecto="Coinvestigador",
            horas_dedicadas=20,
        )
    )

    entregable_ok = Entregable(
        fase="Fase I",
        titulo="Informe técnico de diagnóstico",
        estado="enviado",
        fecha_entrega=date(2026, 4, 15),
        observaciones="Entregado a revisión",
        proyecto_id=proyecto_propio.id,
        responsable_id=researcher.id,
    )
    entregable_otro_mes = Entregable(
        fase="Fase II",
        titulo="Entrega de otro mes",
        estado="pendiente",
        fecha_entrega=date(2026, 8, 10),
        proyecto_id=proyecto_propio.id,
        responsable_id=researcher.id,
    )
    producto = Producto(
        tipo="A1",
        categoria="A",
        nombre="Artículo de fermentación de café",
        año_reporte=2026,
        is_verificado=True,
        doi="10.1234/cafe.2026",
        proyecto_id=proyecto_propio.id,
        owner_id=researcher.id,
    )
    db_session.add_all([entregable_ok, entregable_otro_mes, producto])
    db_session.commit()

    def auth_headers(user):
        token = create_access_token(str(user.id), user.email, user.rol)
        return {"Authorization": f"Bearer {token}"}

    # Aprendiz no tiene acceso
    r_apr = client.get("/reportes/gth-f-074", headers=auth_headers(apprentice))
    assert r_apr.status_code == 403

    # Investigador no puede descargar el borrador de otro usuario
    r_forbid = client.get(
        f"/reportes/gth-f-074?user_id={other.id}",
        headers=auth_headers(researcher),
    )
    assert r_forbid.status_code == 403

    # Admin solicitando usuario inexistente -> 404
    r_404 = client.get(
        "/reportes/gth-f-074?user_id=00000000-0000-0000-0000-000000000099",
        headers=auth_headers(admin),
    )
    assert r_404.status_code == 404

    # Investigador descarga su propio borrador
    r_own = client.get(
        "/reportes/gth-f-074?año=2026&mes=4",
        headers=auth_headers(researcher),
    )
    assert r_own.status_code == 200
    assert "wordprocessingml.document" in r_own.headers["content-type"]
    assert "borrador_GTH-F-074_" in r_own.headers["content-disposition"]
    assert r_own.headers["content-disposition"].endswith('_2026_04.docx"')

    text = _extract_docx_text(r_own.content)
    assert "Marta Rodríguez" in text
    assert "SGPS-101" in text
    assert "SGPS-202" in text
    assert "Equipo" in text
    assert "Líder / Responsable" in text
    assert "Informe técnico de diagnóstico" in text
    assert "Entrega de otro mes" not in text
    assert "Artículo de fermentación de café" in text
    assert "10.1234/cafe.2026" in text

    # Admin descarga el borrador del investigador explícitamente
    r_admin = client.get(
        f"/reportes/gth-f-074?año=2026&mes=4&user_id={researcher.id}",
        headers=auth_headers(admin),
    )
    assert r_admin.status_code == 200
    assert "Marta Rodríguez" in _extract_docx_text(r_admin.content)
