# 🌐 `espadaworks-web` — Documento de Requisitos de Producto (PRD)

> **Especificación viva de la web pública de EspadaWorks (`espadaworks.com`), el panel privado de `EspadaWorks Brain` (`/brain`) y el portal de clientes gestionados (`/portal`, `/preview/[token]`).**
> **Versión:** 2.9 (Producción 24/7 + Capa 6 Cerebro Vivo + **Pestañas Skills Declarativas `brain_skills` y Cliente MCP Dinámico `brain_mcp_servers`** + Buzones IMAP Multi-Cuenta `0–100` + Instagram Híbrido Vía A/B + Tarjeta espejo Ricky + Golden Evals Jaccard + 9 Tiers `C/B/A/S` + Backup/Restore 3-2-1) · **Repositorio:** `isakespadaLabs/espadaworks-web` (carpeta local `labs-web`)

---

## 1. Visión del Producto

`espadaworks-web` es la interfaz web unificada de **EspadaWorks**, estructurada en **3 zonas con fronteras de acceso estrictas**:

1. **Cara Pública (`/` y `/preview/[token]`):**
   - Escaparate comercial de **EspadaWorks** (con emblema oficial `EspadaWorksLogo.tsx` en modo día/noche).
   - Servicio principal inicial: contratación gestionada de **Venom** (`la-churreria`, previa conversación y aprobación manual del owner) y presentaciones compartibles sin login `/preview/[token]`.
   - Espacio para presentar otros servicios y futuros productos nacidos del laboratorio.
2. **Panel Privado de `EspadaWorks Brain` (`/brain/*` — solo Owner):**
   - Centro de mando personal del Cerebro Vivo 24/7, diseñado para operar desde escritorio o móvil sin necesidad de abrir el PC/IDE.
   - Permite gestionar la **Memoria Viva** (Activos, bloques `[AUTO-GIT]`, Working Memory, Memoria Episódica y lecciones aprendidas), monitorizar la salud y cola del motor, lanzar y revisar análisis de enlaces (`/brain/inbox`), consultar briefings del radar (`/brain/radar`), operar Pre-venta IA (`/brain/presales`), y conversar / aprobar acciones dinámicas en `/brain/assistant`.
3. **Portal Hub de Clientes (`/portal` — Capa 4, multi-tenant aislado) y Futuro Modo Cliente (`BRAIN_EDITION=client`):**
   - En la instancia **Padre (`espadaworks.com`)**, `/portal` muestra a cada cliente aprobado únicamente sus servicios contratados, propuestas/maquetas publicadas y accesos directos a su **Brain dedicado** y al **"Cristal del Taller" 3D** de Venom (modo monitor en vivo).
   - En cada **instancia cliente** (ej. `brain.gordite.com`), `espadaworks-web` en **Modo Cliente** es la **única interfaz web del cliente** (Chat, único Backlog unificando reportes de usuarios de su app + negocio, Skills, MCPs y Buzones), eliminando la necesidad de incrustar un panel HQ separado dentro de la app del cliente y dejando su BD 100 % limpia. Ver mapa completo en `../labs-brain/.agents/context/architecture/06-brain-venom-and-client-model.md`.

---

## 2. Mapa de Capas en `labs-web`

