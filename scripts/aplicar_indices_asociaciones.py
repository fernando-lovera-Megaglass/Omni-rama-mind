"""Aplica supabase/association-indexes.sql midiendo antes/después (solo crea índices; no toca datos).

Por defecto ENSAYO (crea en una transacción, mide y hace ROLLBACK). --aplicar confirma.
--produccion usa SUPABASE_DB_URL del .env; si no, --db (base de prueba local).
Ejecutar con el entorno de la migración:  migracion_hubspot/.venv/Scripts/python scripts/aplicar_indices_asociaciones.py ...

Las consultas de prueba van como el usuario autenticado y con parámetros enviados aparte (igual que PostgREST:
"extra"->$k @> $v), así la verificación de que el índice se usa es la misma que verá la app.
"""
import argparse
import json
import os
import sys
import time
from pathlib import Path

import psycopg
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
SQL = ROOT / "supabase" / "association-indexes.sql"
SQL_FN = ROOT / "supabase" / "record-neighborhood.sql"
LIMITE_MB = 499
sys.stdout.reconfigure(encoding="utf-8")


def consultas(cur):
    cur.execute("select id, company_id from public.contacts where deleted_at is null and company_id is not null order by id limit 1")
    contacto, empresa = cur.fetchone()
    cur.execute("select id from public.deals where deleted_at is null order by id limit 1")
    negocio = cur.fetchone()[0]
    return [
        ("negocios de un contacto", "select id from public.deals where (contact_id = %s or extra->%s @> %s::jsonb) and deleted_at is null", [contacto, "assoc_contacts", json.dumps([contacto])]),
        ("contactos de una empresa", "select id from public.contacts where (company_id = %s or extra->%s @> %s::jsonb) and deleted_at is null", [empresa, "assoc_companies", json.dumps([empresa])]),
        ("negocios de una empresa", "select id from public.deals where (company_id = %s or extra->%s @> %s::jsonb) and deleted_at is null", [empresa, "assoc_companies", json.dumps([empresa])]),
        ("tickets de un contacto", "select id from public.tickets where (contact_id = %s or extra->%s @> %s::jsonb) and deleted_at is null", [contacto, "assoc_contacts", json.dumps([contacto])]),
        ("tickets de una empresa", "select id from public.tickets where (extra->>%s = %s or extra->%s @> %s::jsonb) and deleted_at is null", ["companyId", str(empresa), "assoc_companies", json.dumps([empresa])]),
        ("tickets de un negocio", "select id from public.tickets where extra->%s @> %s::jsonb and deleted_at is null", ["assoc_deals", json.dumps([negocio])]),
        ("tareas de un contacto", "select id from public.tasks where (contact_id = %s or extra->%s @> %s::jsonb)", [contacto, "assoc_contacts", json.dumps([contacto])]),
        ("empresas secundarias", "select id from public.companies where parent_company_id = %s and deleted_at is null", [empresa]),
    ]


def medir(cur, miembro, etiqueta, lista):
    for nombre, sql, params in lista:
        cur.execute("savepoint m")
        cur.execute("set local role authenticated")
        cur.execute("select set_config('request.jwt.claims', %s, true)", [json.dumps({"sub": miembro, "role": "authenticated"})])
        t = time.time()
        cur.execute(sql, params)
        n = len(cur.fetchall())
        s = time.time() - t
        cur.execute("explain " + sql, params)
        plan = " ".join(r[0] for r in cur.fetchall())
        usa = "índice" if "Index" in plan else "RECORRIDO COMPLETO"
        cur.execute("rollback to savepoint m")
        print(f"  [{etiqueta}] {nombre:26} {s:6.3f} s  filas={n:5}  plan: {usa}")


def como(cur, rol, sub, sql, params=None):
    cur.execute("savepoint f")
    try:
        cur.execute(f"set local role {rol}")
        cur.execute("select set_config('request.jwt.claims', %s, true)", [json.dumps({"sub": sub, "role": rol}) if sub else ""])
        t = time.time()
        cur.execute(sql, params)
        return cur.fetchone()[0], time.time() - t, None
    except psycopg.Error as e:
        return None, None, f"{type(e).__name__}"
    finally:
        cur.execute("rollback to savepoint f")


