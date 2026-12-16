"use client";

import { keepFormSubmit } from "@/components/admin/useKeepForm";
import { useActionState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteInquiry, updateInquiry, type InquiryKind } from "@/app/admin/inquiry-actions";
import { INQUIRY_STATUS_LABEL } from "@/lib/format";
import { btnDanger, btnPrimary, inputCls, labelCls } from "@/components/admin/ui";

export function InquiryForm({ kind, id, status, notes, canDelete }: { kind: InquiryKind; id: string; status: string; notes: string; canDelete: boolean }) {
  const [state, action, pending] = useActionState(updateInquiry, { ok: false });
  const [deleting, start] = useTransition();
  const router = useRouter();
  return (
    <form onSubmit={keepFormSubmit(action)} className="space-y-4">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <div>
        <label htmlFor="status" className={labelCls}>Statut</label>
        <select id="status" name="status" defaultValue={status} className={inputCls}>
          {Object.entries(INQUIRY_STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="internal_notes" className={labelCls}>Notes internes</label>
        <textarea id="internal_notes" name="internal_notes" rows={6} defaultValue={notes} className={inputCls} />
        <p className="mt-1 text-xs text-cocoa-soft">Visibles uniquement par l&apos;équipe.</p>
      </div>
      {state.message ? <p role={state.ok ? "status" : "alert"} className="text-sm">{state.message}</p> : null}
      <div className="flex flex-wrap gap-2">
        <button className={btnPrimary} disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer le suivi"}</button>
        {canDelete ? (
          <button type="button" className={btnDanger} disabled={deleting}
            onClick={() => {
              if (!confirm("Supprimer définitivement cette demande et ses pièces jointes ?")) return;
              start(async () => { await deleteInquiry(kind, id); router.push(`/admin/demandes?onglet=${kind}`); });
            }}>
            Supprimer la demande
          </button>
        ) : null}
      </div>
    </form>
  );
}
