/** Provider adapters. Secrets are server-side only. A send is accepted only when the API returns a message ID. */
export type Channel = "sms" | "whatsapp" | "email";
export type SendResult = { accepted: true; provider: string; messageId: string } | { accepted: false; provider: string; reason: string };
export async function sendNotification(input: { channel: Channel; to: string; subject?: string; body: string }): Promise<SendResult> {
  if (input.channel === "email") {
    const key = process.env.RESEND_API_KEY; const from = process.env.RESEND_FROM_EMAIL;
    if (!key || !from) return { accepted: false, provider: "resend", reason: "Email provider is not configured." };
    const response = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ from, to: [input.to], subject: input.subject || "DEWEL notification", text: input.body }) });
    const data = await response.json().catch(() => ({}));
    return response.ok && data.id ? { accepted: true, provider: "resend", messageId: data.id } : { accepted: false, provider: "resend", reason: data.message || `Provider returned ${response.status}.` };
  }
  const sid = process.env.TWILIO_ACCOUNT_SID; const token = process.env.TWILIO_AUTH_TOKEN; const from = input.channel === "whatsapp" ? process.env.TWILIO_WHATSAPP_FROM : process.env.TWILIO_SMS_FROM;
  if (!sid || !token || !from) return { accepted: false, provider: "twilio", reason: `${input.channel} provider is not configured.` };
  const form = new URLSearchParams({ To: input.channel === "whatsapp" ? `whatsapp:${input.to.replace(/^whatsapp:/,"")}` : input.to, From: from, Body: input.body });
  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, { method: "POST", headers: { Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`, "Content-Type": "application/x-www-form-urlencoded" }, body: form });
  const data = await response.json().catch(() => ({}));
  return response.ok && data.sid ? { accepted: true, provider: "twilio", messageId: data.sid } : { accepted: false, provider: "twilio", reason: data.message || `Provider returned ${response.status}.` };
}
