# user-avatar-topbar — la foto de perfil se ve en la barra superior y en todos los avatares

**Pedido del usuario (15-dic-2026, captura anotada):** en Configuración › General › Perfil se sube la imagen de perfil y
se ve en el círculo de esa página, pero el chip de cuenta de la barra superior sigue mostrando la inicial, aunque la
propia interfaz promete «Se recorta en círculo y se ve en toda la cuenta: menús de propietario, asignaciones, equipos
y la barra superior».

## Diagnóstico (reproducido en modo demo, capturas `antes-*`)

- La página de Perfil leía la foto de dos sitios: el registro local de fotos (`crm:avatars`, `src/avatars.js`) **o** el
  perfil guardado (`crm:profile.avatar`, que con sesión vive en `user_settings` y sigue al usuario entre navegadores).
- El chip de cuenta, los menús de propietario, las asignaciones y los equipos leían **solo el registro local**, que se
  llenaba en segundo plano desde `profiles.avatar_url` (solo si la subida a Storage había funcionado), nunca bajo la
  clave del propio usuario (`__me`) y sin repintar lo que ya estaba dibujado. Resultado: con la foto en el perfil y sin
  copia local (otro navegador, datos del sitio borrados o subida a Storage fallida) Perfil mostraba la foto y todo lo
  demás la inicial.
- Además, en el chip la clase `.avatar--soft` (declarada después de `.avatar--img`) reseteaba con su atajo `background`
  el tamaño y la posición de la foto: aun cuando llegaba, se veía la esquina de la imagen a tamaño real, no el recorte
  circular (`background-size: auto`; captura `antes-light-1440-subida.png`).

## Qué cambia

- `src/avatars.js`, `loadAvatars()`: **una sola fuente** para la foto del usuario actual. Al cargar cada página toma la
  foto de `profiles.avatar_url` (Supabase Storage) o, si no, del perfil guardado (`crm:profile.avatar`: `user_settings`
  con sesión, `localStorage` en modo demo) y la registra bajo `__me` y todas las claves por las que se conoce a la
  persona (id, correo, nombre completo, nombre de propietario «Fernando L.», usuarios de la cuenta con ese nombre).
  Si el perfil ya no tiene foto (quitada en otro navegador) borra la copia local. Emite `crm:avatar` cuando algo
  cambió. En modo demo es síncrono: el primer pintado ya lleva la foto.
- `src/owner.js`: cada avatar pintado lleva `data-avkey` (sus claves), `data-avini` y `data-avbg` (iniciales y color);
  `refreshAvatars()` los cambia **en caliente** a la foto o de vuelta a las iniciales con cada `crm:avatar` (subir,
  quitar, o el registro que llega de Supabase después del pintado), sin repintar la página. El chip de cuenta ya
  escuchaba ese evento (`src/shell.js`); ahora el registro también lo emite al cargar.
- `src/app.css`: la regla de la foto pasa a `.avatar.avatar--img` para que ningún atajo `background` posterior
  (`.avatar--soft` del chip) deshaga el recorte (`cover`, centrado). Mismo círculo y tamaño que la inicial: 28px en la
  barra superior, 24px en menús y tablas, 84px en Perfil.
- `DESIGN.md` §2, fila «Avatar»: variante con foto y la fuente única.
- Nada más cambia: Perfil, el recorte circular, «Usar mi Gravatar» y «Quitar» siguen igual; `profiles.avatar_url` y el
  bucket `avatars` (`supabase/avatars-storage.sql`) siguen siendo la fuente visible para el resto del equipo.

## Medido (1440 y 1280, claro y oscuro)

Escenario «foto guardada en el perfil, sin copia local» (el del usuario):

| Dónde | Antes | Después |
|---|---|---|
| Chip de cuenta (barra superior) | inicial «M», 28 × 28 | foto, `avatar--img`, 28 × 28, radio 50 %, `cover` |
| Círculo de Perfil | foto (84 × 84) | foto (84 × 84) |
| Lista de contactos, avatares de «Fernando L.» | 7 de 7 con iniciales | 7 de 7 con la foto; «Sofía R.» y el resto con sus iniciales |
| Menú de propietario (ficha del contacto 1) | botón + opción: iniciales | botón + opción con la foto (24px) |
| Usuarios y equipos, tabla de usuarios | iniciales | foto |
| Registro local (`crm:avatars`) | vacío | 4 claves (`__me`, correo, nombre, «fernando l.») |

Escenario «subir y quitar en Perfil» (mismo navegador): subir → chip con la foto al instante (sin recargar) y, en
Contactos, 7 de 7 avatares de «Fernando L.» con la foto; quitar → chip «M», Perfil «FL», registro vacío y avatares con
sus iniciales y color. Antes, el chip recibía la foto pero sin recorte (ver diagnóstico).

## Capturas

- `antes-light-{1440,1280}-{perfil,contactos,menu-propietario,usuarios}.png`: foto en Perfil, inicial en todo lo demás.
- `antes-light-{1440,1280}-{recorte,subida,quitada}.png`: flujo de subida (el chip con la esquina de la foto).
- `despues-{light,dark}-{1440,1280}-{perfil,contactos,menu-propietario,usuarios,recorte,subida,quitada}.png` (oscuro
  solo a 1440): la foto recortada en círculo en el chip, en la lista, en el menú de propietario y en Usuarios.

## Pruebas

- `tests/avatar-topbar.spec.js` (nuevo, 1440 y 1280, 8/8): (1) subir en Perfil → chip con la foto al instante, mismo
  rectángulo de 28 × 28 y radio 50 % que la inicial, `cover`; en Contactos todos los avatares de «Fernando L.» con la
  foto y «Sofía R.» con iniciales; menú de propietario de la ficha (botón y opción, 24px); Usuarios y equipos.
  (2) Quitar → inicial «M», «FL» en Perfil, sin botón «Quitar», registro vacío, avatares con sus iniciales y color.
  (3) Foto guardada en el perfil sin copia local → se ve en el chip, la lista y Perfil; copia local sin foto en el
  perfil → desaparece. (4) Cambio en caliente del registro: los avatares ya pintados pasan a la foto y vuelven a las
  iniciales con su color sin repintar la página.
- Pruebas relacionadas en verde: `selector-propietario`, `propietario-celda-inline`, `vista-previa-lateral`,
  `tipos-de-campo` (36/36, servidor fresco en el puerto 4652); `node scripts/smoke-avatar-photo.mjs` OK.
- Suite completa en servidor fresco (puerto 4465): **413 en verde / 1 en rojo**: la base visual `contactos-lista` a
  1440 (831 píxeles de bordes de letras repartidos por toda la tabla, el 1 %). No es de esta ronda: con los cambios
  de la ronda guardados aparte (`git stash`) la misma prueba da los mismos 831 píxeles en otro servidor fresco (puerto
  4466); la base quedó desfasada con la fusión de `origin/mind` (c38845d). No se regeneró (regla 5); la actualiza quien
  cierra. Todas las pruebas funcionales en verde.
