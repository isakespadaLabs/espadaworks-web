# 🏷️ Taxonomía Oficial de @tags Semánticos

> **Generado automáticamente por La Churrería (El Arquitecto)**
> **Última sincronización:** 2026-12-30 14:42:09 UTC
> **Cobertura de Indexación:** 118 archivos analizados (100% clasificados con tríada completa)

---

## 1. Tipos Arquitectónicos (`@tag:ui:*`, `@tag:api:*`, `@tag:core:*`)

| Tag | Archivos Asociados | Ejemplo |
| :--- | :--- | :--- |
| `@tag:api:client` | **9** (assistant.client.ts, brain.client.ts, evals.client.ts...) | `assistant.client.ts` |
| `@tag:api:route` | **6** (route.ts, route.ts, route.ts...) | `route.ts` |
| `@tag:api:schema` | **3** (brain.schemas.ts, changelog.schemas.ts, governance.schemas.ts) | `brain.schemas.ts` |
| `@tag:core:module` | **8** (robots.ts, auth-mode.ts, local-session.server.ts...) | `robots.ts` |
| `@tag:ui:button` | **2** (ActionButton.tsx, ThemeToggleButton.tsx) | `ActionButton.tsx` |
| `@tag:ui:card` | **17** (AssetReposCard.tsx, McpServerExposureCard.tsx, BacklogChangelogCard.tsx...) | `AssetReposCard.tsx` |
| `@tag:ui:component` | **25** (ApprovalsTab.tsx, AssistantMessageBubble.tsx, EpisodicMemoryTab.tsx...) | `ApprovalsTab.tsx` |
| `@tag:ui:controls` | **1** (VoiceSettingsBar.tsx) | `VoiceSettingsBar.tsx` |
| `@tag:ui:form` | **3** (McpServerForm.tsx, SkillEditorForm.tsx, RadarMailboxForm.tsx) | `McpServerForm.tsx` |
| `@tag:ui:modal` | **8** (layout.tsx, AssetCreateModal.tsx, BackupRestoreModal.tsx...) | `DialogModal` |
| `@tag:ui:panel` | **4** (AssistantPage.tsx, LivingBrainPanel.tsx, GoldenEvalsPanel.tsx...) | `AssistantPage.tsx` |
| `@tag:ui:screen` | **32** (page.tsx, page.tsx, page.tsx...) | `page.tsx` |

---

## 2. Flujos de Negocio y Dominios (`@tag:flow:*`)

| Tag de Flujo | Dominio / Flujo | Archivos Activos |
| :--- | :--- | :--- |
| `@tag:flow:asset-git-sync` | **asset-git-sync** | **1** (AssetReposCard.tsx) |
| `@tag:flow:assets` | **assets** | **4** (page.tsx, page.tsx...) |
| `@tag:flow:assistant` | **assistant** | **2** (AssistantMessageBubble.tsx, assistant.client.ts) |
| `@tag:flow:auth` | **auth** | **10** (route.ts, route.ts...) |
| `@tag:flow:backlog` | **backlog** | **12** (page.tsx, BacklogBadges.tsx...) |
| `@tag:flow:brain` | **brain** | **4** (route.ts, brain.client.ts...) |
| `@tag:flow:brain-mcp` | **brain-mcp** | **3** (McpServerForm.tsx, McpServersTab.tsx...) |
| `@tag:flow:brain-mcp-server` | **brain-mcp-server** | **1** (McpServerExposureCard.tsx) |
| `@tag:flow:brain-navigation` | **brain-navigation** | **1** (BrainShell.tsx) |
| `@tag:flow:brain-skills` | **brain-skills** | **3** (SkillEditorForm.tsx, SkillsTab.tsx...) |
| `@tag:flow:brand` | **brand** | **1** (EspadaWorksLogo.tsx) |
| `@tag:flow:client-admin` | **client-admin** | **3** (page.tsx, ClientProjectAdminCard.tsx...) |
| `@tag:flow:client-portal` | **client-portal** | **5** (layout.tsx, page.tsx...) |
| `@tag:flow:core` | **core** | **10** (layout.tsx, page.tsx...) |
| `@tag:flow:engine-health` | **engine-health** | **1** (BrainDashboardPage.tsx) |
| `@tag:flow:evals` | **evals** | **1** (evals.client.ts) |
| `@tag:flow:golden-evals` | **golden-evals** | **3** (GoldenEvalCaseCard.tsx, GoldenEvalControl.tsx...) |
| `@tag:flow:inbox` | **inbox** | **2** (page.tsx, page.tsx) |
| `@tag:flow:jobs` | **jobs** | **2** (page.tsx, JobsListPage.tsx) |
| `@tag:flow:lead-intake` | **lead-intake** | **1** (LeadRequestForm.tsx) |
| `@tag:flow:living-brain` | **living-brain** | **7** (ApprovalsTab.tsx, BackupRestoreModal.tsx...) |
| `@tag:flow:mailbox-digest` | **mailbox-digest** | **4** (page.tsx, RadarMailboxesCard.tsx...) |
| `@tag:flow:memory` | **memory** | **1** (AssetDetailPage.tsx) |
| `@tag:flow:portal` | **portal** | **1** (portal.client.ts) |
| `@tag:flow:presales` | **presales** | **1** (presales.client.ts) |
| `@tag:flow:presales-editor` | **presales-editor** | **3** (PresalesBudgetBox.tsx, PresalesInstagramDmBox.tsx...) |
| `@tag:flow:presales-mockup` | **presales-mockup** | **1** (MockupPreviewFrame.tsx) |
| `@tag:flow:presales-share` | **presales-share** | **1** (PresalesShareBar.tsx) |
| `@tag:flow:presales-studio` | **presales-studio** | **8** (page.tsx, ActiveTaskBanner.tsx...) |
| `@tag:flow:public-presales-preview` | **public-presales-preview** | **2** (page.tsx, PublicPreviewPage.tsx) |
| `@tag:flow:public-showcase` | **public-showcase** | **1** (LandingPage.tsx) |
| `@tag:flow:radar-24-7` | **radar-24-7** | **3** (page.tsx, RadarItemCard.tsx...) |
| `@tag:flow:radar-briefings` | **radar-briefings** | **1** (RadarBriefingCard.tsx) |
| `@tag:flow:radar-feed` | **radar-feed** | **1** (RadarBadges.tsx) |
| `@tag:flow:radar-sources` | **radar-sources** | **1** (RadarSourcesCard.tsx) |
| `@tag:flow:supabase` | **supabase** | **2** (client.ts, server.ts) |
| `@tag:flow:theme` | **theme** | **2** (ThemeProvider.tsx, ThemeToggleButton.tsx) |
| `@tag:flow:url-analyzer` | **url-analyzer** | **5** (AnalysisCorrectionForm.tsx, AnalysisCriticCard.tsx...) |
| `@tag:flow:voice-assistant` | **voice-assistant** | **3** (page.tsx, AssistantPage.tsx...) |