| Capa | Nombre | Qué entrega en `labs-web` | Estado |
| :--- | :--- | :--- | :--- |
| **Capa 1** | **Cimientos, Memoria Viva y Shell** | Base Next.js desplegable en Vercel, landing pública v0 sobria de marca, `/login` privado, protección SSR de `/brain/*`, dashboard de salud del motor, visor de `brain_jobs` y gestor CRUD de **Activos y Bloques de Contexto Vivo** (con Modo Noche + Modo Día). | ✅ Completada y verificada E2E en `labs-dev` |
| **Capa 2** | **Analizador Bajo Demanda (`/brain/inbox`)** | Bandeja `/brain/inbox` y detalle `/brain/inbox/[id]` para enviar URLs (GitHub completo, YouTube, TikTok, web, PDF), filtrar veredictos, ver semáforo de extracción + Abogado del Diablo + **tarjeta espejo `AnalysisAlterEgoCard` (`🧪 Ricky · ¿Y si...?`)**, **botón `Reanalizar` in-place en vivo**, control **`GoldenEvalControl`**, toggle **`Pasar / Quitar del Backlog`** y feedback en 1 clic (`👍 Acertado`, `✏️ Corregir` con `AnalysisCorrectionForm` + chips dinámicos de activos). | ✅ Producción 24/7 (`espadaworks.com`) |
| **Capa 3** | **Radar Autónomo y Buzones IMAP (`/brain/radar`)** | Vista de briefing diario (`08:30` España con aviso de horario silencioso `20:30–08:30`), feed de señal filtrada (`RadarItemCard.tsx`, ocultando ruido por defecto), fechas de publicación/detección, chapa `Profundizado` con puntuación sincronizada, promoción 1 clic a `/brain/inbox`, **botón `Reanalizar` por tarjeta**, gestión CRUD de fuentes RSS/GitHub (11 fuentes), **pestaña autoservicio de Buzones IMAP (`RadarMailboxesCard.tsx`, `RadarMailboxForm.tsx`)** con presets y URLs directas de Contraseña de Aplicación, prueba de conexión, resumen privado traducido a español llano, insignias de importancia **`0–100`** y botón 1 clic **`Al Backlog`** (`P10–P100`), más auto-refresco en vivo. | ✅ Producción 24/7 (`espadaworks.com`) |
| **Capa 3.5** | **Backlog de Decisiones (`/brain/backlog`)** | Bandeja con 5 pestañas de estado, filtro por activo, creación manual, descarte con checkbox opcional para guardar regla en `brain_lessons`, editor/generador de **Comanda Venom (0 €)** con copia en 1 clic + `pr_url`, y botones **`Pasar a Backlog`** en `/brain/radar` y `/brain/inbox/[id]`. | ✅ Completada y verificada E2E en `labs-dev` |
| **Capa 3.6** | **Repos Git en Activos (`[AUTO-GIT]`)** | Tarjeta `AssetReposCard` en `/brain/assets/[slug]` para vincular repositorios Git (`repo_refs`: etiqueta, URL, rama, `local_path` opcional) + botón **Sincronizar Git (0 €)** refrescando en vivo el bloque `[AUTO-GIT]` del Context Pack + corrección global de `DELETE` sin `Content-Type: application/json`. | ✅ Completada y verificada E2E en `labs-dev` |
| **Capa 4** | **Escaparate Comercial y Hub de Clientes (`/`, `/login`, `/brain/clients`, `/portal`)** | Web comercial de Isakespada Labs (Venom gestionado + sección extensible de Productos/Casos del Laboratorio), registro/login cliente con rol `client` automático, solicitud autenticada con correo bloqueado al JWT (anti-spam + aviso Telegram), gestor Owner `/brain/clients` con conversión en 1 clic (`Activar como Cliente`), y Hub `/portal` multi-tenant con `Mis solicitudes` y enlace `control_panel_url` hacia Venom HQ (sin duplicar PRD ni backlog cliente en Labs). | ✅ Completada y verificada E2E en `labs-dev` |
| **Capa 4.5** | **Pre-venta IA (`/brain/presales` + `/portal` + STOP + Tiers)** | Brief opcional `.md`/`.txt`, estudio `/brain/presales` (selector **`Tier C / B / A`** vía `PresalesTierSelector.tsx` + badge de Tier + hueco reservado `Tier S · Venom`, estimador editable con rango privado/opt-in, generador de maqueta visual libre + hotfixes en modo asíncrono `202` inmune a Cloudflare 100 s, `ActiveTaskBanner.tsx` con botón rojo **Detener proceso** real + recuperación tras `F5`, visor sandboxed Escritorio/Móvil/Ampliar) y publicación controlada en `/portal`. | ✅ Producción 24/7 (`espadaworks.com`) |
| **Capa 4.6** | **Rediseño desde URL + Prospección Instagram Híbrida + `/preview/[token]`** | Pestañas **Web** (`PresalesUrlForm.tsx`) e **Instagram** (`PresalesInstagramForm.tsx`: Vía A 1–3 capturas Vision `0 €` con `Ctrl+V`/compresión Canvas + Vía B `@usuario` vía Apify con estado en vivo), tarjeta Owner **`PresalesInstagramDmBox.tsx`** (copia en 1 clic del DM con link `/preview/[token]` inyectado), barra `PresalesShareBar`, vista pública `/preview/[token]` (`PublicPreviewPage`) y guarda `__labsNavGuard` en `MockupPreviewFrame`. | ✅ Producción 24/7 (`espadaworks.com`) |
| **Capa 5a** | **Voz y Asistente (`/brain/assistant`)** | Historial persistente de conversaciones de Telegram Voz y chat directo en web, selector de 7 voces neuronales en español + velocidad + botón **Probar voz**, y control del modo de audio (`auto` / `always` / `never`). | ✅ Producción 24/7 (`espadaworks.com`) |
| **Capa 6** | **Cerebro Vivo (`/brain/assistant` + `/brain/inbox`)** | `LivingBrainPanel.tsx` (pestañas *Aprobaciones*, ***Skills*** vía `SkillsTab.tsx`/`SkillEditorForm.tsx` con playbooks Markdown `{{NOMBRE_VARIABLE}}` y Packs JSON, ***MCP*** vía `McpServersTab.tsx`/`McpServerForm.tsx`/`McpServerExposureCard.tsx` con catálogo verificado Stripe/Notion/Linear/GitHub/Zapier/Context7 + enlaces para API key, deep-link asistido `?tab=mcp&preset=<id>`, cifrado AES-256-GCM, política HITL, inspector de herramientas y tarjeta de configuración del Servidor MCP propio `POST /mcp` para Antigravity/Venom/Claude/Cursor, `WorkingMemoryTab.tsx`, `EpisodicMemoryTab.tsx`, **`ProcessTiersTab.tsx`** para los 9 procesos `C/B/A` + `Tier S · Venom`, descarga **`Backup JSON`** y restauración **`BackupRestoreModal.tsx`** incl. `brain_skills`), `AssistantMessageBubble.tsx` (opciones dinámicas incl. botones seguros `open_url`, **Responder** con cita), navegación **`Volver a la web`**, y pestaña **⭐ Golden Evals** en `/brain/inbox` (`GoldenEvalsPanel.tsx` + `GoldenEvalCaseCard.tsx` + `AnalysisCorrectionForm.tsx`). | ✅ Producción 24/7 (`espadaworks.com`) |
| **Capa 5b** | **Teléfono Bidireccional en Vivo** | Panel de historial de llamadas telefónicas entrantes/salientes (Twilio/Telnyx + Gemini Live API) y umbrales de alerta telefónica. | ⏳ Planificada |

