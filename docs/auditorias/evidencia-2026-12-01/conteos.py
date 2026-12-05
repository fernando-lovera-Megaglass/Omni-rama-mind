#!/usr/bin/env python3
# Conteos estáticos para la auditoría UI (mismo método que corridas anteriores).
import re, glob, collections

base = "/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app"
css_path = f"{base}/src/app.css"
css = open(css_path).read()
lines = css.split("\n")

# --- 1. Hex fuera de :root y del bloque [data-theme="dark"] ---
# Localizar rangos de :root y del bloque dark por llaves.
def block_ranges(src, selector):
    out = []
    for m in re.finditer(re.escape(selector) + r"\s*\{", src):
        depth = 1
        i = m.end()
        while depth and i < len(src):
            if src[i] == "{": depth += 1
            elif src[i] == "}": depth -= 1
            i += 1
        out.append((m.start(), i))
    return out

ranges = block_ranges(css, ":root") + block_ranges(css, '[data-theme="dark"]')
def in_ranges(pos):
    return any(a <= pos < b for a, b in ranges)

hex_re = re.compile(r"#[0-9a-fA-F]{3,8}\b")
occ = []
for ln, line in enumerate(lines, 1):
    for m in hex_re.finditer(line):
        pos = sum(len(l) + 1 for l in lines[: ln - 1]) + m.start()
        if not in_ranges(pos):
            occ.append((m.group(0).lower(), ln))
cnt = collections.Counter(h for h, _ in occ)
print(f"1. hex fuera de :root/dark: {len(occ)} ocurrencias, {len(cnt)} valores, en {len(set(l for _,l in occ))} líneas")
print("   más repetidos:", ", ".join(f"{h} {c}" for h, c in cnt.most_common(11)))

# --- 2. hex de 6 dígitos en src/*.js ---
j6 = []
for f in glob.glob(f"{base}/src/*.js"):
    for ln, line in enumerate(open(f).read().split("\n"), 1):
        for m in re.finditer(r"#[0-9a-fA-F]{6}\b", line):
            j6.append((f.split("/")[-1], ln, m.group(0)))
print(f"2. hex de 6 dígitos en src/*.js: {len(j6)}")

# --- 3. «✎» en src/*.js (visible vs comentarios) ---
vis, com = [], []
for f in glob.glob(f"{base}/src/*.js"):
    for ln, line in enumerate(open(f).read().split("\n"), 1):
        if "✎" in line:
            code = line.split("//")[0]
            (vis if "✎" in code else com).append(f"{f.split('/')[-1]}:{ln}")
print(f"3. «✎»: {len(vis)+len(com)} totales, {len(vis)} visibles: {vis}")

# --- 4. otros glifos/emojis ---
glyphs = ["⧉","🔒","✉","▶","⚙","↶","↷","▭","❚❚","📅","⚠","📌","🔥","🗑"]
counts = {}
where = {}
for g in glyphs:
    n = 0; w = []
    for f in glob.glob(f"{base}/src/*.js"):
        for ln, line in enumerate(open(f).read().split("\n"), 1):
            c = line.count(g)
            if c: n += c; w.append(f"{f.split('/')[-1]}:{ln}")
    counts[g] = n; where[g] = w
print("4. glifos:", " · ".join(f"{g}×{counts[g]}" for g in glyphs if counts[g]))
print("   ⚙ en:", where["⚙"]); print("   ↶/↷ en:", where["↶"] + where["↷"])

# --- 5. font-size fuera de {12.8,14,16,22} ---
allowed = {"12.8px", "14px", "16px", "22px"}
fs = collections.Counter()
for ln, line in enumerate(lines, 1):
    for m in re.finditer(r"font-size:\s*([0-9.]+px)", line):
        if m.group(1) not in allowed:
            fs[m.group(1)] += 1
print(f"5. font-size fuera de tokens: {sum(fs.values())} reglas -> {dict(fs.most_common())}")

# --- 6. tokens var(--x) usados sin definición en :root/dark ---
used = collections.Counter(re.findall(r"var\((--[a-zA-Z0-9-]+)", css))
defined = set(re.findall(r"(--[a-zA-Z0-9-]+)\s*:", css))
undef = {k: v for k, v in used.items() if k not in defined}
print(f"6. tokens usados sin definir: {len(undef)} -> {dict(sorted(undef.items(), key=lambda x:-x[1]))}")

# --- 7. --sp-12 fantasma ---
sp12 = [f"app.css:{ln}" for ln, line in enumerate(lines, 1) if "--sp-12" in line and "/*" not in line.split("--sp-12")[0][-20:]]
print(f"7. --sp-12: {sp12}")

