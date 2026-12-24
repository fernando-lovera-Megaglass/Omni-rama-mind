"""Aplica supabase/my-owner-label.sql y lo prueba (solo crea una función de lectura; no toca tablas ni datos).

Por defecto ENSAYO (crea en una transacción, prueba y hace ROLLBACK). --aplicar confirma.
--produccion usa SUPABASE_DB_URL del .env; si no, --db (base de prueba local).
Ejecutar con el entorno de la migración:  migracion_hubspot/.venv/Scripts/python scripts/aplicar_my_owner_label.py ...

Pruebas (como el usuario autenticado, igual que la app):
  · cada miembro activo con propietario de HubSpot recibe el label de su correo en hubspot_owner_map;
  · un usuario que no es miembro recibe null; anon no puede ejecutarla;
  · con ese label, «Mis negocios» deja de salir vacía si la persona tiene negocios (se cuentan).
"""
import argparse
import json
import os
import sys
import uuid
from pathlib import Path

import psycopg
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
SQL = ROOT / "supabase" / "my-owner-label.sql"
sys.stdout.reconfigure(encoding="utf-8")
fallas = []


def como(cur, rol, sub, sql, params=None):
    cur.execute("savepoint f")
    try:
        cur.execute(f"set local role {rol}")
        cur.execute("select set_config('request.jwt.claims', %s, true)", [json.dumps({"sub": sub, "role": rol}) if sub else ""])
        cur.execute(sql, params)
        return cur.fetchone()[0], None
    except psycopg.Error as e:
        return None, type(e).__name__
    finally:
        cur.execute("rollback to savepoint f")


def prueba(ok, texto):
    print(f"  {'OK   ' if ok else 'FALLA'} {texto}")
    if not ok:
        fallas.append(texto)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--db")
    ap.add_argument("--produccion", action="store_true")
    ap.add_argument("--aplicar", action="store_true")
    a = ap.parse_args()
    load_dotenv(ROOT / ".env")
    url = os.environ["SUPABASE_DB_URL"] if a.produccion else a.db
    if not url:
        sys.exit("Falta --db (base de prueba) o --produccion")
    print("Base:", url.rsplit("@", 1)[-1], "| modo:", "APLICAR" if a.aplicar else "ENSAYO (rollback)")
    with psycopg.connect(url, connect_timeout=20) as conn:
        cur = conn.cursor()
        cur.execute("select to_regprocedure('public.my_owner_label()') is not null")
        existia = cur.fetchone()[0]
        print(f"Respaldo: la función {'YA EXISTÍA (se reemplaza)' if existia else 'no existía; volver atrás = drop function public.my_owner_label()'}")
        cur.execute(SQL.read_text(encoding="utf-8"))
        sql = "select public.my_owner_label()"
        cur.execute("""select t.user_id::text, t.email, m.label
                       from public.team_members t left join public.hubspot_owner_map m on lower(m.email) = lower(t.email)
                       where t.active order by t.email""")
        for uid, email, esperado in cur.fetchall():
            got, e = como(cur, "authenticated", uid, sql)
            prueba(e is None and got == esperado, f"miembro {email.split('@')[0]}@… → {got!r} (esperado {esperado!r})")
            if got:
                n, _ = como(cur, "authenticated", uid, "select count(*) from public.deals where owner = %s and deleted_at is null", [got])
                print(f"        «Mis negocios» de esa persona: {n} negocios")
        got, e = como(cur, "authenticated", str(uuid.uuid4()), sql)
        prueba(e is None and got is None, f"no miembro → {got!r} (esperado None)")
        _, e = como(cur, "anon", None, sql)
        prueba(e is not None, f"anon → {'error ' + e if e else 'DEVOLVIÓ ALGO'}")
        if fallas:
            conn.rollback()
            sys.exit(f"{len(fallas)} prueba(s) fallaron: ROLLBACK, no se creó nada")
        if a.aplicar:
            conn.commit()
            print("Pruebas en verde · COMMIT aplicado")
        else:
            conn.rollback()
            print("Pruebas en verde · Ensayo: ROLLBACK")


if __name__ == "__main__":
    main()
