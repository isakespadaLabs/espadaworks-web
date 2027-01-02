# 🎨 Patrones de Diseño y Componentes Canónicos — `labs-web` (UI_PATTERNS.md)

> **Guía canónica AI-First de interfaz de usuario para `labs-web`.**
> **Versión:** 0.5 (Identidad propia 100% web, independiente de Gordite, optimizada para el indexador de `la-churreria`, white-label dinámico y Client-Ready by Design).

---

## 1. Identidad Visual Propia (Modo Noche + Modo Día)

`labs-web` tiene su propia identidad visual 100% web y no hereda el diseño de Gordite ni patrones de app móvil. Soporta **modo noche (oscuro técnico) y modo día (claro editorial)** desde el primer día mediante variables CSS de Tailwind/shadcn + `next-themes` con selector rápido en la interfaz. Se divide en dos superficies bajo una misma marca:

1. **Cara Pública (`/`):** limpia, sobria y orientada a autoridad técnica (Isaac Espada Labs, servicio gestionado de La Churrería y futuros productos).
2. **Panel Privado (`/brain/*`) y futuro Portal (`/portal/*`):** interfaz web operativa de alta claridad, diseñada para lectura rápida de activos, veredictos y radar.

---

## 2. Arquitectura UI AI-First + Compatibilidad con La Churrería

Para maximizar la precisión de los agentes (Antigravity + instancia propia de La Churrería):

1. **Rutas finas (`src/app/**/page.tsx`) -> Vistas en `src/components/<dominio>/*Page.tsx`:** evita mezclar lógica de enrutado Next.js con UI compleja y hace que cada pantalla sea localizable por `@tag:ui:screen` y `@tag:flow:*`.
2. **Primitivos canónicos en `src/components/ui/`:** botones, modales, inputs, tablas y tarjetas base (shadcn/ui) viven aquí y nunca se duplican inline.
3. **Sufijos web reconocidos por `la-churreria/src/indexer.ts`:**
   - `*Page.tsx` -> Vistas/pantallas web (`@tag:ui:screen`).
   - `*Modal.tsx` / `*Shell.tsx` -> Modales y shells de diálogo/layout (`@tag:ui:modal`).
   - `*Sheet.tsx` -> Paneles laterales deslizables web, solo si se utilizan (`@tag:ui:bottom-sheet`).
   - `*Card.tsx` -> Tarjetas de activo, job, veredicto o alerta (`@tag:ui:card`).
   - `*Selector.tsx` / `*Dropdown.tsx` -> Selectores y filtros (`@tag:ui:dropdown`).
   - `*Button.tsx` -> Botones/CTAs especializados (`@tag:ui:button`).
   - `*Input.tsx` / `*Field.tsx` -> Campos de formulario (`@tag:ui:input`).
   - `*Chart.tsx` -> Gráficas de consumo, actividad o métricas (`@tag:ui:chart`).
   - Resto de componentes reutilizables -> `@tag:ui:component`.
   - *(Evitar sufijos no mapeados como `*View.tsx`, `*Popup.tsx`, `*Dialog.tsx` o `*Drawer.tsx`.)*
4. **Frontera Server/Client clara:** los `*Page.tsx` pueden recibir datos precargados por Server Component y delegar la interactividad a subcomponentes `'use client'` pequeños (< 300 líneas).

---

## 3. Reglas Base de Interacción Web