---

## 3. Flujos de Negocio Canónicos

### Flujo 1 — Acceso y Protección de Zonas (Capa 1)
- Visitantes acceden a `/` sin autenticación.
- `/brain/*` exige sesión válida de Supabase Auth con rol `owner`; usuarios no autenticados se redirigen a `/login`.
- Registro público desactivado en Capa 1.

### Flujo 2 — Panel de Control de Activos y Contexto Vivo (Capa 1)
- Gestión dinámica del portfolio de activos en `/brain/assets` (crear, editar, archivar; sin proyectos hardcodeados).
- Dentro de `/brain/assets/[slug]`, edición de ficha estratégica y bloques de contexto vivo (capacidades, skills, dolores actuales, roadmap, criterios de descarte).
- En `/brain` y `/brain/jobs`, visualización de salud del motor `labs-brain` y disparo de job de prueba E2E.

### Flujo 3 — Bandeja de Análisis de Enlaces (Capa 2)
- Pegar URL + nota opcional -> envío a `labs-brain` -> seguimiento de estado y lectura de veredicto estructurado.

### Flujo 4 — Revisión del Radar 24/7 (Capa 3)
- Lectura del briefing diario, filtrado por activo impactado o criticidad, y acciones rápidas.

### Flujo 5 — Contratación Gestionada y Portal Cliente (Capa 4)
- Solicitud comercial -> aprobación manual del owner -> acceso aislado del cliente a su vista en `/portal`.

---

## 4. Criterio de "Done" para la Capa 1

### Incluido en Capa 1
- Proyecto inicializado, tipado estricto, `npm run check` limpio, compatible con `la-churreria/src/indexer.ts` (*dogfooding*) y desplegable en Vercel Hobby.
- Landing pública v0 limpia con identidad propia web de Isaac Espada Labs.
- Login privado y middleware SSR protegiendo `/brain/*`.
- Shell de navegación de `/brain` con secciones activas (Dashboard, Activos, Jobs) y marcadores de próximas capas.
- Gestor funcional de Activos y Bloques de Contexto Vivo conectado a Supabase / `labs-brain`.

### Fuera de Capa 1
- Pantallas funcionales de Inbox de URLs (Capa 2) y Radar (Capa 3).
- Copywriting comercial definitivo y Portal de Clientes `/portal` (Capa 4).
- Panel de telefonía/voz (Capa 5).

---

## 5. Decisiones Cerradas

- [x] **Stack Frontend:** Aprobado (Next.js App Router + Tailwind CSS + shadcn/ui + `@supabase/ssr` + Zod).
- [x] **Dogfooding y jerarquía del ecosistema:** `labs-web` adopta `.agents/context/`, `@tags` web y arquitectura AI-First para que `labs-brain` pueda evolucionarlo despachando comandas/PRs a través de `la-churreria` (sin abrir el PC/IDE), manteniendo una identidad visual 100% propia (independiente de Gordite). Ver visión global en `../labs-brain/.agents/context/architecture/INDEX.md`.
- [x] **Hosting y Dominio Producción 24/7:** `labs-web` configurado con `output: 'standalone'` + `Dockerfile` multi-stage para desplegarse en el **VPS Hetzner `CX33` con Coolify detrás de Cloudflare** (0 € extra, sin restricción comercial de Vercel Hobby y manteniendo compatibilidad 100 % con Vercel). Ver arquitectura completa en `../labs-brain/.agents/context/architecture/05-infra-and-resilience.md` y guía paso a paso en `../labs-brain/docs/DEPLOY_PRODUCTION.md`.
