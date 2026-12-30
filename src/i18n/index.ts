import { messages } from "./messages";
import { cookies } from "next/headers";
export const languages = { en: "English", am: "አማርኛ", om: "Afaan Oromoo" } as const;
// am and om are drafts: a professional translator must review them
export const text = {
  en: { about: "About", services: "Services", education: "Health education", contact: "Contact", login: "Log in", register: "Register", note: "" },
  am: { about: "ስለ እኛ", services: "አገልግሎቶች", education: "የጤና ትምህርት", contact: "ያግኙን", login: "ግቡ", register: "ይመዝገቡ", note: "Draft Amharic translation, awaiting professional review. Some text is still in English." },
  om: { about: "Waa'ee keenya", services: "Tajaajiloota", education: "Barnoota fayyaa", contact: "Nu quunnamaa", login: "Seeni", register: "Galmaa'i", note: "Draft Afaan Oromoo translation, awaiting professional review. Some text is still in English." },
};
export async function getLang(): Promise<keyof typeof text> {
  const v = (await cookies()).get("lang")?.value;
  return v === "am" || v === "om" ? v : "en";
}
export async function getT() {
  const lang = await getLang();
  return (s: string) => (lang === "en" ? s : (messages[s]?.[lang === "am" ? 0 : 1] ?? s));
}
