"""Genera un borrador editable (.docx) de informe mensual de actividades (referencia GTH-F-074)."""

from datetime import datetime, timezone
from io import BytesIO
import re

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor


SENA_GREEN = "1E6800"
LIGHT_GREEN_BG = "EEF6EB"
LIGHT_SLATE_BG = "F1F5F9"
AMBER_BG = "FFF8EB"
BORDER_COLOR = "CBD5E1"
TEXT_DARK = RGBColor(0x0F, 0x17, 0x2A)
TEXT_MUTED = RGBColor(0x47, 0x55, 0x69)
GREEN_RGB = RGBColor(0x1E, 0x68, 0x00)
WHITE_RGB = RGBColor(0xFF, 0xFF, 0xFF)

MONTH_NAMES_ES = {
    1: "Enero",
    2: "Febrero",
    3: "Marzo",
    4: "Abril",
    5: "Mayo",
    6: "Junio",
    7: "Julio",
    8: "Agosto",
    9: "Septiembre",
    10: "Octubre",
    11: "Noviembre",
    12: "Diciembre",
}


def safe_filename_slug(text: str) -> str:
    """Normaliza un texto para usarlo como nombre de archivo seguro."""
    cleaned = re.sub(r"[^a-zA-Z0-9_-]+", "_", str(text or "usuario").strip())
    return cleaned.strip("_").lower()[:40] or "usuario"


def _set_cell_shading(cell, fill_hex: str) -> None:
    shading = OxmlElement("w:shd")
    shading.set(qn("w:fill"), fill_hex)
    cell._tc.get_or_add_tcPr().append(shading)


def _set_table_borders(table, color: str = BORDER_COLOR) -> None:
    tbl_pr = table._tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for side in ("top", "left", "bottom", "right", "insideH", "insideV"):
        element = OxmlElement(f"w:{side}")
        element.set(qn("w:val"), "single")
        element.set(qn("w:sz"), "4")
        element.set(qn("w:space"), "0")
        element.set(qn("w:color"), color)
        borders.append(element)
    tbl_pr.append(borders)


def _add_section_heading(doc: Document, title: str) -> None:
    paragraph = doc.add_paragraph()
    paragraph.paragraph_format.space_before = Pt(14)
    paragraph.paragraph_format.space_after = Pt(6)
    run = paragraph.add_run(title)
    run.bold = True
    run.font.size = Pt(11.5)
    run.font.color.rgb = GREEN_RGB


