# Spropio: funcionalidades y comportamiento esperado

Este documento describe **todo lo que hace la aplicación hasta la Fase 5** y **cómo debe responder en cada caso**.
Sirve como manual de uso, como guía de pruebas (QA) y como referencia cuando algo no se comporte como se espera.

- Cada sección explica la funcionalidad y luego una tabla **Caso → Respuesta esperada**.
- "Aviso" e "inmueble" son lo mismo: una propiedad publicada (terreno, casa, departamento, quinta…).
- "Lead" y "consulta" son lo mismo: una persona interesada que dejó sus datos.
- Las rutas se escriben como `/ruta`. Los textos entre comillas son los mensajes exactos que ve el usuario.
- Al final hay una sección de **limitaciones conocidas** (lo que todavía no existe) y una **lista de pruebas rápidas**.

## Índice

1. [Roles y permisos](#1-roles-y-permisos)
2. [Ciclo de vida de un aviso](#2-ciclo-de-vida-de-un-aviso)
3. [Web pública](#3-web-pública)
4. [Cuentas y acceso](#4-cuentas-y-acceso)
5. [Panel del anunciante (`/panel`)](#5-panel-del-anunciante-panel)
6. [Panel de administración (`/admin`)](#6-panel-de-administración-admin)
7. [Procesos automáticos](#7-procesos-automáticos)
8. [Seguridad y validaciones generales](#8-seguridad-y-validaciones-generales)
9. [Limitaciones conocidas (pendiente)](#9-limitaciones-conocidas-pendiente)
10. [Lista de pruebas rápidas](#10-lista-de-pruebas-rápidas)

---

## 1. Roles y permisos

| Rol | Cómo se obtiene | Qué puede hacer |
|---|---|---|
| **Visitante** (sin cuenta) | — | Buscar, ver fichas, proyectos y perfiles; contactar por WhatsApp, teléfono o formulario; guardar favoritos en su navegador |
| **Cliente** | Registro eligiendo "Busco" | Lo del visitante + "Mi cuenta". Puede pasar a anunciante desde `/panel` |
| **Dueño directo** (`PROPIETARIO`) | Registro con "Vendo", o cliente que elige "Soy dueño" | Panel del anunciante: publicar y gestionar sus avisos y consultas |
| **Agente** (`AGENTE`) | Registro con "Soy agente", o cliente que elige "Soy agente" | Igual que el dueño + puede crear una inmobiliaria |
| **Inmobiliaria** (`INMOBILIARIA`) | Un agente o inmobiliaria que crea su empresa en Perfil público | Igual que el agente + Equipo (agentes), ve los avisos y consultas de todo su equipo |
| **Asesor Spropio** (`ASESOR`) | Lo asigna el superadmin | Panel admin: Dashboard y Leads, **solo los leads asignados a él** |
| **Administrador** (`ADMIN`) | Lo asigna el superadmin | Panel admin: todo salvo Configuración y Auditoría; no cambia roles |
| **Superadministrador** (`SUPERADMIN`) | Correo en `SUPERADMIN_EMAILS` o asignado por otro superadmin | Todo |

### Matriz de acceso al panel de administración

| Sección | Superadmin | Admin | Asesor | Resto |
|---|:-:|:-:|:-:|:-:|
| Dashboard | ✅ | ✅ | ✅ (solo sus leads) | ❌ |
| Propiedades | ✅ | ✅ | ❌ (404) | ❌ |
| Moderación | ✅ | ✅ | ❌ (404) | ❌ |
| Leads (CRM) | ✅ todos | ✅ todos | ✅ solo asignados | ❌ |
| Usuarios | ✅ (cambia roles) | ✅ (no cambia roles) | ❌ (404) | ❌ |
| Configuración | ✅ | ❌ (404) | ❌ (404) | ❌ |
| Auditoría | ✅ | ❌ (404) | ❌ (404) | ❌ |

| Caso | Respuesta esperada |
|---|---|
| Alguien sin sesión abre `/admin`, `/panel` o `/cuenta` (o cualquier subruta) | Redirige a `/ingresar?next=<ruta>`; al ingresar vuelve a esa ruta |
| Un cliente, dueño o agente abre `/admin` | Pantalla "Sin acceso al panel" con su correo y botón "Ir a mi cuenta" |
| Un admin o asesor abre una sección que no le corresponde (p. ej. `/admin/configuracion`) | Página 404 (no se revela que la sección existe) |
| Un asesor abre la ficha de un lead que no tiene asignado | 404 |
| Un usuario suspendido intenta ingresar | "Esta cuenta está suspendida. Escríbenos si crees que es un error." |
| Un usuario suspendido que ya tenía sesión abierta navega | Se le trata como sin sesión (lo manda a ingresar) |
| El correo de `SUPERADMIN_EMAILS` inicia sesión por primera vez | Su rol pasa a Superadministrador automáticamente (queda registrado en Auditoría) |

---

## 2. Ciclo de vida de un aviso

| Estado | Significado | ¿Visible en el sitio? | ¿Ocupa cupo del plan? |
|---|---|:-:|:-:|
| Borrador | Creado, aún no enviado | ❌ | ❌ |
| En revisión | Enviado, esperando a Moderación | ❌ | ✅ |
| Publicado | Aprobado y visible | ✅ (en búsquedas y ficha) | ✅ |
| Pausado | Ocultado por el anunciante o por una denuncia | ❌ | ❌ |
| Reservado | Con trato en curso | ✅ solo la ficha (no aparece en búsquedas) | ✅ |
| Vendido / Alquilado | Cerrado | ✅ solo la ficha | ❌ |
| Vencido | Pasó su fecha de vencimiento | ❌ | ❌ |
| Rechazado | Moderación pidió cambios (con motivo) | ❌ | ❌ |

### Transiciones que puede hacer el anunciante

| Desde | Puede pasar a |
|---|---|
| Borrador / Rechazado / Pausado / Vencido | **Enviar** (botón en el paso "Publicar") → En revisión, o Publicado si la moderación está desactivada |
| Publicado | Pausado, Reservado, Vendido (si es venta) o Alquilado (si es alquiler o anticresis) |
| Reservado | Publicado, Vendido/Alquilado, Pausado |
| Pausado | Publicado (Volver a publicar), Vendido/Alquilado |
| Vencido | Renovar → En revisión (o Publicado si no hay moderación) |
| En revisión | (Solo puede seguir editando; el estado lo cambia Moderación) |

El **administrador** puede poner cualquier estado desde el formulario de Propiedades.

### Fechas automáticas

| Evento | Qué se guarda |
|---|---|
| Primera vez que pasa a Publicado | Fecha de publicación |
| Pasa a Publicado sin fecha de vencimiento, o con la fecha ya pasada | Vencimiento = hoy + días del plan (Gratis 60, agentes 90, inmobiliaria 120, proyectos 180). Desde el admin se usa el valor de Configuración (60 por defecto) |
| Pasa a Vendido o Alquilado | Fecha de venta |
| Pasa a Publicado | Se borra el motivo de rechazo anterior |
| Deja de estar Publicado por una acción del anunciante | Se quita el destacado |

---

## 3. Web pública

### 3.1 Portada (`/`)

Hero oscuro con buscador, estadísticas, categorías, **avisos destacados** (de la base de datos), **proyectos destacados**,
zonas más buscadas, beneficios, invitación a publicar, pie de página y botón flotante de WhatsApp.

| Caso | Respuesta esperada |
|---|---|
| Buscar "Comprar / Terrenos / Manabí / $20k–50k" | Va a `/venta/terrenos/manabi?precio=20000-50000` |
| Buscar sin provincia ni presupuesto | Va a `/venta/terrenos` (todo el país) |
| Elegir la pestaña "Proyectos" y una provincia | Va a `/proyectos?provincia=<provincia>` |
| Clic en una zona popular (p. ej. Manta) | Va a la búsqueda de esa zona (`/venta/terrenos/manabi/manta`) |
| Hay avisos destacados publicados | Aparecen primero los fijados en portada, luego súper destacados, destacados y los más recientes (máx. 6) |
| Un destacado tiene "destacado hasta" vencido | No aparece en la portada |
| Se publica o destaca un aviso | La portada se actualiza en máximo 5 minutos (o al momento si el cambio se hizo desde los paneles) |

### 3.2 Buscador y resultados

**URL:** `/{operación}/{tipo}/{provincia?}/{cantón?}?filtros`

- Operaciones: `venta`, `alquiler`, `anticresis`.
- Tipos activos: `terrenos`, `casas`, `departamentos`, `quintas`. `locales`, `oficinas` y `bodegas` existen pero están desactivados.

| Filtro | Parámetro | Comportamiento |
|---|---|---|
| Palabra clave | `q` | Busca en título, descripción y dirección (sin distinguir mayúsculas). Máx. 80 caracteres |
| Sector | `sector` | Solo se ofrece si el cantón tiene sectores cargados |
| Precio | `precio=min-max` (`20000-`, `-50000`) | Rango en USD. Atajos: hasta $20k, $20k–50k, $50k–100k, $100k–250k, +$250k |
| Superficie | `area=min-max` | En terrenos y quintas filtra el **área del terreno**; en casas y departamentos el **área construida** |
| Habitaciones / baños | `hab`, `banos` | "N o más". Solo para casas y departamentos |
| Uso de suelo | `uso=residencial,comercial…` | Solo terrenos y quintas |
| Topografía | `topografia=plano,…` | Solo terrenos y quintas |
| Servicios | `servicios=agua,luz,alcantarillado,internet` | Debe tener **todos** los marcados |
| Vista al mar, urbanización cerrada | `vista-mar=1`, `cerrada=1` | |
| Escrituras individuales | `escrituras=1` | |
| Crédito directo, BIESS, banco | `credito-directo=1`, `biess=1`, `banco=1` | |
| Solo verificados | `verificado=1` | |
| Orden | `orden=` | `relevancia` (por defecto: destacados → verificados → recientes), `recientes`, `precio-asc`, `precio-desc`, `m2-asc`, `area-desc` |
| Vista | `vista=mapa` | Lista (por defecto) o mapa |
| Zona del mapa | `zona=oeste,sur,este,norte` | La pone el botón "Buscar en esta zona" |
| Página | `pagina=` | 12 resultados por página |

| Caso | Respuesta esperada |
|---|---|
| Operación inexistente (`/comprar/terrenos`) | 404 |
| Tipo inexistente o desactivado (`/venta/oficinas`) | 404 |
| Provincia o cantón que no existe, o cantón de otra provincia | 404 |
| Más segmentos de los permitidos (`/venta/terrenos/a/b/c`) | 404 |
| Sector inexistente en la query | Se ignora (la página carga sin ese filtro) |
| Valores basura en filtros (`precio=abc`, `uso=xyz`, `pagina=-3`) | Se ignoran; nunca dan error |
| Cambiar cualquier filtro | Vuelve a la página 1 y la URL cambia (se puede compartir o guardar) |
| Cambiar la provincia | Se borran el cantón y el sector |
| Cambiar el cantón | Se borra el sector |
| "Limpiar filtros" | Quita filtros, palabra clave y zona; conserva operación, tipo y ubicación |
| Sin resultados | "No encontramos propiedades con esos filtros" y la sugerencia de ampliar la zona o quitar filtros |
| Ver en celular | Los filtros se abren en un panel deslizable con el contador de filtros activos |
| Título de la pestaña y de Google | Automático, p. ej. "Terrenos en venta en Manta, Manabí"; canónica sin parámetros de orden ni página |
| Enlaces "Explora por zona" | Sin provincia: avisos por provincia. Con provincia: por cantón (solo zonas con avisos) |
| Avisos que no están Publicados | Nunca aparecen en resultados ni en el mapa |

**Vista de mapa**

| Caso | Respuesta esperada |
|---|---|
| Abrir la vista mapa | Marcadores con el precio de cada aviso con ubicación (máx. 500 puntos) |
| Clic en un marcador | Ficha emergente con foto, precio y enlace |
| Pasar el mouse por una tarjeta de la lista | Se resalta su marcador |
| Mover el mapa y pulsar "Buscar en esta zona" | Filtra por el área visible (`zona=`) |
| Aviso sin coordenadas | No aparece en el mapa, sí en la lista |

### 3.3 Ficha del inmueble (`/inmueble/{slug}`)

Galería con visor a pantalla completa, código (SP-000123), precio y precio/m², características del terreno o de la
construcción, atributos propios del tipo (p. ej. COS/CUS, piscina), servicios, amenidades, **calculadora de crédito**,
mapa, recuadro de confianza (Verificado o consejos de seguridad), contacto, similares y datos estructurados para Google.

| Caso | Respuesta esperada |
|---|---|
| Aviso Publicado | Se ve completo y se puede contactar |
| Aviso Reservado, Vendido o Alquilado | La ficha se ve con su estado (para no romper enlaces); para Google figura como no disponible |
| Aviso en Borrador, Revisión, Pausado, Vencido o Rechazado | 404 |
| Slug inexistente | 404 |
| Ubicación "Exacta" | Mapa con pin |
| Ubicación "Aproximada" | Mapa con un círculo de ~400 m (no revela la dirección exacta) |
| Sin coordenadas | No se muestra el mapa |
| Galería con 1 a 5 o más fotos | La cuadrícula se adapta sin huecos; "Ver N fotos" abre el visor |
| Sin fotos | Recuadro "Sin fotos" |
| Abrir la ficha | Se cuenta **una vista por sesión del navegador** (recargar no suma) |
| Clic en WhatsApp | Abre WhatsApp con el mensaje "Hola, vi en Spropio el aviso SP-… y me interesa…" y suma un clic de WhatsApp |
| Clic en "Ver teléfono" | Muestra el número y suma un clic de teléfono |
| El anunciante no tiene WhatsApp ni teléfono | Se usa el WhatsApp de Spropio (Configuración) |
| Aviso de una inmobiliaria | Muestra el nombre y logo de la inmobiliaria y "Ver sus avisos" → `/inmobiliaria/{slug}` |
| Aviso de un dueño o agente | Muestra su nombre, "Dueño directo" o "Agente inmobiliario" y "Ver sus avisos" → `/anunciante/{id}` |
| Compartir | En celular abre el menú del sistema; en computadora copia el enlace |
| Corazón (favorito) | Ver 3.6 |
| "Comparar" | Ver 3.7 |
| "Denunciar este aviso" (debajo del recuadro de seguridad, solo avisos publicados) | Ver 3.8 |
| Con sesión iniciada | El formulario de contacto aparece con nombre y correo ya completos |
| Similares | Hasta 3 avisos del mismo cantón; si no hay, de la provincia; si no, del país |
| En celular | Barra fija inferior con WhatsApp y "Contactar"; el botón flotante de WhatsApp sube para no taparla |
| Cambios hechos desde un panel | Se ven al momento; en otro caso la ficha se actualiza cada 60 s |

**Calculadora de crédito**

| Caso | Respuesta esperada |
|---|---|
| El aviso ofrece crédito directo | Pestaña "Crédito directo" con la entrada, el plazo y la tasa del vendedor (fijos) |
| Pestaña "Banco" | Tasa referencial de Configuración (9,5 % por defecto), 30 % de entrada, 180 meses; el usuario puede ajustar |
| Pestaña "BIESS" | Solo si el aviso acepta BIESS; tasa de Configuración (7,9 %), 20 % de entrada, 240 meses |
| Cambiar entrada, plazo o tasa | La cuota mensual (amortización francesa) se recalcula al instante |

### 3.4 Formulario de contacto (ficha y masterplan)

| Caso | Respuesta esperada |
|---|---|
| Nombre con menos de 2 letras | "Ingresa tu nombre" |
| Correo mal escrito | "Correo no válido" |
| Teléfono que no es ecuatoriano (celular 09…, fijo 02–07…, con o sin +593) | "Teléfono no válido (ej.: 0991234567)" |
| Sin correo **ni** teléfono | "Déjanos un correo o un teléfono" |
| Sin marcar el consentimiento | "Debes aceptar la política de privacidad" |
| Hay errores | Se muestran junto a cada campo y **lo escrito no se borra** |
| Un bot llena el campo oculto (honeypot) | Se rechaza sin crear nada |
| El aviso ya no está Publicado (o el proyecto no está publicado) | "Esta publicación ya no está disponible." |
| Envío correcto | "¡Mensaje enviado! El anunciante te responderá pronto." Se crea el lead (origen Formulario web), se suma un contacto a las estadísticas y **el anunciante recibe una notificación** en su panel |
| Marcó "Quiero agendar una visita" | "¡Listo! Un asesor te contactará para coordinar la visita." y el lead lleva la nota correspondiente |
| Envío con sesión iniciada | La consulta queda en Mi cuenta → Mis consultas |
| Consulta desde un lote del masterplan | El lead queda ligado al proyecto y al lote ("Lote de interés: Mz 3 - Lote 12") |

### 3.5 Proyectos y masterplan

| Caso | Respuesta esperada |
|---|---|
| `/proyectos` | Lista de proyectos publicados; botones por provincia |
| `/proyectos?provincia=manabi` sin proyectos | "Aún no hay proyectos publicados en esta provincia." |
| `/proyectos/{slug}` inexistente o no publicado | 404 |
| Masterplan: clic o Enter sobre un lote | Panel lateral con código, superficie, frente × fondo, precio, precio/m² y la cuota con crédito directo del proyecto |
| Botones de leyenda (Disponible/Reservado/Vendido) | Atenúan u ocultan los lotes de ese estado |
| Lote Reservado o Vendido | El botón se deshabilita ("Lote reservado"/"Lote vendido") |
| "Me interesa este lote" | Abre el contacto con el mensaje y el lote ya cargados |
| Punto en la esquina del lote | Es esquinero |

### 3.6 Favoritos y vistos recientemente

| Caso | Respuesta esperada |
|---|---|
| Clic en el corazón **sin sesión** | Se marca y queda guardado **en ese navegador** |
| Clic en el corazón **con sesión** | Se guarda en la cuenta al instante (se ve en cualquier dispositivo) y suma un favorito a las estadísticas del aviso |
| Ingresar teniendo favoritos guardados en el navegador | Se suman a la cuenta y se borra la lista del navegador (no se duplican) |
| Quitar un favorito | Desaparece de la lista al instante; resta del contador del aviso |
| La sesión expira mientras guarda | Sigue funcionando en modo navegador |
| Corazón del encabezado | Contador naranja con la cantidad y enlace a `/favoritos` |
| `/favoritos` (con o sin cuenta) y `/cuenta/favoritos` | Tarjetas de los guardados. Si alguno se vendió, reservó o despublicó, aparece con un velo "Vendido", "Reservado" o "Ya no disponible" (y sin enlace si ya no tiene ficha) |
| Sin favoritos | "Aún no guardas inmuebles" + botón "Ver terrenos" |
| Abrir fichas | Se guardan las últimas 12 en el navegador; `/favoritos` muestra hasta 6 en "Vistos recientemente" (sin repetir los favoritos) |

### 3.7 Comparador

| Caso | Respuesta esperada |
|---|---|
| Botón de comparar (tarjetas y ficha) | Agrega o quita el inmueble; activo se ve naranja. La lista vive en el navegador (no requiere cuenta) |
| Ya hay 4 y quiere agregar otro | "Puedes comparar hasta 4 inmuebles. Quita alguno primero." |
| Hay 1 o más elegidos | Barra flotante "N de 4 para comparar" con ✕ (vaciar) y "Comparar" (con 1 dice "Elige otro" y está deshabilitado). En celular se alinea a la izquierda para no tapar WhatsApp |
| "Comparar" | `/comparar?ids=…` con una tabla: precio, precio/m², superficie, área construida y ambientes (si alguno los tiene), frente × fondo, ubicación, uso, topografía, vía, servicios, vista al mar, urbanización cerrada, distancia a la playa, situación legal, predios, crédito directo con cuota, BIESS, banco, verificado y antigüedad |
| Mejor valor | Se pinta en naranja el menor precio, el menor precio/m² y la mayor superficie (solo si al menos dos tienen dato) |
| ✕ en una columna | Lo quita de la tabla y del comparador |
| Enlace compartido | Quien lo abre ve la misma comparación y su comparador se iguala a esos inmuebles |
| `/comparar` sin `ids` | Usa la lista del navegador; si está vacía, explica cómo usarlo |
| Ids inválidos o avisos no visibles | Se ignoran |

### 3.8 Denunciar un aviso

| Caso | Respuesta esperada |
|---|---|
| "Denunciar este aviso" | Diálogo con motivos: posible fraude, datos falsos, ya vendido, duplicado, precio incorrecto, contenido inapropiado, otro |
| Sin motivo | "Elige un motivo" |
| Motivo "Otro" sin detalle | "Cuéntanos qué pasa (mínimo 10 caracteres)" |
| Sin sesión | Pide correo ("Déjanos un correo para darte respuesta") |
| El anunciante denuncia su propio aviso | "No puedes denunciar tu propio aviso." |
| Repite la denuncia en menos de 24 h | "Ya recibimos tu denuncia sobre este aviso…" (no se duplica) |
| Envío correcto | "Gracias por avisarnos. Nuestro equipo revisará el aviso." y aparece en Admin → Moderación → Denuncias |

### 3.9 Alertas de búsqueda

| Caso | Respuesta esperada |
|---|---|
| "Crear alerta" en los resultados, sin sesión | Lleva a ingresar y vuelve a la misma búsqueda |
| "Crear alerta" con sesión | Diálogo con nombre (por defecto el título de la búsqueda) y frecuencia: **Al instante**, **Resumen diario**, **Resumen semanal** o **Solo guardar** |
| Guardar | "¡Alerta creada!" con enlace a "Ver mis alertas". Se guardan todos los filtros (sin página, orden ni vista) y solo avisa de lo publicado **desde ese momento** |
| Guardar otra vez la misma búsqueda | Actualiza el nombre y la frecuencia (no duplica) |
| Más de 20 alertas | "Puedes guardar hasta 20 búsquedas…" |
| Se publica por primera vez un aviso que coincide (alerta "Al instante") | Notificación "Nuevo aviso para «…»" (y correo si Resend está configurado), sin demorar la publicación. No avisa al propio anunciante |
| Resumen diario o semanal | La tarea diaria envía "N avisos nuevos para «…»" con hasta 6 avisos; si no hay nada nuevo no envía; no repite lo ya avisado |
| "Solo guardar" | Nunca avisa; sirve para volver a la búsqueda |

### 3.10 Perfiles públicos

| Caso | Respuesta esperada |
|---|---|
| `/anunciante/{id}` de un dueño, agente o inmobiliaria activo | Foto, nombre, tipo, "En Spropio desde…", biografía, WhatsApp y teléfono, y sus avisos **publicados** |
| `/anunciante/{id}` de un cliente, del staff, de un suspendido o con un id mal formado | 404 |
| `/inmobiliaria/{slug}` | Logo, descripción, contacto, sitio web, dirección y los avisos publicados de todo el equipo (máx. 48) |
| Inmobiliaria desactivada o inexistente | 404 |
| Sin avisos publicados | "No tiene avisos publicados en este momento." |

### 3.11 Página "Publica gratis" (`/publicar`)

Pasos, beneficios, **los 5 planes** (de la base de datos) y preguntas frecuentes de anunciantes.

| Caso | Respuesta esperada |
|---|---|
| "Publicar gratis" sin sesión | Pide ingresar y luego lleva al asistente (`/panel/avisos/nuevo`) |
| "Contratar" en un plan de pago | Abre WhatsApp de Spropio con "Quiero contratar el plan X" |
| "Ver planes" | Baja a la sección de planes (`#planes`) |

### 3.12 Encabezado, pie y elementos comunes

| Caso | Respuesta esperada |
|---|---|
| Sin sesión | El encabezado muestra "Ingresar" |
| Con sesión | Muestra el primer nombre y lleva a `/cuenta` |
| Pie de página | Teléfono, correo y redes salen de Configuración; una red vacía no muestra su ícono |
| Botón flotante de WhatsApp | Abre el WhatsApp de Spropio (Configuración) |
| Ruta inexistente | Página 404 de Spropio |
| Enlaces "Financiamiento", "Asesoría", "Términos", "Privacidad", blog, guías… | Aún llevan a "en construcción" o 404 (ver Limitaciones) |

---

## 4. Cuentas y acceso

### 4.1 Registro (`/registro`)

Campos: tipo de cuenta (**Busco**, **Vendo** o **Soy agente**), nombre y apellido, correo, celular, contraseña, términos (obligatorio) y novedades (opcional).

| Caso | Respuesta esperada |
|---|---|
| Nombre con menos de 3 caracteres | "Ingresa tu nombre y apellido" |
| Correo inválido, o rechazado por Supabase | "Correo no válido" / "Ese correo no es válido. Revisa que esté bien escrito." |
| Celular que no es 09XXXXXXXX (con o sin +593) | "Celular no válido (ej.: 0991234567)" |
| Contraseña corta o sin letras o sin números | "Mínimo 8 caracteres" / "Incluye al menos una letra" / "Incluye al menos un número" |
| Sin aceptar términos | "Debes aceptar los términos y la política de privacidad" |
| Correo ya registrado | "Ya existe una cuenta con ese correo. Ingresa o recupera tu contraseña." |
| Muchos intentos seguidos | "Demasiados intentos. Espera unos minutos y vuelve a intentarlo." |
| El servidor de correo no puede enviar a esa dirección | "Por ahora no podemos enviar el correo de confirmación a esa dirección. Escríbenos por WhatsApp." |
| Registro correcto | Pantalla "Revisa tu correo" con la dirección. Se crea el perfil con el rol elegido, el celular, la fecha de aceptación de términos y el consentimiento de novedades |
| Clic en el enlace del correo | Confirma la cuenta, inicia sesión y lleva a `/panel` (Vendo o Soy agente) o a `/cuenta` (Busco) |
| Enlace vencido o ya usado | `/ingresar` con "El enlace no es válido o ya venció. Ingresa o solicita uno nuevo." |
| Ya tiene sesión y abre `/registro` | Redirige a `/cuenta` |

### 4.2 Ingreso (`/ingresar`)

| Caso | Respuesta esperada |
|---|---|
| Correo o contraseña incorrectos | "Correo o contraseña incorrectos." (no revela cuál de los dos falló) |
| No confirmó el correo | "Aún no confirmas tu correo. Revisa tu bandeja de entrada (y la carpeta de spam)." |
| Cuenta suspendida | "Esta cuenta está suspendida…" y no se crea sesión |
| Viene de una ruta protegida (`?next=/panel/avisos`) | Al ingresar vuelve a esa ruta |
| `next` apunta a otro sitio (`?next=https://…` o `//…`) | Se ignora (protección contra redirecciones abiertas) |
| Ingreso correcto sin `next` | Staff → `/admin`. Dueño, agente o inmobiliaria → `/panel`. Cliente → `/cuenta` |
| Ya tiene sesión y abre `/ingresar` | Lo redirige igual que arriba |
| Ojo de la contraseña | Muestra u oculta lo escrito |

### 4.3 Recuperar contraseña (`/recuperar` → correo → `/nueva-clave`)

| Caso | Respuesta esperada |
|---|---|
| Pide el enlace con cualquier correo, exista o no | Siempre "Si {correo} tiene una cuenta, recibirás un enlace…" (no revela qué correos existen) |
| Abre el enlace del correo | Inicia sesión y lleva a `/nueva-clave` |
| Las contraseñas no coinciden | "Las contraseñas no coinciden" |
| Usa la misma contraseña anterior | "La nueva contraseña debe ser distinta de la anterior." |
| El enlace venció | "El enlace venció. Solicita uno nuevo desde «¿Olvidaste tu contraseña?»." |
| Cambio correcto | "Tu contraseña se actualizó." y el botón "Continuar" |

### 4.4 Mi cuenta (`/cuenta`)

Pestañas: **Mis datos**, **Favoritos**, **Alertas**, **Mis consultas** y **Notificaciones** (con contador de no leídas).

| Caso | Respuesta esperada |
|---|---|
| Mis datos | Tarjetas con la cantidad de favoritos, alertas y consultas enviadas; formulario de datos y cambio de contraseña |
| Editar nombre, celular o novedades | Se valida igual que en el registro; "Datos actualizados." |
| El correo | Se muestra pero no se puede cambiar ("escríbenos a soporte") |
| Botón naranja | Anunciante: "Mi panel de anunciante". Cliente: "Publicar un aviso". Staff: "Panel de administración" |
| "Salir" | Cierra la sesión y vuelve a la portada |
| Alertas | Cada alerta con "N nuevos" desde el último aviso, fecha de creación y del último aviso, "Ver resultados", cambio de frecuencia y borrar (con confirmación). Sin alertas: explicación y "Buscar terrenos" |
| Mis consultas | Las enviadas con sesión **y** las enviadas antes con el mismo correo: foto, aviso, precio, fecha y mensaje; "(ya no disponible)" si el aviso dejó de publicarse |
| Notificaciones | Avisos de las alertas y otros mensajes; no leídas resaltadas; "Marcar todo como leído" |

---

## 5. Panel del anunciante (`/panel`)

### 5.1 Activar la cuenta de anunciante

| Caso | Respuesta esperada |
|---|---|
| Un **cliente** abre `/panel` | Pantalla "Publica en Spropio" con dos opciones: "Soy dueño" o "Soy agente o corredor" |
| Elige una opción | Su rol cambia a Dueño directo o Agente y entra directo al asistente de publicación |
| Un asesor de Spropio abre `/panel` | Ve la misma pantalla, pero elegir no cambia su rol (el staff no publica como anunciante) |
| Dueño, agente, inmobiliaria, admin o superadmin | Entran al panel. El menú "Equipo" solo aparece a las inmobiliarias |

### 5.2 Resumen (`/panel`)

| Elemento | Qué muestra |
|---|---|
| Tarjetas | Vistas, contactos (formulario + WhatsApp + teléfono), clics de WhatsApp y consultas de los últimos 30 días |
| Vistas por día | Columnas de los últimos 30 días; al pasar el mouse se ve la fecha y el valor |
| Tu plan | Medidores de avisos activos y destacados (naranja normal, ámbar ≥ 80 %, rojo al llegar al límite) |
| Rendimiento por aviso | Vistas, contactos y **tasa** (contactos ÷ vistas) de los avisos publicados, reservados o pausados |
| Novedades | Últimas 5 notificaciones, con un punto naranja si no se han leído |
| Sin avisos | Bloque "Publica tu primer aviso en minutos" |

En una inmobiliaria, el dueño y los administradores ven las cifras de todo el equipo.

### 5.3 Asistente de publicación (`/panel/avisos/nuevo`)

Siete pasos: **1 Tipo**, **2 Ubicación**, **3 Características**, **4 Precio**, **5 Descripción**, **6 Fotos**, **7 Publicar**.

| Caso | Respuesta esperada |
|---|---|
| "Siguiente" con obligatorios vacíos | No avanza y muestra "Completa: provincia, cantón." (u otros: superficie, precio, título, descripción). El mensaje desaparece al escribir |
| Elegir la provincia | Carga los cantones y centra el mapa en la provincia |
| Elegir el cantón | Carga parroquias y sectores y centra el mapa en el cantón |
| Clic en el mapa | Pone el pin; se puede arrastrar; "Quitar punto" lo elimina |
| Tipo Terreno o Quinta | Pide superficie del terreno, frente, fondo, uso de suelo, topografía y vía de acceso |
| Tipo Casa o Departamento | Pide área construida, habitaciones, baños, parqueaderos, pisos, año y amoblado |
| Atributos propios del tipo | Aparecen solos (p. ej. COS/CUS en terrenos, piscina en casas) |
| Marcar "Crédito directo" | Pide entrada mínima (%), plazo (meses) e interés anual (0 = sin intereses) |
| Paso 5: "Guardar y subir fotos" | Valida todo en el servidor. Si hay errores, salta al paso del primer error y lo enfoca. Si está bien, crea el aviso como **Borrador** y abre el paso 6 |
| Pasos 6 y 7 antes de guardar | Aparecen con candado (necesitan que el aviso exista) |
| Más de 20 borradores | "Tienes demasiados borradores. Elimina o publica alguno antes de crear otro." |
| Ya llenó el cupo de avisos activos | Aviso ámbar arriba: puede preparar el borrador pero no enviarlo |
| Celular | Barras de progreso y "Paso N de 7: Nombre"; la barra Atrás/Siguiente queda fija abajo |

**Validaciones del servidor** (las mismas en el panel del anunciante y en el admin):

| Campo | Regla y mensaje |
|---|---|
| Título | 10–120 caracteres ("Mínimo 10 caracteres") |
| Descripción | 30–6000 caracteres ("Describe el inmueble (mínimo 30 caracteres)") |
| Precio | Mayor que 0 ("Ingresa el precio"); acepta coma o punto decimal |
| Superficie | Terreno o quinta: "Indica la superficie del terreno". Otros: "Indica el área de construcción" (vale el área del terreno si no hay construida) |
| Números | No negativos ("No puede ser negativo"); enteros donde corresponde ("Debe ser un número entero") |
| Año de construcción | Entre 1800 y el año actual + 5 ("Año no válido") |
| Ubicación | El cantón debe ser de la provincia, y la parroquia y el sector del cantón (mensajes específicos) |
| Coordenadas | Dentro del Ecuador, incluido Galápagos ("Fuera del Ecuador") |
| Crédito directo | Si está marcado, requiere entrada y plazo ("Indica entrada mínima y plazo del crédito directo") |
| Video y tour 360° | URL válida ("URL no válida") |
| Datos según el tipo | Al cambiar a terreno se borran habitaciones, baños, etc.; las opciones de selección solo aceptan los valores permitidos |

### 5.4 Fotos (paso 6 del asistente y ficha del admin)

| Caso | Respuesta esperada |
|---|---|
| Arrastrar o elegir fotos JPG, PNG o WebP | Se orientan según la cámara, se reducen a 2048 px como máximo, se convierten a WebP (~85 %) y se suben de 3 en 3 con su estado (procesando, subiendo, listo) |
| "Agregar marca de agua de Spropio" (activado por defecto) | Logo blanco centrado abajo, semitransparente |
| La primera foto de un aviso sin fotos | Queda como **portada** |
| Arrastrar una foto o usar las flechas | Cambia el orden (se guarda solo) |
| Estrella | Pasa a ser la portada |
| Papelera | Pide confirmación y borra la foto de la base y de Storage. Si era la portada, la siguiente pasa a serlo |
| Supera las fotos del plan (Gratis 10, Básico 20, Destacado 30, Premium 40, Proyectos 50; admin 40) | En el navegador: "Máximo N fotos por aviso (te quedan X)". En el servidor: "Tu plan X permite hasta N fotos por aviso." y se borran los archivos ya subidos |
| Archivo HEIC u otro que el navegador no lee | Esa foto queda en "error"; las demás siguen |
| Alguien intenta subir a un aviso que no es suyo | Storage lo rechaza (políticas por rol) |

### 5.5 Revisar y publicar (paso 7)

| Caso | Respuesta esperada |
|---|---|
| Lista de comprobación | ✅/⚠️: al menos 1 foto (**obligatorio**), 8 fotos o más, ubicación marcada, descripción de 200 caracteres o más (recomendados) |
| Sin fotos | El botón "Enviar a revisión" queda deshabilitado; si se fuerza: "Sube al menos una foto antes de enviar el aviso." |
| Enviar con la moderación activa | "¡Listo! Enviamos tu aviso a revisión. Te avisaremos cuando esté publicado." y estado En revisión |
| Enviar con la moderación desactivada (Configuración) | "¡Tu aviso ya está publicado!" |
| Enviar sin cupo | "Tu plan Gratis permite 1 aviso activo. Pausa otro aviso o mejora tu plan." |
| Aviso rechazado | Muestra "Necesita cambios: {motivo}" arriba; puede corregir y reenviar |
| "Guardar como borrador" | Guarda sin enviar |
| Aviso ya Publicado o En revisión | Solo aparece "Guardar cambios" |
| Editar un aviso **publicado** cambiando título, descripción, tipo o cantón (moderación activa) | "Cambios guardados. Como modificaste datos principales, el aviso vuelve a revisión." |
| Editar solo el precio, las fotos, los servicios u otros datos de un aviso publicado | Sigue publicado: "Cambios guardados." |

### 5.6 Mis avisos (`/panel/avisos`)

Pestañas por estado con contador. Cada aviso muestra foto, estado, código, precio, tipo, zona, vistas, consultas,
fecha de vencimiento, el motivo de rechazo (si lo hay) y, para borradores, "Terminar y enviar".

| Acción (menú ⋯) | Disponible en | Respuesta esperada |
|---|---|---|
| Editar | Todos | Abre el asistente con todos los pasos accesibles y "Guardar" en cada paso |
| Ver en el sitio | Publicado, Reservado, Vendido, Alquilado | Abre la ficha pública |
| Destacar / Quitar destacado | Publicado | Usa un cupo de destacado del plan. Sin cupo: "Tu plan Gratis no incluye avisos destacados." o "Ya usaste tus N cupos de destacado." |
| Marcar reservado | Publicado | Estado Reservado |
| Pausar | Publicado, Reservado | Deja de verse y libera cupo; se quita el destacado |
| Volver a publicar | Pausado, Reservado | Vuelve a Publicado si hay cupo (si no, el mensaje de cupo) |
| Renovar | Vencido | Pasa a revisión (o a Publicado si no hay moderación) con nueva fecha de vencimiento; revisa el cupo |
| Marcar vendido / alquilado | Publicado, Reservado, Pausado | Según la operación del aviso; guarda la fecha |
| Eliminar | Todos | Pide confirmación; borra el aviso, sus fotos de Storage y sus estadísticas. "Aviso eliminado." |
| Cambio no permitido (p. ej. de Borrador a Vendido) | — | "Ese cambio de estado no está permitido." |
| Error en una acción | — | Mensaje rojo junto al menú |

### 5.7 Planes y cupos

| Plan | Precio/mes (+IVA) | Avisos activos | Fotos por aviso | Destacados | Súper destacados | Días publicado | Miembros |
|---|---|---|---|---|---|---|---|
| Gratis | $0 | 1 | 10 | 0 | 0 | 60 | 1 |
| Básico (agentes) | $19,99 | 15 | 20 | 1 | 0 | 90 | 1 |
| Destacado (agentes) | $39,99 | 40 | 30 | 5 | 1 | 90 | 1 |
| Premium (inmobiliarias) | $99 | 150 | 40 | 15 | 5 | 120 | 10 |
| Proyectos (promotoras) | $149 | 300 | 50 | 10 | 5 | 180 | 20 |

| Caso | Respuesta esperada |
|---|---|
| Sin suscripción activa | Se aplica el plan Gratis |
| Suscripción activa propia o de su inmobiliaria | Se aplica ese plan; si es de la inmobiliaria, el cupo es de toda la empresa |
| `/panel/plan` | Medidores de uso y los 5 planes; el actual dice "Tu plan actual" |
| "Contratar" | WhatsApp a Spropio. El equipo lo activa en Admin → Usuarios → Plan (ver 6.5) |
| Suscripción vencida | La tarea diaria la marca Vencida y vuelve a aplicar el plan Gratis |
| El staff (admin/superadmin) | No tiene límites de cupo ni de fotos |

### 5.8 Consultas (`/panel/consultas`)

| Caso | Respuesta esperada |
|---|---|
| Lista | Consultas de sus avisos (o de todo el equipo para el dueño o administrador de una inmobiliaria), con pestañas por estado |
| Botón verde | WhatsApp con "Hola {nombre}, te escribo por tu consulta en Spropio sobre SP-…" |
| Botón de teléfono | Llama (`tel:`) |
| "Seguimiento" | Abre la ficha: estado, notas, llamadas y visitas (igual que el CRM del admin, ver 6.4) |
| Consulta de otro anunciante (cambiando el id en la URL) | 404 |
| Sin consultas | "Aún no recibes consultas. Los avisos con buenas fotos y precio claro reciben más." |
| Registrar una llamada, WhatsApp o correo | Si el lead estaba en "Nuevo", pasa a "Contactado" |
| El menú "Consultas" | Lleva un contador naranja con las consultas en estado Nuevo |

### 5.9 Notificaciones (`/panel/notificaciones`)

| Evento | Notificación que recibe el anunciante |
|---|---|
| Moderación aprueba su aviso | "Tu aviso SP-… está publicado" |
| Moderación rechaza su aviso | "Tu aviso SP-… necesita cambios" + motivo |
| Moderación o una denuncia pausa su aviso | "Tu aviso SP-… fue pausado" |
| Llega una consulta por formulario | "Nueva consulta de {nombre}" (+ "quiere agendar una visita" si aplica) |
| El admin le activa un plan | "Tu plan ahora es {plan}" |
| Su aviso vence en 3 días / venció | "Tu aviso SP-… vence en 3 días" / "Tu aviso SP-… venció" |
| Lo suman a una inmobiliaria | "Te sumaron a una inmobiliaria" |

Si Resend está configurado, la nueva consulta y los cambios de moderación también llegan por correo. Las no leídas se resaltan en naranja; el menú muestra cuántas hay. "Marcar todo como leído" las limpia. Cada notificación lleva a la pantalla correspondiente.

### 5.10 Perfil público, inmobiliaria y equipo

| Caso | Respuesta esperada |
|---|---|
| Subir foto o logo | Se reduce a 600 px, se sube a Storage y se guarda al pulsar "Guardar" |
| Teléfono no válido | "Teléfono no válido (ej.: 0991234567)" |
| WhatsApp vacío | Se usa el teléfono |
| Guardar el perfil | "Perfil actualizado."; se ve en `/anunciante/{id}` |
| "Ver mi página" | Abre la página pública (de la inmobiliaria si pertenece a una) |
| Un dueño directo | No ve el formulario de inmobiliaria |
| Un agente o inmobiliaria sin empresa | "¿Tienes una inmobiliaria?" con el formulario para crearla |
| RUC inválido (no son 13 dígitos, no termina en 001 o la provincia no es válida) | "RUC no válido (13 dígitos, termina en 001)" |
| RUC ya registrado | "Ya existe una inmobiliaria con ese RUC. Pide a su administrador que te agregue al equipo." |
| Crear la inmobiliaria | "¡Inmobiliaria creada!…"; el usuario pasa a rol Inmobiliaria y queda como **dueño**; sus avisos pasan a la empresa |
| Un agente del equipo (no administrador) | Ve "Eres parte del equipo de {inmobiliaria}" sin poder editarla |
| Equipo: agregar por correo un usuario existente sin empresa | Pasa a ser agente del equipo (un cliente pasa a rol Agente), sus avisos pasan a la empresa y recibe una notificación |
| El correo no tiene cuenta | "Esa persona aún no tiene cuenta en Spropio. Pídele que se registre como agente." |
| Ya es del equipo / es de otra inmobiliaria / es personal de Spropio | "Ya es parte de tu equipo." / "Esa persona ya pertenece a otra inmobiliaria." / "No se puede agregar a personal de Spropio." |
| Supera los miembros del plan | "Tu plan X permite hasta N miembros." |
| Cambiar los permisos de un miembro (Agente ↔ Administrador) | Solo lo puede hacer el **dueño** |
| Quitar a un miembro | Pide confirmación; sus avisos se quedan en la inmobiliaria. No se puede quitar al dueño ni a uno mismo |
| Un agente intenta abrir `/panel/equipo` | 404 |

---

## 6. Panel de administración (`/admin`)

### 6.1 Dashboard

| Elemento | Qué muestra |
|---|---|
| Tarjetas | Avisos publicados, por revisar, leads de hoy, leads de 7 días (con la diferencia frente a los 7 anteriores), usuarios nuevos, vistas y contactos de 30 días |
| Gráficos | Leads por día (30 días) y por origen |
| Listas | Últimos leads y los 5 avisos más vistos |
| Asesor | Solo ve sus leads (sin las cifras de avisos ni usuarios) |
| Contadores del menú | Moderación = avisos por revisar + denuncias pendientes; Leads = leads en "Nuevo" |

### 6.2 Propiedades

| Caso | Respuesta esperada |
|---|---|
| Pestañas por estado | Contador por estado; "En revisión" siempre visible |
| Buscar | Por título, código (`SP-000123`, `sp123` o `123`) o correo del anunciante |
| Filtros | Tipo, provincia y solo destacados; 20 por página |
| "Nuevo inmueble" | Formulario completo en una página: los mismos campos que el anunciante + estado, visibilidad (normal, destacado, súper destacado y "hasta"), fecha de vencimiento, Spropio Verificado, fijar en la portada, anunciante (por correo), inmobiliaria y SEO. Al crear abre la ficha para subir fotos |
| Correo de anunciante inexistente | "No existe un usuario con ese correo" |
| Menú ⋯ | Editar, ver en el sitio, publicar, pausar, rechazar (en revisión, con motivo obligatorio), destacar o quitar, verificar o quitar, eliminar (con confirmación; borra las fotos de Storage y conserva los leads sin el aviso) |
| Al publicar, rechazar o pausar | El anunciante recibe la notificación (5.9) |
| Ficha | Vistas y leads (enlace al CRM filtrado por el aviso), fotos (5.4) y formulario |

### 6.3 Moderación

| Caso | Respuesta esperada |
|---|---|
| Cola | Avisos En revisión, primero los más antiguos, con fotos, datos, anunciante y **señales**: "Solo N fotos" (menos de 3), "Sin ubicación en el mapa", "Descripción muy corta" (menos de 120 caracteres), "Anunciante nuevo" |
| "Aprobar" | Pasa a Publicado, asigna el vencimiento y notifica al anunciante |
| "Rechazar" | Pide el motivo (obligatorio) y notifica al anunciante con él |
| Lápiz | Abre la ficha para corregir antes de aprobar |
| Cola vacía | "No hay avisos pendientes. ¡Todo al día!" |
| Denuncias pendientes | Motivo, aviso, detalle, quién denunció |
| "Descartar" | La denuncia queda cerrada como descartada |
| "Pausar aviso" | Pide una nota, pausa el aviso, cierra la denuncia y notifica al anunciante |

### 6.4 Leads (CRM)

| Caso | Respuesta esperada |
|---|---|
| Kanban | 6 columnas: Nuevo, Contactado, Visita agendada, Negociación, Cerrado ganado, Cerrado perdido |
| Arrastrar una tarjeta | Cambia el estado al instante y registra "Estado anterior → nuevo" en la actividad |
| Sin mouse o en celular | Selector de estado en cada tarjeta |
| Pasar a "Cerrado perdido" | Pide el motivo (obligatorio) |
| Filtros | Nombre, correo o teléfono; origen; asesor ("Sin asignar" incluido); aviso (`?inmueble=`) |
| "Exportar CSV" | Descarga `leads-spropio-AAAA-MM-DD.csv` (separado por `;`, se abre bien en Excel en español) con los filtros aplicados. Un asesor solo exporta los suyos. Los valores que empiezan con `=`, `+`, `-` o `@` se neutralizan para que Excel no los tome como fórmulas |
| "Nuevo lead" | Registro manual (llamada, feria, referido…): requiere nombre y teléfono o correo; el código de aviso es opcional ("No existe el aviso SP-…" si no existe). Un asesor lo crea asignado a sí mismo |
| Ficha | WhatsApp con saludo, llamar, correo, datos del aviso, proyecto, lote y anunciante, mensaje, campaña |
| Asignar asesor | Solo admin y superadmin; solo a personal de Spropio; queda en la actividad |
| Actividad (nota, llamada, WhatsApp, correo) | Se añade a la línea de tiempo; registrar un contacto saca al lead de "Nuevo" |
| Agendar visita | Fecha (no en el pasado: "La fecha ya pasó."), hora y duración; si el lead estaba en Nuevo o Contactado pasa a "Visita agendada" |
| Estado de una visita | Programada, Confirmada, Realizada, Cancelada, No asistió |

### 6.5 Usuarios

| Caso | Respuesta esperada |
|---|---|
| Lista | Nombre, verificado, suspendido, correo, teléfono, rol, inmobiliaria, **plan vigente** y fecha de fin, avisos, fecha de registro |
| Filtros | Texto, rol (con contador) y suspendidos |
| Cambiar rol | Solo superadmin. Dar Superadmin, Admin o Asesor pide confirmación. No puede cambiar su propio rol ("No puedes cambiar tu propio rol.") |
| Verificar | Marca el sello de anunciante verificado |
| Suspender | Pide confirmación; pausa sus avisos publicados. Un admin no puede suspender al staff ("Solo el superadministrador puede suspender a personal de Spropio."); nadie puede suspenderse a sí mismo |
| Reactivar | Vuelve a estar activo (sus avisos quedan pausados para que él los reactive) |
| **Plan** (solo anunciantes) | Elegir el plan y la duración (1, 3, 6 o 12 meses) → "Activar plan". Cancela la suscripción vigente; si el usuario es dueño de una inmobiliaria, el plan queda a nombre de la empresa. Elegir "Gratis" solo cancela. Notifica al usuario |

### 6.6 Configuración (solo superadmin)

| Campo | Validación | Dónde se usa |
|---|---|---|
| WhatsApp | Formato `5939XXXXXXXX` | Botón flotante, avisos sin contacto, proyectos, botones "Contratar" |
| Teléfono | 7–25 caracteres | Pie de página y proyectos |
| Correo | Correo válido | Pie de página |
| Facebook, Instagram, TikTok | Vacío o `https://…` | Íconos del pie (si está vacío no se muestra) |
| Duración de un aviso | 7–365 días | Vencimiento al publicar desde el admin |
| Revisar avisos antes de publicarlos | Sí / no | Si está apagado, lo que envía el anunciante se publica directo |
| Tasas de banca privada y BIESS | 0–30 % | Calculadora de la ficha |

Al guardar, "Configuración guardada. El sitio ya muestra los datos nuevos." y el sitio se actualiza al momento.

### 6.7 Auditoría (solo superadmin)

Registro de cada acción: fecha, usuario, acción (`property.status`, `lead.assign`, `user.role`, `listing.submit`,
`agency.create`, `settings.update`…) y detalle. Se filtra por Inmuebles, Leads, Usuarios, Denuncias o Configuración;
las acciones sobre inmuebles y leads enlazan a su ficha. 50 por página.

---

## 7. Procesos automáticos

| Proceso | Cuándo | Qué hace |
|---|---|---|
| Perfil al registrarse | Al crearse el usuario en Supabase Auth | Crea el perfil (rol Cliente) con nombre y correo |
| Cambio de correo en Auth | Al confirmarlo | Actualiza el correo del perfil |
| Punto geográfico | Al guardar latitud y longitud | Mantiene el punto PostGIS para búsquedas por distancia |
| Precio por m² | Al guardar precio o superficie | Precio ÷ área construida (o del terreno si no hay construida) |
| Estadísticas diarias | Vistas, contactos, WhatsApp, teléfono | Suma por aviso y día (hora de Ecuador) y los totales del aviso |
| **Tarea diaria** (`/api/cron/vencimientos`) | Todos los días 11:00 UTC (6:00 en Ecuador) con Vercel Cron | Vence los avisos publicados con fecha pasada (y quita su destacado), avisa 3 días antes, quita destacados con "hasta" vencido, marca vencidas las suscripciones y envía los **resúmenes diarios y semanales de alertas**. Sin el secreto (`CRON_SECRET`) responde 401 |
| Alertas al instante | Cuando un aviso se publica por primera vez (aprobación, alta del admin o envío sin moderación) | Revisa las alertas "Al instante" y avisa a quienes coincidan, después de responder |
| **Correos** (Resend) | Si `RESEND_API_KEY` está configurada | Además de la notificación en la app, se envía correo con la plantilla de Spropio: nueva consulta y aviso aprobado/rechazado/pausado (al anunciante) y alertas (al cliente). Sin la clave, solo notificaciones en la app |
| Actualización de páginas | Al guardar en los paneles | Portada, ficha, perfiles y panel se refrescan al momento; si no, portada cada 5 min, ficha cada 60 s, perfiles cada 5 min y `/publicar` cada 10 min |

---

## 8. Seguridad y validaciones generales

| Tema | Comportamiento |
|---|---|
| Base de datos | RLS activo en todas las tablas y sin políticas: la API pública de Supabase no puede leerlas. La app accede solo desde el servidor |
| Permisos | Cada página y cada acción del servidor vuelven a comprobar la sesión y el rol (no basta con ocultar botones) |
| Fotos | Las políticas de Storage solo dejan escribir en `properties/<id>` al staff, al dueño del aviso o al administrador de su inmobiliaria; en `profiles/<uid>` al propio usuario y en `agencies/<id>` a sus administradores |
| Redirecciones | `?next=` solo acepta rutas internas |
| Enumeración de cuentas | La recuperación de contraseña responde igual exista o no la cuenta |
| Spam | Campo trampa (honeypot) en los formularios de contacto y de denuncia; las denuncias se limitan a una por persona y aviso cada 24 h |
| Errores | En producción los mensajes para el usuario se devuelven como dato, así que siempre se ven en español y claros |
| Auditoría | Todas las acciones del panel quedan registradas |
| LOPDP | Consentimiento obligatorio en el registro y en los formularios de contacto; consentimiento de novedades por separado |

---

## 9. Limitaciones conocidas (pendiente)

| Pendiente | Cómo se comporta hoy | Fase |
|---|---|---|
| Correos (consultas, moderación, alertas) | Programados, pero solo se envían al configurar `RESEND_API_KEY`; mientras tanto, notificaciones en la app | Producción (Resend) |
| Alertas por WhatsApp | Solo correo y notificación en la app | 9 |
| Confirmación de cuenta a cualquier correo | El servidor de correo por defecto de Supabase solo envía al equipo del proyecto y ~2 correos por hora | Producción (SMTP propio) |
| Pagos con tarjeta y facturación SRI | Los planes se activan a mano desde Admin → Usuarios | 7 |
| Alta y edición de proyectos y lotes desde el panel | Los proyectos existen como datos demo; no hay pantalla para crearlos | 6 |
| Verificación de documentos (sello Verificado por solicitud) | El sello lo pone el admin a mano | 9 |
| Páginas Financiamiento, Asesoría, Términos, Privacidad, Blog, Guías, Precio del m² | "En construcción" o 404 | 8 |
| Límite de envíos por IP en formularios y en `/api/track` | Solo honeypot | Producción |
| Datos de contacto reales | WhatsApp `593990000000` de prueba hasta editarlos en Configuración | Producción |

---

## 10. Lista de pruebas rápidas

Recorrido mínimo para comprobar que todo funciona después de un cambio o un despliegue:

1. **Portada:** carga con destacados y proyectos; buscar "Terrenos en Manabí" lleva a resultados.
2. **Búsqueda:** aplicar precio y "Agua potable" filtra; cambiar a mapa muestra precios; `/venta/oficinas` da 404.
3. **Ficha:** abre la galería, la calculadora recalcula, "Ver teléfono" muestra el número.
4. **Contacto:** enviar vacío muestra los errores sin borrar lo escrito; un envío válido muestra "¡Mensaje enviado!".
5. **Registro:** con una contraseña sin números muestra el error; un registro válido muestra "Revisa tu correo".
6. **Ingreso:** con una clave errónea muestra "Correo o contraseña incorrectos."; `/admin` sin sesión pide ingresar.
7. **Anunciante:** un cliente elige "Soy dueño" → completa los 7 pasos → sube una foto → "Enviar a revisión".
8. **Cupo:** con el plan Gratis, el segundo aviso muestra el aviso de cupo lleno.
9. **Moderación:** el admin aprueba → el anunciante ve "Tu aviso SP-… está publicado" → la ficha pública abre.
10. **Consulta:** desde la ficha pública → aparece en Panel → Consultas con notificación; cambiar el estado y añadir una nota.
11. **Acciones:** destacar con el plan Gratis muestra el error del plan; pausar oculta el aviso; volver a publicar lo muestra.
12. **Plan:** Admin → Usuarios → Plan "Destacado" → el anunciante ya puede destacar.
13. **CRM:** arrastrar un lead entre columnas; "Cerrado perdido" pide el motivo; exportar el CSV.
14. **Configuración:** cambiar el WhatsApp → el botón flotante usa el nuevo número.
15. **Vencimientos:** `curl -H "Authorization: Bearer $CRON_SECRET" /api/cron/vencimientos` responde con los conteos; sin la cabecera, 401.
16. **Favoritos:** guardar uno sin sesión → ingresar → aparece en `/cuenta/favoritos` y el contador del encabezado se mantiene.
17. **Comparador:** elegir 3 inmuebles → "Comparar" → la tabla marca en naranja el menor precio por m².
18. **Alerta:** en `/venta/terrenos/manabi` "Crear alerta" al instante → el admin aprueba un terreno en Manabí → el cliente ve "Nuevo aviso para «…»" en Notificaciones.
19. **Denuncia:** "Denunciar este aviso" → aparece en Admin → Moderación → Denuncias.
