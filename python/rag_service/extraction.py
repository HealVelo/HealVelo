import csv
import io
from pathlib import Path

import openpyxl
import pymupdf
import pytesseract
import xlrd
from PIL import Image, ImageOps

from .chunking import TextSegment
from .config import get_settings


def _extract_pdf(path: Path) -> list[TextSegment]:
    settings = get_settings()
    segments: list[TextSegment] = []

    with pymupdf.open(path) as document:
        if document.page_count > settings.max_pdf_pages:
            raise ValueError(f"PDF melebihi batas {settings.max_pdf_pages} halaman.")

        for page_number, page in enumerate(document, start=1):
            text = page.get_text("text").strip()
            if len(text) < 40:
                pixmap = page.get_pixmap(matrix=pymupdf.Matrix(1.6, 1.6), alpha=False)
                image = Image.open(io.BytesIO(pixmap.tobytes("png")))
                text = pytesseract.image_to_string(image, lang=settings.ocr_languages).strip()
            if text:
                segments.append(TextSegment(text=text, locator={"page": page_number}))

    return segments


def _extract_image(path: Path, filename: str) -> list[TextSegment]:
    with Image.open(path) as source:
        image = ImageOps.exif_transpose(source)
        if image.width * image.height > 35_000_000:
            raise ValueError("Resolusi gambar melebihi batas pemrosesan 35 megapiksel.")
        text = pytesseract.image_to_string(image, lang=get_settings().ocr_languages).strip()
    return [TextSegment(text=text, locator={"image": filename})] if text else []


def _row_text(values: tuple | list) -> str:
    return " | ".join(
        f"Kolom {index + 1}: {str(value).strip()}"
        for index, value in enumerate(values)
        if value is not None and str(value).strip()
    )


def _extract_xlsx(path: Path) -> list[TextSegment]:
    limit = get_settings().max_excel_cells
    workbook = openpyxl.load_workbook(path, read_only=True, data_only=True, keep_links=False)
    segments: list[TextSegment] = []
    cell_count = 0

    try:
        for sheet in workbook.worksheets:
            rows = [f"Lembar kerja: {sheet.title}"]
            for row in sheet.iter_rows(values_only=True):
                cell_count += len(row)
                if cell_count > limit:
                    raise ValueError(f"Excel melebihi batas {limit} sel.")
                line = _row_text(row)
                if line:
                    rows.append(line)
            if len(rows) > 1:
                segments.append(TextSegment(text="\n".join(rows), locator={"sheet": sheet.title}))
    finally:
        workbook.close()

    return segments


def _extract_xls(path: Path) -> list[TextSegment]:
    limit = get_settings().max_excel_cells
    workbook = xlrd.open_workbook(path.as_posix(), on_demand=True)
    segments: list[TextSegment] = []
    cell_count = 0

    try:
        for sheet in workbook.sheets():
            rows = [f"Lembar kerja: {sheet.name}"]
            for row_index in range(sheet.nrows):
                values = sheet.row_values(row_index)
                cell_count += len(values)
                if cell_count > limit:
                    raise ValueError(f"Excel melebihi batas {limit} sel.")
                line = _row_text(values)
                if line:
                    rows.append(line)
            if len(rows) > 1:
                segments.append(TextSegment(text="\n".join(rows), locator={"sheet": sheet.name}))
    finally:
        workbook.release_resources()

    return segments


def _extract_csv(path: Path) -> list[TextSegment]:
    limit = get_settings().max_excel_cells
    content = path.read_text(encoding="utf-8-sig", errors="replace")
    sample = content[:4096]
    try:
        dialect = csv.Sniffer().sniff(sample, delimiters=",;\t|")
    except csv.Error:
        dialect = csv.excel

    rows: list[str] = []
    cell_count = 0
    for row in csv.reader(io.StringIO(content), dialect):
        cell_count += len(row)
        if cell_count > limit:
            raise ValueError(f"CSV melebihi batas {limit} sel.")
        line = _row_text(row)
        if line:
            rows.append(line)
    return [TextSegment(text="\n".join(rows), locator={"sheet": "CSV"})] if rows else []


def extract_file(path: Path, filename: str) -> list[TextSegment]:
    extension = Path(filename).suffix.lower()
    if extension == ".pdf":
        return _extract_pdf(path)
    if extension in {".png", ".jpg", ".jpeg", ".webp", ".tif", ".tiff", ".bmp"}:
        return _extract_image(path, filename)
    if extension in {".xlsx", ".xlsm"}:
        return _extract_xlsx(path)
    if extension == ".xls":
        return _extract_xls(path)
    if extension == ".csv":
        return _extract_csv(path)
    raise ValueError("Format berkas tidak didukung.")
