/**
 * @file page.tsx
 * @module mailboxes
 * @tags @tag:ui:screen @tag:flow:mailbox-digest @tag:data:brain_mailboxes
 * @summary Página dedicada de buzones IMAP autoservicio (accesible tanto en Founder Edition como en Client Edition).
 */
import { RadarMailboxesCard } from '@/components/radar/RadarMailboxesCard';

export default function BrainMailboxesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Buzones de Correo IMAP</h1>
        <p className="mt-1 text-sm text-fg-muted">
          Conecta tus cuentas de Gmail, Outlook, iCloud, Zoho o IMAP propio para recibir resúmenes
          privados en el Briefing matinal (08:30) y en Telegram sin marcar nada como leído.
        </p>
      </div>
      <RadarMailboxesCard />
    </div>
  );
}
