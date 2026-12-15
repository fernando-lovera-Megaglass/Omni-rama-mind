#!/usr/bin/env python3
"""Escaneo de valores sueltos fuera de tokens (metodología de la corrida 14-dic-23:47).
Cuenta en src/app.css (tema claro): colores literales fuera de :root, font-size
literales, rellenos/márgenes sin var() y alturas deuda (36/44/34)."""
import re, collections, pathlib

ROOT = pathlib.Path("/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app")
CSS = (ROOT / "src/app.css").read_text()

# Dividir en bloques para excluir :root y el tema oscuro (data-theme="dark")
def strip_blocks(css, patterns):
    out, i = [], 0
    for pat in patterns:
        css = re.sub(pat, lambda m: "\n" * m.group(0).count("\n"), css, flags=re.S)
    return css

# Quitar comentarios
no_comments = re.sub(r"/\*.*?\*/", lambda m: "\n" * m.group(0).count("\n"), CSS, flags=re.S)
# Quitar bloque :root { ... } y data-theme="dark" { ... }
light = re.sub(r":root\s*\{[^}]*\}", lambda m: "\n" * m.group(0).count("\n"), no_comments)
light = re.sub(r'\[data-theme="dark"\]\s*\{[^}]*\}', lambda m: "\n" * m.group(0).count("\n"), light)
# Quitar media queries de escala (también tocan :root/tokens)
# (se conservan: solo nos interesa no contar DOS VECES tokens; las media queries usan var())

colors = re.findall(r"#[0-9a-fA-F]{3,8}\b", light)
cnt = collections.Counter(c.lower() for c in colors)
total_colors = sum(1 for _ in colors)

fonts = re.findall(r"font-size:\s*([0-9.]+px)", light)
fcnt = collections.Counter(fonts)

spacings = re.findall(r"(?:padding|margin|gap)\s*:\s*(?!var\()[^;{}]+", light)
heights = re.findall(r"height:\s*(36|44|34)px", light)
hcnt = collections.Counter(heights)

print(f"== app.css (fuera de :root / dark) ==")
print(f"Colores literales: {total_colors}")
for c, n in cnt.most_common(12): print(f"  {c} x{n}")
print(f"\nfont-size literales: {sum(fcnt.values())}")
for s, n in fcnt.most_common(10): print(f"  {s} x{n}")
print(f"\nrellenos/márgenes/gap sin var(): {len(spacings)}")
print(f"Alturas deuda 36px/44px/34px: {sum(hcnt.values())} (36px x{hcnt['36']}, 44px x{hcnt['44']}, 34px x{hcnt['34']})")

# Colores literales también en JS (pintados en canvas/DOM por componentes)
js_colors = 0
js_hits = collections.Counter()
js_files = collections.Counter()
for p in sorted((ROOT / "src").rglob("*.js")):
    txt = p.read_text(errors="ignore")
    hits = re.findall(r"#[0-9a-fA-F]{6}\b", txt)
    if hits:
        js_colors += len(hits)
        for h in hits: js_hits[h.lower()] += 1
        js_files[p.name] += len(hits)
print(f"\n== src/*.js ==")
print(f"Colores literales en JS: {js_colors}")
for c, n in js_hits.most_common(10): print(f"  {c} x{n}")
print("Archivos con más literales:")
for f, n in js_files.most_common(8): print(f"  {f} x{n}")
