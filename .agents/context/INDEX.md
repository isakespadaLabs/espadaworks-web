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
| **Diccionario de `@tags` (cuando haya componentes implementados)** | `TAGS_TAXONOMY.md` | `.agents/context/TAGS_TAXONOMY.md` *(se generará al construir UI)* |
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

- **Fase activa:** **PRODUCCIÓN 24/7 EN VIVO — EspadaWorks (`https://espadaworks.com`) + CAPA 6 (Cerebro Vivo)** desplegado en **Hetzner `CX33` + Coolify (`coolify-espadaworks-org`) + Cloudflare** conectado a `https://api.espadaworks.com` y Supabase `espadaworks-prod`.
- **Novedades recientes en UI:**
  - **Client Edition Replicable (`BRAIN_EDITION=client`), `/brain/mailboxes` y Cristal 3D Venom (`BrainShell.tsx`, `BrainDashboardPage.tsx`, `LoginPage.tsx`, `middleware.ts`, `app/page.tsx`, `app/brain/mailboxes/page.tsx`):** navegación dinámica sincronizada con `GET /api/v1/system/capabilities` (marca dinámica, ocultación del Pack Agencia, enlace externo **Cristal 3D Venom** cuando `VENOM_MONITOR_URL` está configurada), página dedicada **`/brain/mailboxes`** (accesible en Founder y Client Edition), redirección automática `/` → `/brain` en runtime Client Edition, login de marca privado con sanitización anti Open-Redirect en `?next=` y bloqueo SSR en `middleware.ts` de `/portal`, `/preview` y rutas de agencia desactivadas.
  - **Backlog Unificado + Feedback App + Escudo OSV.dev (`BacklogPage.tsx`, `BacklogBadges.tsx`, `BacklogItemCard.tsx`, `BacklogCreateModal.tsx`):** categorías `Bug App` / `Idea App` / `Negocio` + contador `👥 Nx reportes` + filtro por categoría + botón 1 clic **🛡️ Auditar CVEs** (`POST /api/v1/security/scan`) tolerante a `assets` desactivado en Client Edition.
  - **Pestaña de Conectores MCP Dinámicos, Preset Venom, Tiers Venom y Servidor `/mcp` en `/brain/assistant` (`McpServersTab.tsx`, `McpServerForm.tsx`, `McpServerExposureCard.tsx`, `ProcessTiersTab.tsx`):** incluye preset oficial **`venom`** en el catálogo verificado y sección dedicada **Fábrica de Código Venom** (`venom.architect`, `venom.developer`, `venom.qa_critic`) dentro de `ProcessTiersTab.tsx` (12 procesos en Founder / 8 en Client), además de `SkillsTab.tsx`, `BackupRestoreModal.tsx`, `RadarMailboxesCard.tsx`, `GoldenEvalsPanel.tsx`, `AnalysisAlterEgoCard` y Pre-venta IA (Web + Instagram Híbrido + STOP + Tiers).
- **Regla de avance:** Mantener `.agents/context/` sincronizado tras cada capa y verificar `tsc=0`, `eslint=0`, `next build=0`.
