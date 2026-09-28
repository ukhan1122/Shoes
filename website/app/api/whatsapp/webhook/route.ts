import {createClient} from "@sanity/client";
import {NextResponse} from "next/server";

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID?.trim();
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET?.trim() || "production";
const sanityToken = process.env.SANITY_API_TOKEN?.trim();

interface WebhookMessage {
  from?: string;
  type?: string;
  text?: {body?: string};
}

interface WebhookChange {
  value?: {messages?: WebhookMessage[]};
}

interface WebhookPayload {
  entry?: Array<{changes?: WebhookChange[]}>;
}

function normalizePhone(phone: string) {
  const digits = phone.trim().replace(/[^\d+]/g, "").replace(/^\+/, "");
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("92")) return digits;
  if (digits.startsWith("0")) return `92${digits.slice(1)}`;
  return digits;
}

function normalizeOrderId(value: string) {
  return value
    .trim()
    .replace(/^#+/, "")
    .replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9-]+$/g, "")
    .toUpperCase();
}

function isStatusQuestion(message: string) {
  return (
    /\b(order|status|track|where)\b/i.test(message) ||
    /\b[A-Z0-9]{6,}-[A-Z0-9]{3,}\b/i.test(message)
  );
}

function extractOrderId(message: string) {
  const match = message.match(/[#\s]*([a-z0-9]{6,}-[a-z0-9]{3,})/i);
  return match ? normalizeOrderId(match[1]) : null;
}

async function sendWhatsAppMessage(to: string, body: string) {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (!accessToken) throw new Error("WHATSAPP_ACCESS_TOKEN is not configured");
  if (!phoneNumberId) throw new Error("WHATSAPP_PHONE_NUMBER_ID is not configured");

  const response = await fetch(`https://graph.facebook.com/v22.0/${phoneNumberId}/messages`, {
    method: "POST",
    headers: {Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json"},
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "text",
      text: {body},
    }),
  });
  if (!response.ok) {
    throw new Error(`WhatsApp returned ${response.status}: ${await response.text()}`);
  }
}

function getSanityClient() {
  if (!projectId || !sanityToken) throw new Error("Sanity is not configured");
  return createClient({
    projectId,
    dataset,
    apiVersion: "2024-01-01",
    token: sanityToken,
    useCdn: false,
    perspective: "published",
  });
}

async function logMessage(phone: string, message: string, direction: "in" | "out") {
  await getSanityClient().create({
    _type: "whatsappMessage",
    phone,
    message,
    direction,
    timestamp: new Date().toISOString(),
  });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  if (
    mode === "subscribe" &&
    token === process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN?.trim() &&
    challenge
  ) {
    return new Response(challenge, {status: 200});
  }
  return NextResponse.json({error: "Webhook verification failed"}, {status: 403});
}

export async function POST(request: Request) {
  let payload: WebhookPayload;
  try {
    payload = (await request.json()) as WebhookPayload;
  } catch {
    return NextResponse.json({error: "Invalid webhook body"}, {status: 400});
  }

  const changes = payload.entry?.flatMap((entry) => entry.changes ?? []) ?? [];
  for (const change of changes) {
    const messages = change.value?.messages ?? [];
    for (const incoming of messages) {
      const phone = normalizePhone(String(incoming.from ?? ""));
      const text = incoming.type === "text" ? String(incoming.text?.body ?? "").trim() : "";
      if (!phone || !text) continue;

      try {
        await logMessage(phone, text, "in");
        let reply = "Thanks for reaching out! Our team will get back to you shortly.";
        if (isStatusQuestion(text)) {
          const client = getSanityClient();
          const orders = await client.fetch<Array<{orderId: string; phone: string; status: string}>>(
            `*[_type == "order"] | order(createdAt desc)[0...50]{orderId, phone, status}`,
          );
          const requestedOrderId = extractOrderId(text);
          const match = orders.find(
            (order) =>
              normalizePhone(order.phone) === phone &&
              (!requestedOrderId || normalizeOrderId(order.orderId) === requestedOrderId),
          );
          if (match) {
            reply = `Your order #${match.orderId} is currently: ${match.status}.`;
          }
        }
        await sendWhatsAppMessage(phone, reply);
        await logMessage(phone, reply, "out");
      } catch (error) {
        console.error("[whatsapp] Failed to process incoming message", error);
      }
    }
  }

  return NextResponse.json({received: true});
}
