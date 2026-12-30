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
  - **Backlog Kanban 5 Columnas + Changelog Público 5 Idiomas + Gobernanza CTO (`BacklogPage.tsx`, `BacklogKanbanBoard.tsx`, `BacklogKanbanCard.tsx`, `BacklogDetailModal.tsx`, `BacklogChangelogCard.tsx`, `BacklogGovernanceCard.tsx`):** vista **Kanban | Lista** con drag-and-drop optimista + modal detalle, panel **Changelog Público** (ES/EN/DE/PT/JA `0 €` + insignia `📣`), panel **Gobernanza CTO** (`isCto` fail-closed en `false`, firma/revocación CTO, botón *"Solicitar visto bueno técnico"* para clientes, detección de keywords críticas + `venom_spec_md` y resolución 1 clic de dudas IA `decision_proposals`), categorías app/negocio/técnico y **🛡️ Auditar CVEs**.
  - **White-label Client Edition + Enlace Cristal 3D (`layout.tsx` `force-dynamic`, `BrainDashboardPage.tsx`, `McpServersTab.tsx`):** `<title>` dinámico según `BRAIN_BRAND_NAME`, etiqueta neutra `"Base de Datos"`, `/brain/mailboxes` y botón **`Abrir Cristal 3D`** en `McpServersTab.tsx` + Sidebar/Dashboard.
- **Regla de avance:** Mantener `.agents/context/` sincronizado tras cada capa y verificar `tsc=0`, `eslint=0`, `next build=0`.
