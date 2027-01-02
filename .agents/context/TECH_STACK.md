# 🛠️ Stack y Arquitectura Técnica — `espadaworks-web` (TECH_STACK.md)

> **Especificación técnica AI-First y *dogfooding* nativo con Venom (`la-churreria`).**
> **Versión:** 2.12 (Producción 24/7 en Hetzner CX33 + Coolify + Cloudflare · **Auth Local JWT HttpOnly + Proxy `/api/brain/[...path]` + Kanban 6 Cols (`En pruebas`) + `Ignoradas` ocultable + Activos en Core Cliente con Candado CTO + Changelog 5 Idiomas + Gobernanza CTO + Módulo Studio (`/brain/studio` Fase 1)**)

---

## 1. Principios de Empaquetado AI-First (y Compatibilidad con La Churrería)

1. **Rutas ultra-finas (`src/app/`) + UI por dominio (`src/components/<dominio>/`):**
   - `src/app/**/page.tsx` solo actúa como entrada Next.js (auth SSR + carga inicial -> renderiza `<DominioPage />`).
   - Toda la lógica visual vive co-localizada en `src/components/<dominio>/`, compatible 100% con `la-churreria/src/indexer.ts` y la poda automática de código muerto.
2. **Primitivos canónicos protegidos (`src/components/ui/`):** componentes shadcn/ui y envoltorios base protegidos frente a poda automática.
3. **Archivos cortos (150–300 líneas objetivo, techo duro 450):** siempre por debajo del umbral de auto-escalado de 500 líneas de La Churrería.
4. **Frontera Server/Client sin ambigüedad:** Server Components en `src/app/`; `'use client'` explícito solo en componentes interactivos.
5. **Contratos Zod en la frontera con `labs-brain`:** `src/lib/brain/` valida cada respuesta de la API de `labs-brain`.
6. **Verificación en 1 comando (`npm run check`):** `tsc --noEmit --noUnusedLocals` + lint + `next build`.

---

## 2. Stack Técnico Aprobado

| Capa | Tecnología | Motivo |
| :--- | :--- | :--- |
| **Framework** | Next.js (App Router) + React + TypeScript (`strict: true`) | SEO nativo (SSR/SSG) para la cara pública + protección SSR limpia de `/brain/*` y futuro `/portal/*`. |
| **Estilos y UI** | Tailwind CSS + shadcn/ui + Lucide Icons | Código 100% inspeccionable, máxima precisión con agentes IA e identidad propia de Labs. |
| **Autenticación y Datos** | **Dual:** Auth Local HttpOnly JWT (`NEXT_PUBLIC_AUTH_MODE=local` + `/api/auth/*` + proxy `/api/brain/[...path]`) **o** `@supabase/supabase-js` + `@supabase/ssr` | Elimina dependencia de Supabase en instancias Brain manteniendo cookies HttpOnly SSR y 100 % retrocompatibilidad. |
| **Validación** | Zod | Formularios y contratos tipados hacia `labs-brain`. |
| **Hosting** | **Hetzner `CX33` + Coolify (`coolify-espadaworks-org`) + Cloudflare (`espadaworks.com`)** | Next.js 15.5.31 `output: 'standalone'` en Docker multi-stage; 0 € extra, sin restricción comercial de Vercel Hobby y en la misma organización `isakespadaLabs`. |

---

## 3. Estrategia de Comunicación con `labs-brain` y Autenticación Dual