# --- 8. .btn--green ---
bg = [f"app.css:{ln}" for ln, line in enumerate(lines, 1) if "btn--green" in line]
bgjs = []
for f in glob.glob(f"{base}/src/*.js"):
    for ln, line in enumerate(open(f).read().split("\n"), 1):
        if "btn--green" in line: bgjs.append(f"{f.split('/')[-1]}:{ln}")
print(f"8. .btn--green: css {bg} · js {bgjs}")

# --- 9. border-radius literales ---
br = collections.Counter()
for ln, line in enumerate(lines, 1):
    for m in re.finditer(r"border-radius:\s*([^;]+);", line):
        v = m.group(1).strip()
        if "var(" not in v and v != "50%":
            br[v] += 1
print(f"9. border-radius literales: {sum(br.values())} -> {dict(br.most_common())}")

# --- 10. 12px en padding/margin/gap ---
p12 = [ln for ln, line in enumerate(lines, 1) if re.search(r"(padding|margin|gap)[^:]*:[^;]*\b12px\b", line)]
print(f"10. 12px literal en padding/margin/gap: {len(p12)} líneas")

# --- 11. h1 fuera de 22px/600 ---
for ln, line in enumerate(lines, 1):
    if re.search(r"h1[^{,]*\{", line) or "h1" in line and "font" in line:
        pass
h1rules = [(ln, lines[ln-1].strip()) for ln in range(1, len(lines)) if "h1" in lines[ln-1] and "font" in lines[ln-1]]
print(f"11. reglas h1 con font: {h1rules[:8]}")

# --- 12. .avatar--sm ---
av = [(ln, line.strip()) for ln, line in enumerate(lines, 1) if "avatar--sm" in line]
print(f"12. .avatar--sm: {av}")

# --- 13. font-weight 700 ---
fw7 = [ln for ln, line in enumerate(lines, 1) if re.search(r"font-weight:\s*700", line)]
idx = open(f"{base}/index.html").read()
wght = re.search(r"wght@([^\"&']+)", idx)
print(f"13. font-weight:700 en {len(fw7)} reglas; index.html carga wght@{wght.group(1) if wght else '?'}")

# --- 14. .ico fuera de 20/16/13 ---
icosz = []
for ln, line in enumerate(lines, 1):
    m = re.search(r"\.ico[^{]*\{[^}]*?(?:width|height):\s*([0-9.]+px)", line)
    if m and m.group(1) not in ("20px", "16px", "13px"):
        icosz.append((ln, m.group(1), line.strip()[:80]))
# búsqueda por bloques de varias líneas
blobs = re.findall(r"([^{}]+)\{([^{}]*)\}", css)
for sel, body in blobs:
    if ".ico" in sel:
        for m in re.finditer(r"(?:width|height):\s*([0-9.]+px)", body):
            if m.group(1) not in ("20px", "16px", "13px", "100%"):
                ln = css[: css.find(body)].count("\n") + 1
                icosz.append((ln, m.group(1), sel.strip()[:70]))
seen = set(); ic2 = []
for t in icosz:
    k = (t[1], t[2])
    if k not in seen: seen.add(k); ic2.append(t)
print(f"14. selectores .ico fuera de 20/16/13: {ic2}")

# --- 15. alturas fuera de 40/32 en botones/campos ---
pat = re.compile(r"(height|min-height):\s*([0-9.]+px)")
alt = []
for sel, body in blobs:
    if re.search(r"\.btn|\.field|\.search|\.pill|input|select", sel):
        for m in pat.finditer(body):
            if m.group(2) not in ("40px", "32px", "100%", "44px", "52px", "56px", "64px", "36px", "22px", "26px", "24px", "20px", "18px", "28px", "98px"):
                alt.append((sel.strip()[:60], m.group(1), m.group(2)))
print(f"15. alturas botones/campos fuera de 40/32 (lista cruda): {len(alt)}")
for a in alt[:15]: print("   ", a)

# --- 16. href="#" en settings.js ---
st = open(f"{base}/src/settings.js").read().split("\n")
hrefs = [(ln, "onclick" in l) for ln, l in enumerate(st, 1) if 'href="#"' in l]
print(f"16. settings.js href=\"#\": {hrefs}")

# --- 17. teléfonos ---
dup = open(f"{base}/src/duplicates.js").read().split("\n")
print("17a. duplicates.js:70 ->", dup[69].strip()[:110])
lst = open(f"{base}/src/list.js").read().split("\n")
print("17b. list.js:2877 ->", lst[2876].strip()[:130])
