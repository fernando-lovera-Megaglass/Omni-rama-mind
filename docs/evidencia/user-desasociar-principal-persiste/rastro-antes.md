# Rastro ANTES del arreglo (base real, solo lectura; 2-dic-2026 19:53)

Consultas con `node scripts/mgmt-sql.mjs "<sql>"` (solo `select`; ningún dato se tocó).

## Negocio 85

```sql
select id, name, contact_id, company_id, deleted_at from deals where id = 85;
```

| id | name | contact_id | company_id | deleted_at |
|---|---|---|---|---|
| 85 | Instalación ventanas Cerramientos Bajío | **1** | 13 | null |

## Contacto 55

```sql
select id, name, company_id, company, deleted_at from contacts where id = 55;
```

| id | name | company_id | company | deleted_at |
|---|---|---|---|---|
| 55 | Alicia Prieto | **19** | '' | null |

## Actividades de ambos registros (las más recientes)

```sql
select id, type, record_type, record_id, left(text, 90) as text, who, occurred_at,
       extra->>'op' as op, extra->>'kind' as kind, extra->>'targetId' as target
from activities
where (record_type = 'deals' and record_id = 85) or (record_type = 'contacts' and record_id = 55)
order by id desc limit 12;
```

| id | type | record | text | occurred_at | op | kind | target |
|---|---|---|---|---|---|---|---|
| 3892 | assoc | deals 85 | **Contacto desasociado: Ana Ruiz.** | 2026-11-28 18:04:37+00 | remove | contacts | **1** |
| 3891 | prop | contacts 55 | Propiedad "Etapa del lead" actualizada. | 2026-11-28 13:44:04+00 | | | |
| 3890 | prop | contacts 55 | Propiedad "Nombre" actualizada. | 2026-11-28 13:42:18+00 | | | |
| 3277 | prop | contacts 55 | Propiedad "Nombre" actualizada. | 2026-11-28 02:15:20+00 | | | |
| 3276 | assoc | contacts 55 | **Empresa desasociada: Cristales Alba.** | 2026-11-27 23:44:21+00 | remove | companies | **19** |

**Incoherencia:** la actividad 3892 dice que el contacto 1 (Ana Ruiz) se desasoció del negocio 85 el 28-nov, pero
`deals.contact_id` sigue siendo 1; la actividad 3276 dice que la empresa 19 (Cristales Alba) se desasoció del contacto
55 el 27-nov, pero `contacts.company_id` sigue siendo 19. La interfaz (cronología, historial de asociaciones y el
toast del momento) afirmó una desasociación que la base nunca aceptó: `setField()` mandaba `''` a la columna
`bigint` y PostgREST rechazó el UPDATE.