- **Auth SSR Dual (`src/lib/auth/`, `src/lib/supabase/`, `src/middleware.ts`):** en `NEXT_PUBLIC_AUTH_MODE=local` (producción actual en `espadaworks.com` y `brain.gordite.com`), la sesión vive en cookie HttpOnly gestionada por `/api/auth/{login,signup,logout,me,change-password}` y las llamadas al Brain pasan por el proxy same-origin `src/app/api/brain/[...path]` (usando `BRAIN_API_URL` interna Docker si existe). En modo `supabase`, usa `@supabase/ssr` + `Authorization: Bearer <access_token>`.
- **White-Label Dinámico (`src/app/layout.tsx`):** `export const dynamic = 'force-dynamic'` asegura que `<title>` y marca se resuelvan en runtime desde `BRAIN_BRAND_NAME` en cada despliegue cliente (incl. `/_not-found`).
- **Zero Secrets Leak:** solo usa `NEXT_PUBLIC_AUTH_MODE`, `NEXT_PUBLIC_BRAIN_API_URL`, `BRAIN_API_URL` (solo servidor), `BRAIN_EDITION`, `BRAIN_BRAND_NAME` (y `NEXT_PUBLIC_SUPABASE_*` solo en modo `supabase`). Jamás almacena `SUPABASE_SERVICE_ROLE_KEY`, contraseñas ni claves de IA.

---

## 4. Estructura de Carpetas AI-First (`labs-web`)

