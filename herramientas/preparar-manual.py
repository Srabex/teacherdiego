#!/usr/bin/env python3
"""Prepara el manual PDF de Diego para descargarlo con el nombre del alumno estampado.

Uso: python3 herramientas/preparar-manual.py <manual.pdf> <nivel>
Escribe worker/manuales/<nivel>.js (el PDF en base64 + dónde va el nombre).

Cómo funciona: a cada hoja le agrega al pie una línea de texto (Helvetica) que al principio es un
"hueco" de espacios de largo fijo. El Worker solo cambia esos bytes por "Uso personal de <nombre>…"
rellenando con espacios hasta el mismo largo, así el PDF no se rompe (no cambia ningún tamaño).
"""
import base64, sys, pathlib
from pypdf import PdfReader, PdfWriter
from pypdf.generic import (ArrayObject, DecodedStreamObject, DictionaryObject, NameObject)

LARGO = 220            # bytes reservados para el texto del pie
MARCA = b"@@TDNOMBRE@@"  # se busca para saber dónde empieza el hueco

def main(entrada, nivel):
    r = PdfReader(entrada)
    w = PdfWriter(clone_from=r)
    fuente = w._add_object(DictionaryObject({
        NameObject("/Type"): NameObject("/Font"), NameObject("/Subtype"): NameObject("/Type1"),
        NameObject("/BaseFont"): NameObject("/Helvetica"), NameObject("/Encoding"): NameObject("/WinAnsiEncoding"),
    }))
    def stream(data):
        s = DecodedStreamObject(); s.set_data(data); return w._add_object(s)
    abrir = stream(b"q\n")
    hueco = MARCA + b" " * (LARGO - len(MARCA))
    pie = stream(b"Q\nq 0.37 0.40 0.47 rg BT /TDF 7 Tf 1 0 0 1 42 16 Tm (" + hueco + b") Tj ET Q\n")
    for p in w.pages:
        c = p.get("/Contents")
        orig = list(c.get_object()) if isinstance(c.get_object(), ArrayObject) else ([c] if c is not None else [])
        p[NameObject("/Contents")] = ArrayObject([abrir, *orig, pie])
        res = p.get("/Resources")
        res = res.get_object() if res is not None else DictionaryObject()
        fonts = res.get("/Font")
        fonts = fonts.get_object() if fonts is not None else DictionaryObject()
        fonts[NameObject("/TDF")] = fuente
        res[NameObject("/Font")] = fonts
        p[NameObject("/Resources")] = res
    destino = pathlib.Path(__file__).resolve().parent.parent / "worker" / "manuales" / f"{nivel}.js"
    tmp = destino.with_suffix(".pdf.tmp")
    with open(tmp, "wb") as f: w.write(f)
    data = tmp.read_bytes(); tmp.unlink()
    i = data.find(MARCA)
    assert i > 0 and data.count(MARCA) == 1, "no se encontró el hueco"
    destino.write_text(
        f"// Manual {nivel} de Diego ({pathlib.Path(entrada).name}), preparado con herramientas/preparar-manual.py.\n"
        f"// No editar a mano: volver a correr el script con el PDF nuevo.\n"
        f"export const PAGINAS = {len(w.pages)};\nexport const HUECO = {i};\nexport const LARGO = {LARGO};\n"
        f"export const PDF = \"{base64.b64encode(data).decode()}\";\n")
    print(f"{destino}: {len(data)//1024} KB, {len(w.pages)} hojas, hueco en {i}")

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
