import { z } from "zod";

const phone = z
  .string()
  .trim()
  .min(6, "Numéro de téléphone trop court")
  .max(30)
  .regex(/^[+()\d\s.-]+$/, "Numéro de téléphone invalide");
const optionalText = (max: number) => z.string().trim().max(max).optional().transform((v) => v || undefined);
const optionalInt = (min: number, max: number) =>
  z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? Number(v) : undefined))
    .refine((v) => v === undefined || (Number.isInteger(v) && v >= min && v <= max), `Nombre entre ${min} et ${max}`);

export const contactSchema = z
  .object({
    full_name: z.string().trim().min(2, "Indiquez votre nom").max(120),
    email: z.union([z.literal(""), z.string().trim().email("Adresse e-mail invalide")]).optional(),
    phone: z.union([z.literal(""), phone]).optional(),
    subject: optionalText(160),
    message: z.string().trim().min(5, "Votre message est trop court").max(5000),
    product_slug: optionalText(120),
    consent: z.literal("on", { message: "Merci d'accepter le traitement de vos données pour être recontacté(e)." }),
  })
  .refine((d) => Boolean(d.email || d.phone), { message: "Indiquez un e-mail ou un téléphone", path: ["email"] });

export const quoteSchema = z.object({
  request_type: z.enum(["evenement", "entreprise", "personnalisation", "coffret", "produit", "autre"]).default("evenement"),
  full_name: z.string().trim().min(2, "Indiquez votre nom").max(120),
  company: optionalText(160),
  phone,
  email: z.union([z.literal(""), z.string().trim().email("Adresse e-mail invalide")]).optional(),
  event_type: optionalText(120),
  event_date: z
    .string()
    .optional()
    .transform((v) => v || undefined)
    .refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), "Date invalide")
    .refine((v) => !v || new Date(v) >= new Date(new Date().toDateString()), "La date doit être à venir"),
  guest_count: optionalInt(1, 100000),
  quantity: optionalInt(1, 1000000),
  products_wanted: optionalText(1000),
  budget: optionalText(120),
  colors: optionalText(300),
  customization: optionalText(2000),
  message: optionalText(5000),
  product_slug: optionalText(120),
  consent: z.literal("on", { message: "Merci d'accepter le traitement de vos données pour être recontacté(e)." }),
});

export const boxRequestSchema = z.object({
  full_name: z.string().trim().min(2, "Indiquez votre nom").max(120),
  phone,
  email: z.union([z.literal(""), z.string().trim().email("Adresse e-mail invalide")]).optional(),
  box_slug: z.string().trim().min(1).max(120),
  composition: z.string().max(5000),
  options: z.string().max(2000).optional(),
  gift_message: optionalText(1000),
  event_date: optionalText(20),
  message: optionalText(2000),
  consent: z.literal("on", { message: "Merci d'accepter le traitement de vos données pour être recontacté(e)." }),
});

export type FormState = {
  ok: boolean;
  message?: string;
  errors?: Record<string, string>;
};

export function zodErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