```text
labs-web/
├── AGENTS.md
├── .agents/
│   ├── context/
│   │   ├── INDEX.md
│   │   ├── PRD.md
│   │   ├── TECH_STACK.md
│   │   ├── UI_PATTERNS.md
│   │   └── TAGS_TAXONOMY.md      # Generado por La Churrería al crear UI
│   └── skills/                   # Estándar abierto SKILL.md (agentskills.io)
│       └── actualiza-contexto/
├── docs/
│   └── solutions/                # Memoria de problemas resueltos (Compound Engineering)
├── package.json
├── next.config.ts
├── tsconfig.json
├── .env.example
└── src/
    ├── middleware.ts             # Protección SSR de /brain/*, /portal/* y /preview/* (bloquea rutas agencia en BRAIN_EDITION=client; permite /brain/assets en Core Cliente)
    ├── lib/                      # Capa de datos y clientes (sin UI)
    │   ├── utils.ts              # Helper cn() (clsx + tailwind-merge)
    │   ├── auth/                 # Auth dual (`auth-mode.ts`, `local-session.server.ts`)
    │   ├── supabase/             # Cliente navegador/servidor (@supabase/ssr) + getOwnerSession()
    │   └── brain/                # Clientes tipados + schemas Zod por dominio
    │       ├── brain.{http,schemas,client}.ts
    │       ├── changelog.schemas.ts     # Extractor/cliente Changelog público 5 idiomas
    │       ├── governance.schemas.ts    # Gobernanza CTO (keywords + venom_spec_md), propuestas IA y endpoints
    │       └── {portal,presales,assistant,evals,living-brain,mailbox,skills,mcp,studio}.client.ts
    ├── components/               # Compatible 100% con la-churreria/src/indexer.ts
    │   ├── ui/                   # Primitivos canónicos protegidos (Modo Noche + Día)
    │   │   ├── EspadaWorksLogo.tsx
    │   │   ├── ThemeProvider.tsx
    │   │   ├── ThemeToggleButton.tsx
    │   │   ├── ActionButton.tsx
    │   │   ├── SurfaceCard.tsx
    │   │   ├── StatusBadge.tsx
    │   │   └── DialogModal.tsx
    │   ├── public/               # Cara pública comercial de EspadaWorks + formulario de leads
    │   │   ├── LeadRequestForm.tsx
    │   │   └── LandingPage.tsx
    │   ├── auth/                 # Login privado owner / clientes
    │   │   └── LoginPage.tsx
    │   ├── shell/                # Navegación y layout privado de /brain (responsive móvil + desktop + Volver a la web)
    │   │   └── BrainShell.tsx
    │   ├── dashboard/            # Salud del motor, presupuesto Free-First y Backup JSON
    │   │   └── BrainDashboardPage.tsx
    │   ├── assets/               # Gestor de Activos, Memoria Viva, Repos Git y Context Pack
    │   │   ├── AssetsListPage.tsx
    │   │   ├── AssetCreateModal.tsx
    │   │   ├── AssetReposCard.tsx
    │   │   └── AssetDetailPage.tsx
    │   ├── jobs/                 # Visor de cola brain_jobs + Ping E2E
    │   │   └── JobsListPage.tsx
    │   ├── inbox/                # Capa 2 + 6: Analizador de URLs, Abogado del Diablo, /reanalyze en vivo y Golden Evals con activos
    │   │   ├── VerdictBadge.tsx
    │   │   ├── InboxListPage.tsx
    │   │   ├── GoldenEvalControl.tsx
    │   │   ├── GoldenEvalsPanel.tsx
    │   │   ├── GoldenEvalCaseCard.tsx
    │   │   ├── AnalysisCorrectionForm.tsx
    │   │   ├── AnalysisCriticCard.tsx
    │   │   └── AnalysisDetailPage.tsx
    │   ├── radar/                # Capa 3 + 6: Radar Autónomo 24/7 + Fuentes + Briefings + Buzones IMAP Multi-Cuenta (0–100 + Backlog)
    │   │   ├── RadarBadges.tsx
    │   │   ├── RadarBriefingCard.tsx
    │   │   ├── RadarItemCard.tsx
    │   │   ├── RadarMailboxForm.tsx
    │   │   ├── RadarMailboxesCard.tsx
    │   │   ├── RadarSourcesCard.tsx
    │   │   └── RadarPage.tsx
    │   ├── backlog/              # Capa 3.5: Kanban 6 cols + Ignoradas, Changelog público 5 idiomas, Gobernanza CTO y Comandas Venom
    │   │   └── Backlog{Badges,CreateModal,DetailModal,KanbanBoard,KanbanCard,ChangelogCard,GovernanceCard,ItemCard,Page}.tsx
    │   ├── clients/              # Capa 4 (Owner): Gestor comercial de Leads y Clientes contratados
    │   │   ├── ClientProjectAdminCard.tsx
    │   │   └── ClientsAdminPage.tsx
    │   ├── presales/             # Capas 4.5–4.6 (Owner + Público): Estudio Pre-venta IA (Web + Instagram Vía A/B + Solicitud), STOP y /preview
    │   │   ├── ActiveTaskBanner.tsx
    │   │   ├── MockupPreviewFrame.tsx
    │   │   ├── PresalesBudgetBox.tsx
    │   │   ├── PresalesInstagramDmBox.tsx
    │   │   ├── PresalesInstagramForm.tsx
    │   │   ├── PresalesLeadForm.tsx
    │   │   ├── PresalesProposalEditor.tsx
    │   │   ├── PresalesProposalsList.tsx
    │   │   ├── PresalesShareBar.tsx
    │   │   ├── PresalesStudioPage.tsx
    │   │   ├── PresalesTierSelector.tsx
    │   │   ├── PresalesUrlForm.tsx
    │   │   └── PublicPreviewPage.tsx
    │   ├── assistant/            # Capas 5a–6 + Anillo 2a/2b (Owner): Cerebro Vivo, Voz, Skills, MCP, Tiers IA, Backup/Restore y Reply
    │   │   ├── ApprovalsTab.tsx
    │   │   ├── AssistantMessageBubble.tsx
    │   │   ├── AssistantPage.tsx
    │   │   ├── BackupRestoreModal.tsx
    │   │   ├── EpisodicMemoryTab.tsx
    │   │   ├── LivingBrainPanel.tsx
    │   │   ├── McpServerExposureCard.tsx
    │   │   ├── McpServerForm.tsx
    │   │   ├── McpServersTab.tsx
    │   │   ├── ProcessTiersTab.tsx
    │   │   ├── SkillEditorForm.tsx
    │   │   ├── SkillsTab.tsx
    │   │   ├── VoiceSettingsBar.tsx
    │   │   └── WorkingMemoryTab.tsx
    │   ├── studio/               # Módulo Studio Fase 1: Proyectos→Cuentas, filas por clip con subida directa Drive y bucle v1→vN
    │   │   ├── StudioWorkspace.tsx
    │   │   ├── StudioProjectModal.tsx
    │   │   ├── StudioPieceCard.tsx
    │   │   ├── StudioShotRow.tsx
    │   │   └── StudioPieceRenderPanel.tsx
    │   └── portal/               # Capa 4 + 4.5 (Multi-Tenant): Hub de Servicios + propuestas/maquetas
    │       ├── PortalShell.tsx
    │       ├── ClientProposalCard.tsx
    │       └── PortalProjectsPage.tsx
    └── app/                      # Rutas Next.js ultra-finas (solo auth + carga SSR)
        ├── globals.css
        ├── icon.jpg              # Favicon oficial EspadaWorks
        ├── layout.tsx
        ├── page.tsx              # Renderiza <LandingPage /> (redirige a /brain en runtime si BRAIN_EDITION=client)
        ├── robots.ts             # Bloquea /brain, /portal y /login en buscadores
        ├── api/                  # Rutas Route Handler (Auth local HttpOnly + proxy same-origin al Brain)
        │   ├── auth/{login,signup,logout,me,change-password}/route.ts
        │   └── brain/[...path]/route.ts
        ├── login/
        │   └── page.tsx          # Renderiza <LoginPage edition brandName /> (privado sin registro en Client Edition)
        ├── preview/
        │   └── [token]/page.tsx  # Renderiza <PublicPreviewPage /> (sin login, WhatsApp; bloqueado en Client Edition)
        ├── brain/
        │   ├── layout.tsx        # Verifica getOwnerSession() -> <BrainShell initialEdition initialBrandName>
        │   ├── page.tsx          # Renderiza <BrainDashboardPage /> (badge edición + acceso Cristal 3D Venom)
        │   ├── assistant/
        │   │   └── page.tsx      # Renderiza <AssistantPage /> dentro de <Suspense> (deep-links ?tab=mcp&preset=...)
        │   ├── mailboxes/
        │   │   └── page.tsx      # Página dedicada de Buzones IMAP (Founder y Client Edition)
        │   ├── presales/
        │   │   └── page.tsx      # Renderiza <PresalesStudioPage />
        │   ├── inbox/
        │   │   ├── page.tsx      # Renderiza <InboxListPage />
        │   │   └── [id]/page.tsx # Renderiza <AnalysisDetailPage />
        │   ├── radar/
        │   │   └── page.tsx      # Renderiza <RadarPage />
        │   ├── backlog/
        │   │   └── page.tsx      # Renderiza <BacklogPage />
        │   ├── studio/
        │   │   └── page.tsx      # Renderiza <StudioWorkspace /> (Estudio Vídeo · opt-in en Client Edition)
        │   ├── clients/
        │   │   └── page.tsx      # Renderiza <ClientsAdminPage />
        │   ├── assets/
        │   │   ├── page.tsx      # Renderiza <AssetsListPage />
        │   │   └── [slug]/page.tsx # Renderiza <AssetDetailPage />
        │   └── jobs/
        │       └── page.tsx      # Renderiza <JobsListPage />
        └── portal/               # Capa 4: Hub Multi-Tenant protegido SSR (launcher a Venom HQ)
            ├── layout.tsx        # Verifica getAuthenticatedSession() -> <PortalShell>
            └── page.tsx          # Renderiza <PortalProjectsPage />
```

---

## 5. Riesgos Técnicos y Restricciones Conocidas

1. **Variables `NEXT_PUBLIC_*` en Coolify:** deben marcarse como *Available at Buildtime* en Coolify para quedar embebidas en el bundle standalone de Next.js (`NODE_ENV` solo *Runtime* para no omitir `devDependencies` durante `next build`).
2. **Contratos entre dos repositorios:** rutas de `espadaworks-brain` versionadas (`/api/v1/...`) y validadas con Zod en `src/lib/brain/`.
3. **Separación estética:** layout de `/` (marca pública) y `/brain` (panel operativo) completamente desacoplados.