def _add_styled_table(doc: Document, headers: list[str], rows: list[list[str]]) -> None:
    table = doc.add_table(rows=1, cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    _set_table_borders(table)

    header_cells = table.rows[0].cells
    for index, label in enumerate(headers):
        cell = header_cells[index]
        _set_cell_shading(cell, SENA_GREEN)
        paragraph = cell.paragraphs[0]
        paragraph.paragraph_format.space_before = Pt(3)
        paragraph.paragraph_format.space_after = Pt(3)
        run = paragraph.add_run(label)
        run.bold = True
        run.font.size = Pt(8.5)
        run.font.color.rgb = WHITE_RGB

    for row_index, values in enumerate(rows):
        cells = table.add_row().cells
        fill = LIGHT_SLATE_BG if row_index % 2 == 1 else "FFFFFF"
        for col_index, value in enumerate(values):
            cell = cells[col_index]
            _set_cell_shading(cell, fill)
            paragraph = cell.paragraphs[0]
            paragraph.paragraph_format.space_before = Pt(2)
            paragraph.paragraph_format.space_after = Pt(2)
            run = paragraph.add_run(str(value or "—"))
            run.font.size = Pt(8.5)
            run.font.color.rgb = TEXT_DARK


def _format_date(value) -> str:
    if not value:
        return "—"
    if hasattr(value, "strftime"):
        return value.strftime("%Y-%m-%d")
    return str(value)


def _add_notice_box(doc: Document, text: str) -> None:
    table = doc.add_table(rows=1, cols=1)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    _set_table_borders(table, "F59E0B")
    cell = table.rows[0].cells[0]
    _set_cell_shading(cell, AMBER_BG)
    paragraph = cell.paragraphs[0]
    paragraph.paragraph_format.space_before = Pt(4)
    paragraph.paragraph_format.space_after = Pt(4)
    run = paragraph.add_run(text)
    run.font.size = Pt(8.5)
    run.font.color.rgb = RGBColor(0x78, 0x35, 0x0F)


def build_gth_f_074_document(
    user,
    proyectos: list,
    entregables: list,
    productos: list,
    year: int,
    month: int,
) -> BytesIO:
    """Construye un documento .docx editable con el informe mensual de actividades."""
    doc = Document()

    for section in doc.sections:
        section.top_margin = Inches(0.65)
        section.bottom_margin = Inches(0.65)
        section.left_margin = Inches(0.7)
        section.right_margin = Inches(0.7)

    normal_style = doc.styles["Normal"]
    normal_style.font.name = "Calibri"
    normal_style.font.size = Pt(9.5)
    normal_style.font.color.rgb = TEXT_DARK

    month_label = MONTH_NAMES_ES.get(month, str(month))

    # Encabezado institucional
    header_table = doc.add_table(rows=1, cols=1)
    header_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    _set_table_borders(header_table, SENA_GREEN)
    banner_cell = header_table.rows[0].cells[0]
    _set_cell_shading(banner_cell, LIGHT_GREEN_BG)

    title_p = banner_cell.paragraphs[0]
    title_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    title_p.paragraph_format.space_before = Pt(4)
    title_p.paragraph_format.space_after = Pt(2)
    t_run = title_p.add_run("SERVICIO NACIONAL DE APRENDIZAJE — SENA")
    t_run.bold = True
    t_run.font.size = Pt(12)
    t_run.font.color.rgb = GREEN_RGB

    sub_p = banner_cell.add_paragraph()
    sub_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    sub_p.paragraph_format.space_after = Pt(2)
    s_run = sub_p.add_run("Centro de Gestión Agroempresarial del Oriente (CGAO) · Sistema SENNOVA")
    s_run.font.size = Pt(9.5)
    s_run.font.color.rgb = TEXT_DARK

    doc_p = banner_cell.add_paragraph()
    doc_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    doc_p.paragraph_format.space_after = Pt(4)
    d_run = doc_p.add_run(
        f"Borrador de Informe Mensual de Actividades (Referencia GTH-F-074) — {month_label} {year}"
    )
    d_run.bold = True
    d_run.font.size = Pt(10)
    d_run.font.color.rgb = TEXT_DARK

    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_after = Pt(4)

    _add_notice_box(
        doc,
        "Aviso: Este archivo es un borrador generado con los datos registrados en SENNOVA CGAO. "
        "Verifique la versión oficial vigente del formato GTH-F-074 con Gestión del Talento Humano "
        "antes de completar soportes, firmar y radicar.",
    )

    # 1. Datos de identificación
    _add_section_heading(doc, "1. Datos de identificación")
    id_rows = [
        ["Nombre completo", getattr(user, "nombre", None) or "—", "Periodo reportado", f"{month_label} {year}"],
        ["Correo institucional", getattr(user, "email", None) or "—", "Documento", getattr(user, "documento", None) or "—"],
        ["Rol SENNOVA", getattr(user, "rol_sennova", None) or getattr(user, "rol", None) or "—", "Nivel académico", getattr(user, "nivel_academico", None) or "—"],
        ["Sede / Regional", f"{getattr(user, 'sede', None) or 'CGAO'} / {getattr(user, 'regional', None) or 'Santander'}", "Estado CvLAC", getattr(user, "estado_cv_lac", None) or "Sin CvLAC"],
        ["Horas mensuales", str(getattr(user, "horas_mensuales", None) or "—"), "Meses de vinculación", str(getattr(user, "meses_vinculacion", None) or "—")],
    ]
    _add_styled_table(doc, ["Campo", "Valor", "Campo", "Valor"], id_rows)

    # 2. Proyectos vinculados
    _add_section_heading(doc, "2. Proyectos vinculados")
    if proyectos:
        project_rows = [
            [
                getattr(p, "codigo_sgps", None) or "Sin SGPS",
                getattr(p, "nombre", None) or "—",
                getattr(p, "estado", None) or "—",
                f"{getattr(p, 'vigencia', None)} meses" if getattr(p, "vigencia", None) else "—",
                "Líder / Responsable" if str(getattr(p, "owner_id", "")) == str(getattr(user, "id", "")) else "Equipo",
            ]
            for p in proyectos
        ]
        _add_styled_table(doc, ["Código SGPS", "Proyecto", "Estado", "Vigencia", "Participación"], project_rows)
    else:
        empty_p = doc.add_paragraph("No se registran proyectos vinculados para este usuario.")
        empty_p.runs[0].font.color.rgb = TEXT_MUTED

    # 3. Entregables y actividades del periodo
    _add_section_heading(doc, f"3. Actividades y entregables ({month_label} {year})")
    if entregables:
        project_names = {str(getattr(p, "id", "")): (getattr(p, "nombre_corto", None) or getattr(p, "nombre", None) or "—") for p in proyectos}
        entregable_rows = [
            [
                _format_date(getattr(e, "fecha_entrega", None)),
                getattr(e, "titulo", None) or "—",
                project_names.get(str(getattr(e, "proyecto_id", "")), "—"),
                getattr(e, "estado", None) or "pendiente",
                getattr(e, "observaciones", None) or "—",
            ]
            for e in entregables
        ]
        _add_styled_table(doc, ["Fecha", "Actividad / Entregable", "Proyecto", "Estado", "Observaciones"], entregable_rows)
    else:
        empty_e = doc.add_paragraph("No se registran entregables programados en este periodo.")
        empty_e.runs[0].font.color.rgb = TEXT_MUTED

    # 4. Resultados y productos registrados
    _add_section_heading(doc, f"4. Resultados y productos asociados ({year})")
    note_p = doc.add_paragraph("Incluye los productos con año de reporte o fecha de publicación correspondiente a la vigencia seleccionada.")
    note_p.runs[0].font.size = Pt(8)
    note_p.runs[0].font.color.rgb = TEXT_MUTED
    if productos:
        product_rows = [
            [
                getattr(prod, "tipo", None) or "—",
                getattr(prod, "nombre", None) or "—",
                str(getattr(prod, "año_reporte", None) or _format_date(getattr(prod, "fecha_publicacion", None))),
                "Verificado" if getattr(prod, "is_verificado", False) else "Pendiente",
                getattr(prod, "doi", None) or getattr(prod, "url", None) or "—",
            ]
            for prod in productos
        ]
        _add_styled_table(doc, ["Tipo", "Producto / Resultado", "Año / Fecha", "Verificación", "Soporte"], product_rows)
    else:
        empty_prod = doc.add_paragraph("No se registran productos o resultados asociados a esta vigencia.")
        empty_prod.runs[0].font.color.rgb = TEXT_MUTED

    # 5. Resumen y firmas
    _add_section_heading(doc, "5. Resumen y firmas de revisión")
    summary_rows = [[str(len(proyectos)), str(len(entregables)), str(len(productos))]]
    _add_styled_table(doc, ["Proyectos vinculados", "Entregables del periodo", "Productos vigencia"], summary_rows)

    sign_spacer = doc.add_paragraph()
    sign_spacer.paragraph_format.space_before = Pt(24)

    sig_table = doc.add_table(rows=1, cols=2)
    sig_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    left_cell, right_cell = sig_table.rows[0].cells
    for cell, role_label, name_label in (
        (left_cell, "Firma del investigador / contratista", getattr(user, "nombre", None) or "—"),
        (right_cell, "Visto bueno supervisor / líder SENNOVA", "Nombre y cargo"),
    ):
        p_line = cell.paragraphs[0]
        p_line.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_line.add_run("____________________________________").font.color.rgb = TEXT_MUTED
        p_role = cell.add_paragraph()
        p_role.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r_role = p_role.add_run(role_label)
        r_role.bold = True
        r_role.font.size = Pt(8.5)
        p_name = cell.add_paragraph()
        p_name.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r_name = p_name.add_run(name_label)
        r_name.font.size = Pt(8.5)
        r_name.font.color.rgb = TEXT_MUTED

    footer_p = doc.add_paragraph()
    footer_p.paragraph_format.space_before = Pt(14)
    footer_p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    gen_run = footer_p.add_run(
        f"Generado desde SENNOVA CGAO el {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}"
    )
    gen_run.font.size = Pt(7.5)
    gen_run.font.color.rgb = TEXT_MUTED

    output = BytesIO()
    doc.save(output)
    output.seek(0)
    return output
