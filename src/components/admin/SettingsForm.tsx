"use client";

import { keepFormSubmit } from "@/components/admin/useKeepForm";
import { useActionState, useState } from "react";
import { saveSettings } from "@/app/admin/settings-actions";
import type { SettingGroup } from "@/lib/admin/settings-schema";
import type { Media } from "@/lib/types";
import { MediaField } from "@/components/admin/ResourceForm";
import { btnPrimary, inputCls, labelCls } from "@/components/admin/ui";

export function SettingsForm({ group, value, media }: { group: SettingGroup; value: Record<string, unknown>; media: Record<string, Media> }) {
  const [state, action, pending] = useActionState(saveSettings, { ok: false });
  const [mediaValues, setMediaValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(group.fields.filter((f) => f.type === "media").map((f) => [f.name, String(value[f.name] ?? "")])),
  );
  const id = (n: string) => `${group.key}-${n}`;
  return (
    <form onSubmit={keepFormSubmit(action)} className="space-y-4" noValidate>
      <input type="hidden" name="_group" value={group.key} />
      <div className="grid gap-4 md:grid-cols-2">
        {group.fields.map((f) => {
          const v = value[f.name];
          const err = state.errors?.[f.name];
          const describedBy = [f.help ? id(f.name) + "-help" : "", err ? id(f.name) + "-err" : ""].filter(Boolean).join(" ") || undefined;
          const foot = (
            <>
              {f.help ? <p id={id(f.name) + "-help"} className="mt-1 text-xs text-cocoa-soft">{f.help}</p> : null}
              {err ? <p id={id(f.name) + "-err"} className="mt-1 text-xs text-[#7d2430]">{err}</p> : null}
            </>
          );
          if (f.type === "bool")
            return (
              <div key={f.name} className="md:col-span-2">
                <label className="flex items-start gap-3 text-sm">
                  <input type="checkbox" name={f.name} defaultChecked={Boolean(v)} className="mt-0.5 size-4 accent-cocoa" aria-describedby={describedBy} />
                  <span>{f.label}</span>
                </label>
                {foot}
              </div>
            );
          if (f.type === "media")
            return (
              <div key={f.name}>
                <p className={labelCls}>{f.label}</p>
                <MediaField name={f.name} value={mediaValues[f.name]} onChange={(nv) => setMediaValues((m) => ({ ...m, [f.name]: nv ?? "" }))} initial={media[String(v)]} folder="identite" accept="image" />
                {foot}
              </div>
            );
          if (f.type === "color")
            return (
              <div key={f.name}>
                <label htmlFor={id(f.name)} className={labelCls}>{f.label}</label>
                <div className="flex items-center gap-2">
                  <input type="color" aria-label={`${f.label} (sélecteur)`} defaultValue={String(v ?? "#000000")} className="h-10 w-12 rounded-sm border border-line"
                    onChange={(e) => { const t = document.getElementById(id(f.name)) as HTMLInputElement; t.value = e.target.value.toUpperCase(); }} />
                  <input id={id(f.name)} name={f.name} defaultValue={String(v ?? "")} className={inputCls} pattern="#[0-9a-fA-F]{6}" aria-describedby={describedBy} />
                </div>
                {foot}
              </div>
            );
          if (f.type === "select")
            return (
              <div key={f.name}>
                <label htmlFor={id(f.name)} className={labelCls}>{f.label}</label>
                <select id={id(f.name)} name={f.name} defaultValue={String(v ?? "")} className={inputCls}>{f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
                {foot}
              </div>
            );
          const isArea = f.type === "textarea";
          const def = Array.isArray(v) ? v.join(", ") : String(v ?? "");
          return (
            <div key={f.name} className={isArea ? "md:col-span-2" : ""}>
              <label htmlFor={id(f.name)} className={labelCls}>{f.label}</label>
              {isArea ? (
                <textarea id={id(f.name)} name={f.name} defaultValue={def} rows={f.name === "body" ? 10 : 3} className={inputCls} aria-invalid={Boolean(err)} aria-describedby={describedBy} />
              ) : (
                <input id={id(f.name)} name={f.name} defaultValue={def} type={f.type === "list" ? "text" : f.type} className={inputCls} aria-invalid={Boolean(err)} aria-describedby={describedBy} />
              )}
              {foot}
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-4">
        <button className={btnPrimary} disabled={pending}>{pending ? "Enregistrement…" : `Enregistrer « ${group.title} »`}</button>
        {state.message ? <p role={state.ok ? "status" : "alert"} className={`text-sm ${state.ok ? "text-pistachio-deep" : "text-[#7d2430]"}`}>{state.message}</p> : null}
      </div>
    </form>
  );
}
