import { z } from "zod";
export const Registration = z.object({ email: z.union([z.email(), z.literal("")]), password: z.string().min(10), full_name: z.string().trim().min(2),
  phone: z.string().regex(/^\+?[0-9]{9,15}$/), date_of_birth: z.iso.date(), consent: z.literal("on"), gender: z.enum(["", "female", "male"]),
  address: z.string().trim().max(200), city: z.string().trim().max(200), region: z.string().trim().max(200), occupation: z.string().trim().max(200), emergency_name: z.string().trim().max(200), emergency_phone: z.string().trim().max(200) });
export const Contact = z.object({ name: z.string().trim().min(2).max(100), email: z.email().max(200), phone: z.string().max(20),
  subject: z.string().trim().min(3).max(150), message: z.string().trim().min(10).max(3000) });
export const Application = z.object({ email: z.email(), password: z.string().min(10), full_name: z.string().trim().min(2),
  staff_role: z.enum(["dewel_admin", "clinical_coordinator", "clinician", "nurse", "programme_coordinator"]) });