def probar_funcion(cur, miembro, archivo):
    import uuid
    sql = "select public.record_neighborhood(%s, %s)"
    cur.execute("select id from public.contacts where deleted_at is null order by id limit 1")
    uno = cur.fetchone()[0]
    _, _, e = como(cur, "authenticated", str(uuid.uuid4()), sql, ["contacts", uno])
    print(f"  función · no miembro: {'error ' + e + ' OK' if e else 'DEVOLVIÓ DATOS — FALLA'}")
    _, _, e2 = como(cur, "anon", None, sql, ["contacts", uno])
    print(f"  función · anon: {'error ' + e2 + ' OK' if e2 else 'DEVOLVIÓ DATOS — FALLA'}")
    if not e or not e2:
        raise SystemExit("La función no respeta el permiso del equipo")
    # Muestra: los registros con más asociados (los casos pesados) + unos al azar estable (por id).
    picks = {
        "contacts": "select contact_id from public.deals where contact_id is not null group by 1 order by count(*) desc limit 3",
        "companies": "select company_id from public.deals where company_id is not null group by 1 order by count(*) desc limit 3",
        "deals": "select id from public.deals where deleted_at is null and jsonb_array_length(coalesce(extra->'assoc_contacts','[]')) > 1 order by id limit 3",
        "tickets": "select id from public.tickets where deleted_at is null order by id desc limit 3",
        "tasks": "select id from public.tasks order by id limit 3",
    }
    salida = []
    peor = 0
    for tipo, q in picks.items():
        cur.execute(q)
        ids = [r[0] for r in cur.fetchall()]
        cur.execute(f"select id from public.{tipo} {'where deleted_at is null' if tipo != 'tasks' else ''} order by md5(id::text) limit 12")
        ids += [r[0] for r in cur.fetchall()]
        for i in dict.fromkeys(ids):
            res, s, e = como(cur, "authenticated", miembro, sql, [tipo, i])
            if e:
                raise SystemExit(f"La función falló para {tipo} {i}: {e}")
            peor = max(peor, s)
            salida.append({"tipo": tipo, "id": i, "segundos": round(s, 3), "ids": {k: [r["id"] for r in v] for k, v in res.items()}})
    print(f"  función · {len(salida)} fichas de muestra, la más lenta {peor:.3f} s")
    if archivo:
        Path(archivo).write_text(json.dumps(salida), encoding="utf-8")
        print(f"  muestra guardada en {archivo}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--db")
    ap.add_argument("--produccion", action="store_true")
    ap.add_argument("--aplicar", action="store_true")
    ap.add_argument("--muestra", help="archivo JSON donde guardar lo que devuelve la función para una muestra de fichas")
    a = ap.parse_args()
    load_dotenv(ROOT / ".env")
    url = os.environ["SUPABASE_DB_URL"] if a.produccion else a.db
    if not url:
        sys.exit("Falta --db (base de prueba) o --produccion")
    print("Base:", url.rsplit("@", 1)[-1], "| modo:", "APLICAR" if a.aplicar else "ENSAYO (rollback)")
    with psycopg.connect(url, connect_timeout=20) as conn:
        cur = conn.cursor()
        cur.execute("set statement_timeout = 0")
        cur.execute("select user_id::text from public.team_members where active order by user_id limit 1")
        miembro = cur.fetchone()[0]
        cur.execute("select pg_database_size(current_database())")
        antes_mb = cur.fetchone()[0] / 1048576
        lista = consultas(cur)
        print(f"Tamaño de la base antes: {antes_mb:.1f} MB")
        medir(cur, miembro, "antes", lista)
        cur.execute(SQL.read_text(encoding="utf-8"))
        cur.execute("""select c.relname, pg_relation_size(c.oid) from pg_class c
                       where c.relkind = 'i' and c.relname = any(%s) order by 1""",
                    [[l.split()[5] for l in SQL.read_text(encoding="utf-8").splitlines() if l.startswith("create index")]])
        filas = cur.fetchall()
        total = sum(s for _, s in filas) / 1048576
        print(f"Índices creados: {len(filas)} · {total:.2f} MB")
        medir(cur, miembro, "después", lista)
        cur.execute(SQL_FN.read_text(encoding="utf-8"))
        probar_funcion(cur, miembro, a.muestra)
        despues_mb = antes_mb + total
        print(f"Tamaño estimado después: {despues_mb:.1f} MB" + (f" (límite de seguridad {LIMITE_MB} MB)" if a.produccion else ""))
        if a.produccion and despues_mb > LIMITE_MB:
            conn.rollback()
            sys.exit("Se pasaría del límite de seguridad del plan gratuito: ROLLBACK, no se creó nada")
        if a.aplicar:
            conn.commit()
            print("COMMIT aplicado")
        else:
            conn.rollback()
            print("Ensayo: ROLLBACK")


if __name__ == "__main__":
    main()