1. **Estados explícitos:** toda operación asíncrona debe cubrir `loading`, `success`, `empty` y `error`.
2. **Feedback inmediato:** deshabilitar acciones destructivas o duplicadas mientras están en curso.
3. **Responsive web:** `/brain` optimizado para escritorio y usable desde navegador móvil.
4. **Inventario vivo de componentes canónicos (Capa 1):**
   - `src/components/ui/EspadaWorksLogo.tsx` (`@tag:ui:component`) — Emblema oficial de EspadaWorks en alta resolución (`/public/brand/espadaworks-avatar-{dark,light}.jpg`, cambio automático Modo Día/Noche) + favicon `src/app/icon.jpg` y metadatos OpenGraph/Twitter en `src/app/layout.tsx`.
   - `src/components/ui/ThemeProvider.tsx` — Proveedor `next-themes` (Modo Noche / Modo Día).
   - `src/components/ui/ThemeToggleButton.tsx` (`@tag:ui:button`) — Selector canónico de tema.
   - `src/components/ui/ActionButton.tsx` (`@tag:ui:button`) — Botón con variantes (`primary`, `secondary`, `ghost`, `danger`) y estado `loading`.
   - `src/components/ui/SurfaceCard.tsx` (`@tag:ui:card`) — Contenedor de superficie canónico.
   - `src/components/ui/StatusBadge.tsx` (`@tag:ui:component`) — Insignia semántica (`neutral`, `success`, `warning`, `danger`, `info`).
   - `src/components/ui/DialogModal.tsx` (`@tag:ui:modal`) — Envoltorio canónico de modal web.
   - `src/components/shell/BrainShell.tsx` (`@tag:ui:modal`) — Navegación privada de `/brain/*` (escritorio y móvil) sincronizada con `GET /api/v1/system/capabilities` (marca dinámica, enlace `/brain/mailboxes`, `/brain/studio` en `founder` o cuando `studio` está habilitado, acceso externo **Cristal 3D Venom** si `VENOM_MONITOR_URL` está configurada, y ocultación de Pack Agencia / `Volver a la web` en `BRAIN_EDITION=client`).
   - `src/components/inbox/VerdictBadge.tsx` (`@tag:ui:component`) — Insignias canónicas de veredicto (`VerdictBadge`) y calidad de extracción (`ExtractionQualityBadge`).
   - `src/components/inbox/GoldenEvalControl.tsx` (`@tag:ui:component`) — Control de 3 estados (no marcado, marcado activo con estrella amarilla, marcado deprecado) y 4 acciones (marcar, deprecar, reactivar, eliminar con confirmación `window.confirm`) en `/brain/inbox/[id]`.
   - `src/components/inbox/GoldenEvalsPanel.tsx` (`@tag:ui:panel`) — Pestaña **⭐ Golden Evals** dentro de `/brain/inbox`: selector de Tier (`C/B/A`) o modelo concreto de `brain_model_routing` (derivando el `tier` veraz según coste del modelo), ejecución con motivos del modelo y diagnóstico ámbar separado cuando el veredicto acierta pero fallan los activos (`Jaccard < 0.5`), corte preventivo Cloudflare e historial de pasadas.
   - `src/components/inbox/GoldenEvalCaseCard.tsx` (`@tag:ui:card`) — Tarjeta de caso Golden Eval con edición rápida de veredicto esperado y chips dinámicos clicables de activos afectados (auto-limpiados en `DISCARD`/`NEW_PRODUCT_IDEA`), banner ámbar de desajuste de activos, archivado/reactivación (`is_active`), eliminación y aviso visual de vigencia (`>90 días`).
   - `src/components/inbox/AnalysisCorrectionForm.tsx` (`@tag:ui:component`) — Formulario de corrección de criterio en `/brain/inbox/[id]` con veredicto esperado, chips dinámicos clicables de activos impactados (auto-limpiados en `DISCARD`/`NEW_PRODUCT_IDEA`), lección/razón y captura/sincronización opcional hacia `brain_eval_cases`.
   - `src/components/inbox/AnalysisCriticCard.tsx` (`@tag:ui:card`) — Bloques modulares de la ficha `/brain/inbox/[id]`: resumen ejecutivo (`AnalysisSummaryCard`), tarjeta del Abogado del Diablo (`AnalysisCriticCard`), **tarjeta espejo del hemisferio creativo (`AnalysisAlterEgoCard` · `🧪 Ricky · ¿Y si...?`)**, activos impactados (`AnalysisMatchedAssetsCard`) y evidencias/pasos (`AnalysisEvidenceSections`).
   - `src/components/radar/RadarBadges.tsx` (`@tag:ui:component`) — Insignias de relevancia (`RadarRelevanceBadge`) y acción recomendada (`RadarActionBadge`).
   - `src/components/radar/RadarBriefingCard.tsx` (`@tag:ui:card`) — Tarjeta del briefing diario con selector de historial y disparo manual.
   - `src/components/radar/RadarItemCard.tsx` (`@tag:ui:card`) — Tarjeta individual de señal del Radar con acciones `Fuente`, `Profundizar / Ver análisis profundo`, **`Reanalizar` en vivo**, `A Backlog` y `Descartar`.
   - `src/components/radar/RadarMailboxesCard.tsx` (`@tag:ui:panel`) — Pestaña autoservicio de Buzones IMAP Multi-Cuenta en `/brain/radar` (prueba de conexión, toggle activo/briefing `08:30`, vista previa del resumen privado traducido a español llano con insignia de importancia `0–100` y botón 1 clic `Al Backlog`).
   - `src/components/radar/RadarMailboxForm.tsx` (`@tag:ui:form`) — Formulario de alta/edición de buzón IMAP con presets (Gmail, Outlook/M365, iCloud, Zoho, IMAP propio) y enlace directo a la página oficial de Contraseña de Aplicación de cada proveedor.
   - `src/components/radar/RadarSourcesCard.tsx` (`@tag:ui:card`) — Gestión CRUD de fuentes RSS/GitHub y simulador de newsletters.
   - `src/components/backlog/BacklogBadges.tsx` (`@tag:ui:component`) — Insignias de estado y categoría del Backlog Unificado (`Bug App`, `Idea App`, `Negocio`, `Seguridad` + técnicos).
   - `src/components/backlog/BacklogCreateModal.tsx` (`@tag:ui:modal`) — Modal de creación manual de propuesta en Backlog (soporta categorías cliente y activos opcionales).
   - `src/components/backlog/BacklogDetailModal.tsx` (`@tag:ui:modal`) — Modal de detalle completo para tarjetas Kanban con selector rápido de columna (`Por decidir` → `Hechas`, sin lanzar Venom automáticamente) y `BacklogItemCard` embebido.
   - `src/components/backlog/BacklogKanbanBoard.tsx` (`@tag:ui:component`) — Tablero Kanban de 5 columnas (`Por decidir`, `Aprobadas`, `En curso`, `PR lista`, `Hechas`) con drag-and-drop optimista, rollback ante error y cajón opcional de descartadas.
   - `src/components/backlog/BacklogKanbanCard.tsx` (`@tag:ui:card`) — Tarjeta Kanban compacta arrastrable con categoría, `👥 Nx`, prioridad `P0–P100`, insignia `📣 Changelog/versión`, enlace PR, indicador Comanda y avance rápido de fase.
   - `src/components/backlog/BacklogChangelogCard.tsx` (`@tag:ui:card`) — Panel desplegable de Changelog público multi-idioma (toggle público, versión objetivo, título/descripción pública ES, vista previa ES/EN/DE/PT/JA y botón 1 clic `Traducir 5 idiomas (0 €)`).
   - `src/components/backlog/BacklogGovernanceCard.tsx` (`@tag:ui:card`) — Panel de gobernanza CTO de alto impacto (firma/solicitud de visto bueno técnico EspadaWorks, ámbito técnico, ejecutor IA/Híbrido/Manual y selección en 1 clic de `decision_proposals` ante dudas IA).
   - `src/components/backlog/BacklogItemCard.tsx` (`@tag:ui:card`) — Tarjeta de decisión con badge `👥 Nx reportes`, transiciones, descarte con lección opcional, `BacklogGovernanceCard` (`isCto` fail-closed), `BacklogChangelogCard` (con estados ocupados independientes) y editor/generador de Comanda Venom (soporta `embedded` y `defaultExpanded`).
   - `src/components/backlog/BacklogPage.tsx` (`@tag:ui:screen`) — Bandeja Unificada `/brain/backlog` con selector **Kanban | Lista** persistido en `localStorage`, filtro por categoría (`Reportes App` / `Negocio` / `Técnico`), tolerancia a `assets` desactivado en Client Edition y botón 1 clic **🛡️ Auditar CVEs** (`POST /api/v1/security/scan`).
   - `src/components/assets/AssetReposCard.tsx` (`@tag:ui:card`) — Gestor de repositorios Git vinculados (`repo_refs`) y botón de sincronización `[AUTO-GIT]` a 0 €.
   - `src/components/public/LeadRequestForm.tsx` (`@tag:ui:component`) — Formulario comercial autenticado con correo bloqueado al JWT verificado (exige cuenta para evitar spam).
   - `src/components/clients/ClientProjectAdminCard.tsx` (`@tag:ui:card`) — Ficha comercial Owner de cliente contratado (`service_name`, `venom_version`, `control_panel_url` y accesos a `/portal`).
   - `src/components/portal/PortalShell.tsx` (`@tag:ui:modal`) — Layout aislado del Hub de Servicios Contratados (`/portal`) con acceso directo **`Volver a la web`** (`href="/"`).
   - `src/components/assistant/AssistantPage.tsx` (`@tag:ui:panel`) — Historial persistente de Telegram Voz y chat directo en `/brain/assistant` con barra de cita (*Reply*), respeto al canal de sesión activo y recarga en vivo de acciones pendientes.
   - `src/components/assistant/AssistantMessageBubble.tsx` (`@tag:ui:component`) — Burbuja de mensaje con traza de herramientas, botones dinámicos (`approve_action` / `follow_up` / `reject_action`) con estado resuelto atenuado, botón **Responder** y limpieza de HTML heredado.
   - `src/components/assistant/LivingBrainPanel.tsx` (`@tag:ui:panel`) — Panel de Capa 6 en `/brain/assistant`: pestañas *Aprobaciones*, ***Skills***, ***MCP***, *Working Memory*, *Memoria Episódica* y *Tiers IA*, más acciones rápidas **`Backup JSON`** (descarga 1 clic) y **`Restaurar`** (abre `BackupRestoreModal.tsx`).
   - `src/components/assistant/SkillsTab.tsx` (`@tag:ui:component`) — Gestor de Skills Declarativas (`brain_skills`) con filtros por estado/privacidad, pausa/activación, borrado, apertura de editor e importar/exportar Packs JSON `public_safe`.
   - `src/components/assistant/SkillEditorForm.tsx` (`@tag:ui:form`) — Editor Markdown de playbooks declarativos con normalización de slug (sin guion final en 80 chars), clamping de `allowed_tools`, nota de convención `{{NOMBRE_VARIABLE}}`, selector `public_safe`/`private_only` y toggle `requires_approval`.
   - `src/components/assistant/McpServersTab.tsx` (`@tag:ui:component`) — Pestaña autoservicio de servidores MCP dinámicos (`brain_mcp_servers`) con sincronización en vivo, pausa/activación, eliminación, enlace directo **`Abrir Cristal 3D`** para servidores Venom e inspector desplegable del catálogo de herramientas (`Lectura` vs `Escritura · HITL`).
   - `src/components/assistant/McpServerForm.tsx` (`@tag:ui:form`) — Formulario de alta/edición de servidor MCP remoto con presets (Stripe, Notion, Linear, Zapier MCP, MCP propio), cifrado AES-256-GCM (exigiendo nuevo secreto al cruzar `custom_headers` ↔ `bearer`/`api_key_header`), política HITL y privacidad `public_safe`/`private_only`.
   - `src/components/assistant/ApprovalsTab.tsx` (`@tag:ui:component`) — Lista de aprobaciones *Interrupt-and-Resume* con filtro pendientes/historial, badges de estado y botones de ejecución/descarte.
   - `src/components/assistant/BackupRestoreModal.tsx` (`@tag:ui:modal`) — Modal de recuperación de desastres en 2 pasos: subida de snapshot `.json` → verificación `dry_run` (SHA-256 y conteo por tabla incl. `brain_skills`) → confirmación explícita con regeneración de embeddings `0 €`.
   - `src/components/assistant/WorkingMemoryTab.tsx` (`@tag:ui:component`) — Editor de secciones de Working Memory con protección de borradores modificados y formulario para crear nuevos bloques.
   - `src/components/assistant/EpisodicMemoryTab.tsx` (`@tag:ui:component`) — Visor de recuerdos episódicos (`pgvector` 0 €) con borrado individual y botón *Reflexionar conversación*.
   - `src/components/assistant/ProcessTiersTab.tsx` (`@tag:ui:component`) — Gestor visual de Tiers por proceso (`C/B/A` editables con candado *in-flight* anti-doble-clic) dividido en procesos del Brain + sección dedicada **Fábrica de Código Venom** (`venom.architect`, `venom.developer`, `venom.qa_critic`).
   - `src/components/assistant/VoiceSettingsBar.tsx` (`@tag:ui:controls`) — Selector de voz neural española, velocidad, modo de respuesta y reproductor **Probar voz**.
   - `src/components/presales/ActiveTaskBanner.tsx` (`@tag:ui:component`) — Banner de progreso asíncrono en `/brain/presales` con botón rojo **Detener proceso** real (`AbortSignal`) y recuperación tras `F5`.
   - `src/components/presales/MockupPreviewFrame.tsx` (`@tag:ui:component`) — Visor `<iframe sandbox="allow-scripts">` con guarda `__labsNavGuard`, selector Escritorio/Móvil y pantalla completa para maquetas visuales.
   - `src/components/presales/PresalesTierSelector.tsx` (`@tag:ui:component`) — Selector compacto de potencia IA (`Tier C Base`, `Tier B Pro`, `Tier A Opus`) con coste orientativo y hueco informativo `Tier S (Venom)`.
   - `src/components/presales/PresalesUrlForm.tsx` (`@tag:ui:component`) — Formulario **Web** para prospección saliente y generación de maqueta asíncrona con selector de Tier.
   - `src/components/presales/PresalesInstagramForm.tsx` (`@tag:ui:component`) — Formulario híbrido **Instagram** (Vía A: 1–3 capturas por subida o `Ctrl+V` con compresión Canvas fondo blanco → Vision `0 €` + Vía B: `@usuario`/URL con estado en vivo de `APIFY_API_TOKEN`).
   - `src/components/presales/PresalesInstagramDmBox.tsx` (`@tag:ui:card`) — Tarjeta solo Owner para copiar en 1 clic el borrador de DM de Instagram (con sustitución automática de `[ENLACE_PREVIEW]` al activar `/preview/[token]` y fallback de portapapeles).
   - `src/components/presales/PresalesLeadForm.tsx` (`@tag:ui:component`) — Formulario **Solicitud** para generar estimación desde un lead existente (incl. subida `.md`/`.txt` y modo NDA zero-retention).
   - `src/components/presales/PresalesProposalsList.tsx` (`@tag:ui:component`) — Lista de propuestas generadas y selección activa en `/brain/presales`.
   - `src/components/presales/PresalesBudgetBox.tsx` (`@tag:ui:component`) — Editor de rango económico privado (EUR/USD) y control de visibilidad para cliente.
   - `src/components/presales/PresalesShareBar.tsx` (`@tag:ui:card`) — Barra Owner para crear, copiar para WhatsApp, abrir y revocar enlaces de presentación sin login `/preview/[token]`.
   - `src/components/presales/PresalesProposalEditor.tsx` (`@tag:ui:card`) — Editor Owner de estimación pre-venta, etiqueta dinámica Web/Perfil Instagram, `PresalesInstagramDmBox`, rango orientativo privado/opt-in, selector compacto de Tier con CTAs `(Tier X)` en regeneración/hotfixes y publicación en `/portal`.
   - `src/components/presales/PresalesStudioPage.tsx` (`@tag:ui:screen`) — Estudio privado `/brain/presales` con 3 entradas (**Web**, **Instagram** y **Solicitud**), estado de capacidades Apify, recuperación tras `F5` seleccionando la propuesta creada y Tier inicial sincronizado con `brain_process_tiers`.
   - `src/components/presales/PublicPreviewPage.tsx` (`@tag:ui:screen`) — Presentación pública sin login `/preview/[token]` con maqueta interactiva, auditoría/alcance y CTA comercial.
   - `src/components/portal/ClientProposalCard.tsx` (`@tag:ui:card`) — Tarjeta de propuesta y maqueta interactiva publicada dentro de `/portal`.
   - `src/components/studio/StudioWorkspace.tsx` (`@tag:ui:panel`) — Panel principal de `/brain/studio`: selector `Proyecto → N Cuentas`, navegación semanal ISO (`shiftIsoWeek`), badges de Drive/Worker/MCP, banners globales de error con recuperación `Reintentar`, generación IA (`Tier C/B/A`, `replace_planned`) con guarda de secuencia anti-race, borrado de canal con limpieza inmediata de piezas `CASCADE` y disparo manual de Stories.
   - `src/components/studio/StudioProjectModal.tsx` (`@tag:ui:modal`) — Modal canónico (`DialogModal`) para crear Proyectos (objetivo, nicho, referentes, anti-copia, Drive raíz, Memoria Viva) y Cuentas/Canales (plataforma, perfil `short`/`raw`/`promo`, cadencia semanal y días preferidos) con reset automático en `useEffect([mode])` y cierre bloqueado durante guardado.
   - `src/components/studio/StudioPieceCard.tsx` (`@tag:ui:card`) — Tarjeta compacta de rodaje: franja de gancho 1-línea (`#1/#2/#3`), lista directa de `StudioShotRow`, fila ultra-compacta para Stories y barra Drive/Editor.
   - `src/components/studio/StudioShotRow.tsx` (`@tag:ui:component`) — Fila por clip (duración, tipo, plano, qué decir) con subida resumable directa a Google Drive (`%` en vivo) que cambia la fila a verde al subir.
   - `src/components/studio/StudioPieceRenderPanel.tsx` (`@tag:ui:panel`) — Barra inferior compacta de Drive (`Abrir Drive`, `Sincronizar Drive`), botón `Enviar al Editor`, vídeo generado y caja de correcciones `v1→vN`.

## 🏛️ Componentes Canónicos Detectados por La Churrería

> Actualizado automáticamente por el Arquitecto de La Churrería.

### DialogModal (`@tag:ui:modal`)
- **Importación:** `import { DialogModal } from '@/components/ui/DialogModal';`
- **Props:** `{ open: boolean; title: string; description?: string; size?: 'md' | 'xl'; onClose: () => void; children: ReactNode; }`
- **Regla Mandatoria:** Envoltorio canónico de modal web para formularios de creación y edición (incluye scroll vertical interno `max-h-[90vh]`, cierre con `Escape` y clic en backdrop). Respeta estrictamente las props declaradas ({ open: boolean; title: string; description?: string; size?: 'md' | 'xl'; onClose: () => void; children: ReactNode; }); NO pases props inexistentes como `footer`.

