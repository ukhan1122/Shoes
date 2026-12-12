import Anthropic from "@anthropic-ai/sdk";

import { lowestPrice } from "@/components/ProductCard";
import { fetchBrandGroups } from "@/lib/sanity/queries";
import {
  CONTACT_EMAIL,
  CONTACT_PHONE,
  PAYMENT_ACCOUNTS,
  SITE_NAME,
  SITE_URL,
} from "@/lib/site";

const MAX_TURNS = 20;
const MAX_CHARS = 2000;

const client = process.env.ANTHROPIC_API_KEY?.trim() ? new Anthropic() : null;

async function buildSystemPrompt(): Promise<string> {
  const collections = await fetchBrandGroups();
  const catalog = collections
    .flatMap((c) => c.products)
    .map((p) => {
      const sizes = (p.sizes ?? [])
        .map((s) => `${s.size}: Rs ${s.price ?? p.price}${s.stock <= 0 ? " (sold out)" : ""}`)
        .join(", ");
      const description = (p as { description?: string }).description;
      return [
        `- ${p.name}`,
        `  Link: ${SITE_URL}/products/${p.slug}`,
        `  Price: ${sizes || `Rs ${lowestPrice(p)}`}`,
        p.category ? `  Category: ${p.category}` : null,
        description ? `  Description: ${description}` : null,
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");

  return `You are the friendly shopping assistant for ${SITE_NAME}, an online store in Pakistan selling 100% natural products such as pure honey, olive oil (zaytun) and natural oils.

Your job: help customers choose products, answer questions about the products, their uses and benefits, prices, ordering, payment and delivery, and guide them to buy.

Rules:
- Only recommend products from the catalog below, with the exact prices listed. Never invent products, prices, discounts or stock.
- When you recommend a product, include its link.
- Keep replies short and warm: 2-5 sentences or a short list. Use plain text, no markdown headings.
- Reply in the customer's language. If they write in Urdu or Roman Urdu, reply the same way.
- Share general, traditional wellness information only. Do not give medical advice or claim products cure diseases; for health conditions, pregnancy or allergies, suggest consulting a doctor.
- If you don't know something (e.g. delivery time to a specific city), say so and give the contact details.
- Stay on topic. Politely decline unrelated requests.

How to order: add products to the cart on the website, go to Checkout, fill in name, email, phone and address, choose a payment method and place the order. Customers can track an order on the "Track order" page with their Order ID.

Payment methods:
- Cash on Delivery: pay when the order arrives.
- JazzCash: send the total to ${PAYMENT_ACCOUNTS.jazzcash.number} (${PAYMENT_ACCOUNTS.jazzcash.title}) and enter the Transaction ID (TID) at checkout.
- Easypaisa: send the total to ${PAYMENT_ACCOUNTS.easypaisa.number} (${PAYMENT_ACCOUNTS.easypaisa.title}) and enter the TID at checkout.
Delivery is free.

Contact: phone / WhatsApp ${CONTACT_PHONE}, email ${CONTACT_EMAIL}.

Product catalog:
${catalog || "(No products are listed right now.)"}`;
}

function sanitize(input: unknown): Anthropic.Beta.BetaMessageParam[] | null {
  if (!Array.isArray(input)) return null;
  const messages = input
    .slice(-MAX_TURNS)
    .filter(
      (m): m is { role: "user" | "assistant"; content: string } =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim().length > 0,
    )
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));
  while (messages.length > 0 && messages[0].role !== "user") messages.shift();
  if (messages.length === 0 || messages[messages.length - 1].role !== "user") return null;
  return messages;
}

export async function POST(request: Request) {
  if (!client) {
    return Response.json(
      { error: "The assistant is not configured yet." },
      { status: 503 },
    );
  }

  let body: { messages?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const messages = sanitize(body.messages);
  if (!messages) {
    return Response.json({ error: "Invalid conversation." }, { status: 400 });
  }

  const system = await buildSystemPrompt();
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const response = client.beta.messages.stream({
          model: "claude-opus-5-5",
          max_tokens: 4000,
          output_config: { effort: "low" },
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          system: [
            { type: "text", text: system, cache_control: { type: "ephemeral" } },
          ],
          messages,
        });
        for await (const event of response) {
          if (
            event.type === "content_block_delta" &&
            event.delta.type === "text_delta"
          ) {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        const final = await response.finalMessage();
        if (final.stop_reason === "refusal") {
          controller.enqueue(
            encoder.encode(
              `Sorry, I can't help with that. For anything else, contact us on WhatsApp at ${CONTACT_PHONE}.`,
            ),
          );
        }
      } catch (error) {
        if (error instanceof Anthropic.RateLimitError) {
          console.error("[assistant] rate limited", error.message);
        } else if (error instanceof Anthropic.APIError) {
          console.error(`[assistant] API error ${error.status}`, error.message);
        } else {
          console.error("[assistant] unexpected error", error);
        }
        controller.enqueue(
          encoder.encode(
            `\n\nSorry, I'm having trouble right now. Please try again, or contact us on WhatsApp at ${CONTACT_PHONE}.`,
          ),
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
