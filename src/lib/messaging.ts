// Connection point for approved SMS, email and WhatsApp providers. None is configured, so nothing is sent.
export type Channel = "sms" | "email" | "whatsapp";
export type SendResult = { status: "not_configured" } | { status: "accepted"; providerId: string } | { status: "failed"; reason: string };
export interface Provider { send(to: string, text: string): Promise<SendResult> }
const providers: Partial<Record<Channel, Provider>> = {};
export async function send(channel: Channel, to: string, text: string): Promise<SendResult> {
  return providers[channel]?.send(to, text) ?? { status: "not_configured" };
}
