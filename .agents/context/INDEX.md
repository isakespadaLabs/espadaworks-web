# 🧭 Router de Contexto para Agentes — `labs-web` (INDEX.md)

> **Instrucciones para agentes de IA:** Consulta únicamente los documentos necesarios para tu tarea específica. No leas todos los archivos del repositorio para evitar saturación de contexto y costes innecesarios de tokens.

---

## 🗺️ Mapa de Documentación de `labs-web`

| Si tu tarea trata de... | Consulta este documento | Ubicación |
| :--- | :--- | :--- |
| **Reglas duras de compilación, seguridad, auth o `@tags`** | `AGENTS.md` | Raíz (`/AGENTS.md`) |
| **Visión del producto, superficies (pública/privada/portal), roadmap y flujos** | `PRD.md` | `.agents/context/PRD.md` |
| **Stack frontend, auth SSR, comunicación con `labs-brain` y despliegue** | `TECH_STACK.md` | `.agents/context/TECH_STACK.md` |
| **Patrones visuales, componentes canónicos y arquetipos UI** | `UI_PATTERNS.md` | `.agents/context/UI_PATTERNS.md` |
| **Diccionario de `@tags` (indexado automáticamente por Venom)** | `TAGS_TAXONOMY.md` | `.agents/context/TAGS_TAXONOMY.md` |
| **Skill de sincronización de contexto y validación web** | `actualiza-contexto` | `.agents/skills/actualiza-contexto/SKILL.md` |
| **Jerarquía del ecosistema, memoria en 3 capas y mapas de flujos E2E (A–F)** | `architecture/INDEX.md` | `../labs-brain/.agents/context/architecture/INDEX.md` |
| **Arquitectura del Cerebro Vivo (Agente CTO, Aprobaciones, Working/Episodic Memory)** | `LIVING_BRAIN.md` | `../labs-brain/docs/LIVING_BRAIN.md` |
| **Hoja de ruta viva y pendientes priorizados del Brain** | `TODO.md` | `../labs-brain/TODO.md` |
| **Estándar universal de ingeniería agéntica** | `HOW_WE_WORK.md` | `../la-churreria/HOW_WE_WORK.md` |

---

## 🔗 Relación con Otros Repositorios del Ecosistema

- **`espadaworks-brain` (`isakespadaLabs/espadaworks-brain`, carpeta local `labs-brain`):** Capa superior (Cerebro Vivo / Agente CTO 24/7). Investiga, mantiene Working Memory + Memoria Episódica, ejecuta herramientas en vivo, gestiona aprobaciones *Interrupt-and-Resume* y despacha comandas aprobadas hacia `la-churreria`.
- **`la-churreria` (Venom, `isakespadaLabs/la-churreria`):** Brazo ejecutor de programación/QA (y Producto #1 ofrecido en instancias aisladas caja negra). En `espadaworks-web` se presenta comercialmente y cada cliente accede a su ficha en `/portal`.

---

## 📌 Estado Actual

- **Fase activa:** **PRODUCCIÓN 24/7 EN VIVO — EspadaWorks (`https://espadaworks.com`) + Piloto Cliente `Gordite` (`https://brain.gordite.com`)** desplegados en **Hetzner `CX33` + Coolify + Cloudflare** con **Auth Local JWT HttpOnly (`NEXT_PUBLIC_AUTH_MODE=local`, cero contraseñas en env) + proxy server-side `/api/brain/[...path]`** contra Postgres 17 propio (manteniendo 100 % compatibilidad con Supabase SSR).
- **Novedades recientes en UI:**
  - **Auth Dual (Local HttpOnly JWT + First-Run Owner Setup / Supabase SSR):** `src/app/api/auth/{login,signup,logout,me,change-password}`, proxy same-origin `src/app/api/brain/[...path]`, detección *first-run* en `/login` para registro del propietario vía `OWNER_EMAIL` sin contraseñas en env, rotación de contraseña y enrutado `/portal` ↔ `/brain`.
  - **Backlog Kanban 6 Columnas + `Ignoradas` Ocultable + Changelog Público 5 Idiomas + Gobernanza CTO (`BacklogPage.tsx`, `BacklogKanbanBoard.tsx`, `BacklogKanbanCard.tsx`, `BacklogDetailModal.tsx`, `BacklogChangelogCard.tsx`, `BacklogGovernanceCard.tsx`):** vista **Kanban | Lista** con 6 columnas activas (`Por decidir`, `Aprobadas`, `En curso`, `PR lista`, **`En pruebas`**, `Hechas`, scroll vertical independiente `max-h-[72vh]`) + columna **`Ignoradas`** oculta por defecto a la derecha con botón ojo, carga de hasta `500` tareas, panel **Changelog Público** (ES/EN/DE/PT/JA `0 €`), panel **Gobernanza CTO** (`isCto` fail-closed en `false`) y **🛡️ Auditar CVEs**.
  - **Activos y Memoria Viva en Core Cliente (`BrainShell.tsx`, `middleware.ts`, `AssetsListPage.tsx`, `AssetCreateModal.tsx`, `AssetDetailPage.tsx`, `AssetReposCard.tsx`):** habilitado de serie en `BRAIN_EDITION=client` con textos 100 % marca blanca y candado fail-closed **Gestionado por CTO** en `repo_refs` / `Sincronizar Git` (ocultando ruta local en modo cliente).
  - **Estudio de Contenido y Puente Vídeo (`/brain/studio`, Fase 1):** pantalla `Estudio Vídeo` (`StudioWorkspace.tsx`, `StudioProjectModal.tsx`, `StudioPieceCard.tsx`, `StudioPieceRenderPanel.tsx` + `src/lib/brain/studio.client.ts`), gated en `BrainShell.tsx` (`FOUNDER_DEFAULT_MODULES` + opt-in en `client` vía `BRAIN_ENABLED_MODULES=studio`), con jerarquía `Proyecto → N Cuentas`, navegador semanal ISO, generación IA en Carriles, Google Drive `/raw/`, despacho MCP/cola pull a `espada-studio` y bucle de revisión `v1→vN`.
  - **White-label Client Edition + Enlace Cristal 3D (`layout.tsx` `force-dynamic`, `BrainDashboardPage.tsx`, `McpServersTab.tsx`):** `<title>` dinámico según `BRAIN_BRAND_NAME`, etiqueta neutra `"Base de Datos"`, `/brain/mailboxes` y botón **`Abrir Cristal 3D`** en `McpServersTab.tsx` + Sidebar/Dashboard.
- **Regla de avance:** Mantener `.agents/context/` sincronizado tras cada capa y verificar `tsc=0`, `eslint=0`, `next build=0`.
