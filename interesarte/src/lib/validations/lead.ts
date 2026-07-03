import { z } from "zod";

// Validación del formulario de contacto / lead (docs/architecture.md §3).
export const leadSchema = z.object({
  name: z.string().min(2, "El nombre es obligatorio").max(120),
  phone: z
    .string()
    .min(6, "Teléfono inválido")
    .max(20)
    .regex(/^[+\d\s()-]+$/, "Teléfono inválido"),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  message: z.string().max(2000).optional(),
  propertyId: z.string().optional(),
  source: z.enum(["FORM", "WHATSAPP_CLICK"]).default("FORM"),
});

export type LeadInput = z.infer<typeof leadSchema>;