---

## 3. Entidades de Datos (`@tag:data:*`)
Entidades de persistencia y estado que consumen los componentes:

| Tag de Entidad | Descripción | Componentes que la manipulan |
| :--- | :--- | :--- |
| `@tag:data:asset_context_blocks` | Entidad `asset_context_blocks` | **1** componentes |
| `@tag:data:assets` | Entidad `assets` | **5** componentes |
| `@tag:data:assistant` | Entidad `assistant` | **10** componentes |
| `@tag:data:assistant_conversations` | Entidad `assistant_conversations` | **2** componentes |
| `@tag:data:auth` | Entidad `auth` | **10** componentes |
| `@tag:data:brain` | Entidad `brain` | **3** componentes |
| `@tag:data:brain_backlog` | Entidad `brain_backlog` | **12** componentes |
| `@tag:data:brain_eval_cases` | Entidad `brain_eval_cases` | **3** componentes |
| `@tag:data:brain_jobs` | Entidad `brain_jobs` | **1** componentes |
| `@tag:data:brain_mailboxes` | Entidad `brain_mailboxes` | **4** componentes |
| `@tag:data:brain_mcp_servers` | Entidad `brain_mcp_servers` | **3** componentes |
| `@tag:data:brain_skills` | Entidad `brain_skills` | **3** componentes |
| `@tag:data:client_leads` | Entidad `client_leads` | **2** componentes |
| `@tag:data:client_projects` | Entidad `client_projects` | **4** componentes |
| `@tag:data:core` | Entidad `core` | **6** componentes |
| `@tag:data:evals` | Entidad `evals` | **1** componentes |
| `@tag:data:health` | Entidad `health` | **1** componentes |
| `@tag:data:inbox` | Entidad `inbox` | **2** componentes |
| `@tag:data:jobs` | Entidad `jobs` | **1** componentes |
| `@tag:data:living-brain` | Entidad `living-brain` | **1** componentes |
| `@tag:data:portal` | Entidad `portal` | **1** componentes |
| `@tag:data:preferences` | Entidad `preferences` | **2** componentes |
| `@tag:data:presales` | Entidad `presales` | **12** componentes |
| `@tag:data:presales_proposals` | Entidad `presales_proposals` | **5** componentes |
| `@tag:data:profiles` | Entidad `profiles` | **4** componentes |
| `@tag:data:public` | Entidad `public` | **1** componentes |
| `@tag:data:radar_briefings` | Entidad `radar_briefings` | **1** componentes |
| `@tag:data:radar_items` | Entidad `radar_items` | **4** componentes |
| `@tag:data:radar_sources` | Entidad `radar_sources` | **1** componentes |
| `@tag:data:supabase` | Entidad `supabase` | **2** componentes |
| `@tag:data:ui` | Entidad `ui` | **5** componentes |
| `@tag:data:url_analyses` | Entidad `url_analyses` | **5** componentes |

---

## 4. Componentes Canónicos del Sistema de Diseño
Componentes de referencia obligatoria para los agentes desarrolladores:

- **DialogModal (`@tag:ui:modal`):** `src/components/ui/DialogModal.tsx`
  - *Importación:* `import { DialogModal } from '@/components/ui/DialogModal';`
  - *Regla:* Envoltorio canónico de modal web para formularios de creación y edición. Respeta estrictamente las props declaradas ({ open: boolean; title: string; description?: string; size?: 'md' | 'xl'; onClose: () => void; children: ReactNode; }); NO pases props inexistentes como `footer`.

---

## 5. Instrucciones de Búsqueda para Agentes
Cuando un agente (Arquitecto, Dev, QA) recibe una tarea:
1. **Identifica el flujo y UI en la orden** (ej: *"Añadir selector en hábitos"* -> `@tag:flow:nutrition` + `@tag:ui:dropdown`).
2. **Localiza los componentes en 0.1s:**
   ```bash
   Select-String -Path "**/*.tsx" -Pattern "@tag:ui:bottom-sheet"
   ```
3. **No lee archivos no relacionados**, preservando el contexto y evitando errores de integración.
