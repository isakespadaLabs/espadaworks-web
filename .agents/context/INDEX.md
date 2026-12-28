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
  - **Pestaña de Conectores MCP Dinámicos, Alta Asistida y Servidor MCP Propio en `/brain/assistant` (`McpServersTab.tsx`, `McpServerForm.tsx`, `McpServerExposureCard.tsx`, `mcp.client.ts`, `AssistantMessageBubble.tsx`):** gestión autoservicio de servidores MCP remotos (`brain_mcp_servers`, Anillo 2b) con catálogo oficial verificado desde el backend (Stripe, Notion, Linear, GitHub, Zapier MCP, Context7 Docs y MCP propio + enlaces directos `token_help_url` para sacar la API key), alta asistida en 1 clic por deep-link `/brain/assistant?tab=mcp&preset=<id>` desde botones `open_url` en Telegram o chat Web (`<Suspense>` en `brain/assistant/page.tsx`), cifrado AES-256-GCM, política HITL (`Solo lectura`, `HITL escrituras`, `HITL todo`), privacidad `public_safe`/`private_only`, botón *Sincronizar*, inspector desplegable del catálogo de herramientas (`Lectura` vs `Escritura · HITL`) y tarjeta plegable `McpServerExposureCard` con estado en vivo de `POST /mcp` y snippets listos para copiar en Antigravity, Cursor y Claude Code.
  - **Pestaña de Skills Declarativas en `/brain/assistant` (`SkillsTab.tsx`, `SkillEditorForm.tsx`, `skills.client.ts`):** gestión completa de `brain_skills` (Anillo 2a) en Markdown sin código ejecutable, convención `{{NOMBRE_VARIABLE}}`, selector de sensibilidad (`public_safe` / `private_only`) y HITL, filtros, pausa/activación, importar/exportar Packs JSON `public_safe` y conteo de skills restauradas en `BackupRestoreModal.tsx`.
  - **Buzones de Correo IMAP Multi-Cuenta en `/brain/radar` (`RadarMailboxesCard.tsx`, `RadarMailboxForm.tsx`, `mailbox.client.ts`):** pestaña autoservicio con presets (Gmail, Outlook/M365, iCloud, Zoho e IMAP propio + enlaces directos a la página oficial para sacar Contraseña de Aplicación), prueba de conexión en vivo, botones *Revisar ahora* / *Enviar a Telegram*, vista previa traducida y explicada a nivel usuario en español llano, insignias de importancia **`0–100`** por color y botón 1 clic **`Al Backlog`** con prioridad dinámica (`P10–P100`).
  - **Capa 6 en `/brain/assistant`, `/brain/inbox` y `/brain/radar`:** `LivingBrainPanel.tsx` (`ApprovalsTab.tsx`, **`SkillsTab.tsx`**, **`McpServersTab.tsx`**, `WorkingMemoryTab.tsx`, `EpisodicMemoryTab.tsx`, **`ProcessTiersTab.tsx`** para los 9 procesos `C/B/A` + `Tier S · Venom`, botón 1 clic **`Backup JSON`** y modal **`BackupRestoreModal.tsx`** SHA-256), `AssistantMessageBubble.tsx` (opciones 100 % dinámicas, **Responder** con cita, sincronización de canal), pestaña **⭐ Golden Evals** en `/brain/inbox` (`GoldenEvalsPanel.tsx`, `GoldenEvalCaseCard.tsx`, `evals.client.ts`), **`GoldenEvalControl.tsx`** + **`AnalysisCorrectionForm.tsx`** + toggle **`Pasar / Quitar del Backlog`** + botón **`Reanalizar` in-place** + **tarjeta espejo `AnalysisAlterEgoCard` (`🧪 Ricky · ¿Y si...?`)** junto a `AnalysisCriticCard` en `AnalysisDetailPage.tsx` (`verdict_json.alter_ego`), `InboxListPage.tsx` y `RadarPage.tsx` (`RadarItemCard.tsx`), más navegación **`Volver a la web`** (`href="/"`) en `BrainShell.tsx` y `PortalShell.tsx`.
  - **Pre-venta IA blindada + Prospección Instagram Híbrida + Tiers Dinámicos en `/brain/presales`:** 3 entradas (`Web` `PresalesUrlForm.tsx` · **`Instagram` `PresalesInstagramForm.tsx`** con Vía A capturas Vision `0 €` por subida o `Ctrl+V` con compresión Canvas + Vía B `@usuario` vía Apify con indicador de estado en vivo · `Solicitud` `PresalesLeadForm.tsx`), tarjeta **`PresalesInstagramDmBox.tsx`** (solo Owner, copia en 1 clic del DM con enlace `/preview/[token]` inyectado en vivo), selector **`PresalesTierSelector.tsx`** (`Tier C/B/A` + aviso `Tier S · Venom`) sincronizado con `brain_process_tiers`, polling asíncrono inmune a Cloudflare 100 s, `ActiveTaskBanner.tsx` con botón rojo **Detener proceso** real (`AbortSignal`) y recuperación tras recargar (`F5`) seleccionando la propuesta creada.
- **Regla de avance:** Mantener `.agents/context/` sincronizado tras cada capa y verificar `tsc=0`, `eslint=0`, `next build=0`.
