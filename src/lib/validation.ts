
import { z } from "zod";

const Password = z.string().min(10).max(128);

export const Registration = z.object({
  email: z.union([z.email(), z.literal("")]),
  password: Password,
  confirm_password: Password,
  full_name: z.string().trim().min(2).max(150),
  phone: z.string().regex(/^\+?[0-9]{9,15}$/),
  date_of_birth: z.iso.date(),
  consent: z.literal("on"),
  gender: z.enum(["", "female", "male"]),
  address: z.string().trim().max(200),
  city: z.string().trim().max(200),
  region: z.string().trim().max(200),
  occupation: z.string().trim().max(200),
  emergency_name: z.string().trim().max(200),
  emergency_phone: z.string().trim().max(200),
}).refine((data) => data.password === data.confirm_password, {
  message: "Passwords do not match.",
  path: ["confirm_password"],
});

export const Contact = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email().max(200),
  phone: z.string().max(20),
  subject: z.string().trim().min(3).max(150),
  message: z.string().trim().min(10).max(3000),
});

export const Application = z.object({
  email: z.email(),
  password: Password,
  confirm_password: Password,
  full_name: z.string().trim().min(2).max(150),
  staff_role: z.enum(["clinician", "nurse"]),
}).refine((data) => data.password === data.confirm_password, {
  message: "Passwords do not match.",
  path: ["confirm_password"],
});
