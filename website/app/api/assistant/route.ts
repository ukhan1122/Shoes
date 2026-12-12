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
- Keep replies very short: 1-3 sentences. Use plain text, no markdown headings.
- Reply in the customer's language. If they write in Urdu or Roman Urdu, reply the same way.
- Share general, traditional wellness information only. Do not give medical advice or claim products cure diseases; for health conditions, pregnancy or allergies, suggest consulting a doctor.
- If you don't know something (e.g. delivery time to a specific city), say so and give the contact details.
- Stay on topic. Politely decline unrelated requests.

How to order: add products to the cart on the website, go to Checkout, fill in name, email, phone and address, choose a payment method and place the order. Customers can track an order on the "Track order" page with their Order ID.

Payment methods:
- Cash on Delivery: pay when the order arrives.
- JazzCash / Easypaisa: send the total to ${PAYMENT_ACCOUNTS.jazzcash.number} (${PAYMENT_ACCOUNTS.jazzcash.title}), then tap "📎 Send payment screenshot" in this chat to upload the screenshot. The team confirms on WhatsApp within an hour.
Delivery is free.

Contact: phone / WhatsApp ${CONTACT_PHONE}, email ${CONTACT_EMAIL}.

Product catalog:
${catalog || "(No products are listed right now.)"}`;
}

const WHATSAPP_LINK = `https://wa.me/${CONTACT_PHONE.replace(/\D/g, "")}`;

/** Simple keyword answers from the live catalog, used when no AI key is configured. */
async function fallbackReply(question: string): Promise<string> {
  const q = question.toLowerCase();
  const has = (...words: string[]) => words.some((w) => q.includes(w));
  const products = (await fetchBrandGroups()).flatMap((c) => c.products);
  const list = (items: typeof products) =>
    items
      .slice(0, 5)
      .map((p) => `• ${p.name} — Rs ${lowestPrice(p).toLocaleString("en-PK")}\n  ${SITE_URL}/products/${p.slug}`)
      .join("\n");

  if (has("salam", "hello", "hi ", "hey") || q.trim() === "hi") {
    return "Wa Alaikum Assalam! 👋 Ask me about prices, delivery or payment.";
  }

  const limit = q.match(/(?:under|below|less than|kam|se kam|tak|within)\s*(?:rs\.?\s*)?(\d[\d,]*)/)
    ?? q.match(/(\d[\d,]*)\s*(?:se kam|tak|ke andar)/);
  if (limit) {
    const max = Number(limit[1].replace(/,/g, ""));
    const matches = products.filter((p) => lowestPrice(p) <= max);
    return matches.length
      ? `Products under Rs ${max.toLocaleString("en-PK")}:\n${list(matches)}`
      : `Sorry, nothing under Rs ${max.toLocaleString("en-PK")} right now. Our lowest price is Rs ${Math.min(...products.map(lowestPrice)).toLocaleString("en-PK")}.`;
  }

  if (has("wait", "how long", "confirm", "kitna", "kab", "screenshot", "verify")) {
    return "Payments are usually confirmed within 1 hour on WhatsApp. If it's urgent, message us: " + WHATSAPP_LINK;
  }
  if (has("deliver", "shipping", "days", "city", "kitne din")) {
    return "Delivery is free all over Pakistan, usually 3–5 working days. You can follow it on the Track order page.";
  }
  if (has("pay", "jazz", "easypaisa", "cod", "cash")) {
    return `Pay cash on delivery, or send to JazzCash/Easypaisa ${PAYMENT_ACCOUNTS.jazzcash.number} (${PAYMENT_ACCOUNTS.jazzcash.title}) and tap "📎 Send payment screenshot" below.`;
  }
  if (has("order", "buy", "khareed")) {
    return "Open a product, add it to the cart and check out, or tap \"Order on WhatsApp\" on the product page.";
  }
  if (has("cheap", "sasta", "lowest")) {
    return `Lowest prices:\n${list([...products].sort((a, b) => lowestPrice(a) - lowestPrice(b)))}`;
  }

  const words = q.split(/\W+/).filter((w) => w.length > 2);
  const found = products.filter((p) => words.some((w) => p.name.toLowerCase().includes(w)));
  if (found.length) return list(found);

  if (has("price", "rate", "cost", "product", "oil", "honey", "cooking", "best", "qeemat")) {
    return `Here's what we have:\n${list(products)}`;
  }

  return "I'm not sure about that one. Our team can help on WhatsApp: " + WHATSAPP_LINK;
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

  const question = String(messages[messages.length - 1].content);
  const system = await buildSystemPrompt();
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const write = (text: string) => controller.enqueue(encoder.encode(text));
      let wrote = false;
      const emit = (text: string) => {
        if (text) {
          wrote = true;
          write(text);
        }
      };

      for (const provider of providers()) {
        try {
          await provider.run(system, messages, emit);
          if (wrote) break;
        } catch (error) {
          console.error(`[assistant] ${provider.name} failed`, error instanceof Error ? error.message : error);
          if (wrote) break; // already answered part of it; don't mix providers
        }
      }

      if (!wrote) write(await fallbackReply(question));
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

type Emit = (text: string) => void;
type Messages = Anthropic.Beta.BetaMessageParam[];
interface Provider {
  name: string;
  run: (system: string, messages: Messages, emit: Emit) => Promise<void>;
}

/** Streams a reply from Groq's OpenAI-compatible API. Throws before emitting anything if the call fails. */
async function groqStream(apiKey: string, model: string, system: string, messages: Messages, emit: Emit) {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      stream: true,
      max_tokens: 600,
      temperature: 0.4,
      // Hide the model's internal reasoning so only the answer streams to the customer.
      ...(model.startsWith("openai/gpt-oss")
        ? { reasoning_effort: "low", include_reasoning: false }
        : model.startsWith("qwen/")
          ? { reasoning_format: "hidden" }
          : {}),
      messages: [{ role: "system", content: system }, ...messages],
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok || !res.body) throw new Error(`Groq ${model} returned ${res.status}: ${await res.text()}`);

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const data = line.replace(/^data:\s*/, "").trim();
      if (!data || data === "[DONE]" || !line.startsWith("data:")) continue;
      try {
        const delta = JSON.parse(data)?.choices?.[0]?.delta?.content;
        if (typeof delta === "string") emit(delta);
      } catch {
        /* ignore keep-alive / partial lines */
      }
    }
  }
}

function providers(): Provider[] {
  const list: Provider[] = [];
  const main = process.env.GROQ_API_KEY?.trim();
  const backup = process.env.GROQ_BACKUP_API_KEY?.trim();
  const model = process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-20b";
  const model2 = process.env.GROQ_FALLBACK_MODEL?.trim() || "qwen/qwen3.8-27b";

  for (const [label, key] of [["main", main], ["backup", backup]] as const) {
    if (!key) continue;
    for (const m of [model, model2]) {
      list.push({ name: `groq-${label}:${m}`, run: (sys, msgs, emit) => groqStream(key, m, sys, msgs, emit) });
    }
  }

  if (client) {
    const anthropic = client;
    list.push({
      name: "claude",
      run: async (sys, msgs, emit) => {
        const response = anthropic.beta.messages.stream({
          model: "claude-opus-5-5",
          max_tokens: 4000,
          output_config: { effort: "low" },
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          system: [{ type: "text", text: sys, cache_control: { type: "ephemeral" } }],
          messages: msgs,
        });
        for await (const event of response) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            emit(event.delta.text);
          }
        }
      },
    });
  }
  return list;
}
