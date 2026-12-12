import {createClient} from "@sanity/client";
import {createHash} from "node:crypto";
import {Resend} from "resend";
import {NextResponse} from "next/server";

import {PAYMENT_LABELS, type PaymentMethod} from "@/lib/site";

interface OrderItemInput {
  name: string;
  slug: string;
  color?: string | null;
  size: string;
  price: number;
  quantity: number;
}

interface OrderInput {
  items: OrderItemInput[];
  customer: {
    name: string;
    email: string;
    phone: string;
    address: string;
    note?: string;
  };
  paymentMethod: PaymentMethod;
  /** Transaction ID for JazzCash / Easypaisa payments. */
  transactionId?: string;
  subtotal: number;
}

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID?.trim();
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET?.trim() || "production";
const sanityToken = process.env.SANITY_API_TOKEN?.trim();

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isValidOrder(input: unknown): input is OrderInput {
  if (!input || typeof input !== "object") return false;
  const order = input as Partial<OrderInput>;
  const customer = order.customer;
  return (
    Array.isArray(order.items) &&
    order.items.length > 0 &&
    order.items.every(
      (item) =>
        item &&
        isNonEmptyString(item.name) &&
        isNonEmptyString(item.slug) &&
        isNonEmptyString(item.size) &&
        typeof item.price === "number" &&
        Number.isFinite(item.price) &&
        item.price >= 0 &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0,
    ) &&
    Boolean(customer) &&
    isNonEmptyString(customer?.name) &&
    isNonEmptyString(customer?.email) &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer?.email || "") &&
    isNonEmptyString(customer?.phone) &&
    isNonEmptyString(customer?.address) &&
    (order.paymentMethod === "cash-on-delivery" ||
      ((order.paymentMethod === "jazzcash" || order.paymentMethod === "easypaisa") &&
        isNonEmptyString(order.transactionId))) &&
    typeof order.subtotal === "number" &&
    Number.isFinite(order.subtotal) &&
    order.subtotal >= 0
  );
}

function createOrderId() {
  return `${Date.now().toString(36).toUpperCase()}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;
}

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character] || character,
  );
}

function formatItems(items: OrderItemInput[]) {
  return items
    .map(
      (item) =>
        `• ${item.name}${item.color ? ` (${item.color})` : ""}, ${item.size} × ${item.quantity}`,
    )
    .join("\n");
}

function orderItemKey(item: OrderItemInput, index: number) {
  return createHash("sha1")
    .update(`${item.slug}|${item.color ?? ""}|${item.size}|${index}`)
    .digest("hex")
    .slice(0, 12);
}

async function notifyTelegram(orderId: string, order: OrderInput) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  console.info(
    `[orders] Telegram config: bot token present=${Boolean(botToken)}, chat ID present=${Boolean(chatId)}, numeric=${Boolean(chatId && /^-?\d+$/.test(chatId))}`,
  );
  if (!botToken) throw new Error("TELEGRAM_BOT_TOKEN is not configured");
  if (!chatId) throw new Error("TELEGRAM_CHAT_ID is not configured");
  if (!/^-?\d+$/.test(chatId)) {
    throw new Error("TELEGRAM_CHAT_ID must be a numeric chat ID");
  }

  const message = [
    `🛒 New order #${orderId}`,
    `${order.customer.name} — ${order.customer.phone}`,
    formatItems(order.items),
    `Total: Rs ${order.subtotal.toLocaleString("en-PK")}`,
    `Payment: ${PAYMENT_LABELS[order.paymentMethod]}${order.transactionId ? ` · TID ${order.transactionId}` : ""}`,
    `Address: ${order.customer.address}`,
  ].join("\n");

  let response: Response;
  try {
    response = await fetch(
      `https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendMessage`,
      {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({chat_id: chatId, text: message}),
      },
    );
  } catch (error) {
    const cause =
      error instanceof Error && error.cause instanceof Error
        ? ` (${error.cause.message})`
        : "";
    throw new Error(
      `Telegram request failed: ${
        error instanceof Error ? error.message : String(error)
      }${cause}`,
    );
  }
  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Telegram returned ${response.status}: ${details}`);
  }
  return true;
}

async function sendConfirmationEmail(orderId: string, order: OrderInput) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim();
  console.info(
    `[orders] Resend config: API key present=${Boolean(apiKey)}, from email present=${Boolean(from)}, recipient=${order.customer.email}`,
  );
  if (!apiKey) throw new Error("RESEND_API_KEY is not configured");
  if (!from) throw new Error("RESEND_FROM_EMAIL is not configured");

  const resend = new Resend(apiKey);
  const items = order.items
    .map(
      (item) =>
        `<li>${escapeHtml(item.name)}${item.color ? ` (${escapeHtml(item.color)})` : ""}, ${escapeHtml(item.size)} × ${item.quantity}</li>`,
    )
    .join("");
  const {error} = await resend.emails.send({
    from,
    to: order.customer.email,
    subject: `Order confirmation #${orderId}`,
    html: `
      <h1>Thanks for your order</h1>
      <p>Your order ID is <strong>#${escapeHtml(orderId)}</strong>.</p>
      <ul>${items}</ul>
      <p><strong>Total: Rs ${order.subtotal.toLocaleString("en-PK")}</strong></p>
      <p>Payment method: ${PAYMENT_LABELS[order.paymentMethod]}${order.transactionId ? ` (Transaction ID: ${escapeHtml(order.transactionId)} — we will verify your payment shortly)` : ""}</p>
    `,
  });
  if (error) throw new Error(error.message);
  return true;
}

function normalizeWhatsAppPhone(phone: string) {
  const digits = phone.trim().replace(/[^\d+]/g, "").replace(/^\+/, "");
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("92")) return digits;
  if (digits.startsWith("0")) return `92${digits.slice(1)}`;
  return digits;
}

interface WhatsAppTemplateParameter {
  type: "text";
  text: string;
  parameter_name?: string;
}

async function sendWhatsAppTemplate(
  to: string,
  templateName: string,
  languageCode: string,
  parameters: WhatsAppTemplateParameter[],
) {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  console.info(
    `[orders] WhatsApp config: access token present=${Boolean(accessToken)}, phone number ID present=${Boolean(phoneNumberId)}, template=${templateName}, language=${languageCode}`,
  );
  if (!accessToken) throw new Error("WHATSAPP_ACCESS_TOKEN is not configured");
  if (!phoneNumberId) throw new Error("WHATSAPP_PHONE_NUMBER_ID is not configured");
  if (!templateName) throw new Error("WHATSAPP_ORDER_TEMPLATE_NAME is not configured");

  const recipient = normalizeWhatsAppPhone(to);
  if (!/^92\d{10}$/.test(recipient)) {
    throw new Error("WhatsApp recipient must be a Pakistani number in international format");
  }

  let response: Response;
  try {
    response = await fetch(`https://graph.facebook.com/v22.0/${phoneNumberId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: recipient,
        type: "template",
        template: {
          name: templateName,
          language: {code: languageCode},
          components: [
            {
              type: "body",
              parameters,
            },
          ],
        },
      }),
    });
  } catch (error) {
    throw new Error(
      `WhatsApp request failed: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  if (!response.ok) {
    const details = await response.text();
    throw new Error(`WhatsApp returned ${response.status}: ${details}`);
  }
  return true;
}

async function sendOrderWhatsApp(orderId: string, order: OrderInput) {
  const templateName = process.env.WHATSAPP_ORDER_TEMPLATE_NAME?.trim() || "order_confirmation";
  const languageCode =
    process.env.WHATSAPP_ORDER_TEMPLATE_LANGUAGE?.trim() || "en_US";

  return sendWhatsAppTemplate(
    order.customer.phone,
    templateName,
    languageCode,
    [
      {
        type: "text",
        parameter_name: "customer_name",
        text: order.customer.name.trim(),
      },
      {type: "text", parameter_name: "order_id", text: `#${orderId}`},
      {
        type: "text",
        parameter_name: "order_items",
        text: formatItems(order.items),
      },
      {
        type: "text",
        parameter_name: "order_total",
        text: `Rs ${order.subtotal.toLocaleString("en-PK")}`,
      },
    ],
  );
}

async function sendAdminOrderWhatsApp(orderId: string, order: OrderInput) {
  const adminNumber = process.env.WHATSAPP_ADMIN_NUMBER?.trim();
  const templateName =
    process.env.WHATSAPP_ADMIN_TEMPLATE_NAME?.trim() || "admin_order_alert";
  const languageCode =
    process.env.WHATSAPP_ADMIN_TEMPLATE_LANGUAGE?.trim() ||
    process.env.WHATSAPP_ORDER_TEMPLATE_LANGUAGE?.trim() ||
    "en_US";

  if (!adminNumber) throw new Error("WHATSAPP_ADMIN_NUMBER is not configured");

  return sendWhatsAppTemplate(adminNumber, templateName, languageCode, [
    {type: "text", text: `#${orderId}`},
    {type: "text", text: order.customer.name.trim()},
    {type: "text", text: order.customer.phone.trim()},
    {type: "text", text: formatItems(order.items)},
    {type: "text", text: `Rs ${order.subtotal.toLocaleString("en-PK")}`},
  ]);
}

export async function POST(request: Request) {
  console.info(
    `[orders] Runtime configuration: Sanity token present=${Boolean(process.env.SANITY_API_TOKEN?.trim())}, Telegram bot token present=${Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim())}, Telegram chat ID present=${Boolean(process.env.TELEGRAM_CHAT_ID?.trim())}, Resend API key present=${Boolean(process.env.RESEND_API_KEY?.trim())}, Resend from email present=${Boolean(process.env.RESEND_FROM_EMAIL?.trim())}, WhatsApp access token present=${Boolean(process.env.WHATSAPP_ACCESS_TOKEN?.trim())}, WhatsApp phone number ID present=${Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID?.trim())}, WhatsApp customer template name present=${Boolean(process.env.WHATSAPP_ORDER_TEMPLATE_NAME?.trim() || "order_confirmation")}, WhatsApp admin number present=${Boolean(process.env.WHATSAPP_ADMIN_NUMBER?.trim())}, WhatsApp admin template name present=${Boolean(process.env.WHATSAPP_ADMIN_TEMPLATE_NAME?.trim() || "admin_order_alert")}`,
  );
  if (!projectId || !sanityToken) {
    return NextResponse.json(
      {error: "Order service is not configured on the server."},
      {status: 503},
    );
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({error: "Invalid request body."}, {status: 400});
  }

  if (!isValidOrder(input)) {
    return NextResponse.json({error: "Please check your order details."}, {status: 400});
  }

  const orderId = createOrderId();
  const createdAt = new Date().toISOString();
  const sanity = createClient({
    projectId,
    dataset,
    apiVersion: "2024-01-01",
    token: sanityToken,
    useCdn: false,
    perspective: "published",
  });

  const document = {
    _type: "order",
    orderId,
    customerName: input.customer.name.trim(),
    email: input.customer.email.trim().toLowerCase(),
    phone: input.customer.phone.trim(),
    address: input.customer.address.trim(),
    ...(input.customer.note?.trim() ? {note: input.customer.note.trim()} : {}),
    items: input.items.map((item, index) => ({
      _key: orderItemKey(item, index),
      productName: item.name.trim(),
      slug: item.slug,
      ...(item.color?.trim() ? {color: item.color.trim()} : {}),
      size: item.size.trim(),
      price: item.price,
      quantity: item.quantity,
    })),
    subtotal: input.subtotal,
    paymentMethod: input.paymentMethod === "cash-on-delivery" ? "cod" : input.paymentMethod,
    ...(input.transactionId?.trim() ? {transactionId: input.transactionId.trim()} : {}),
    paymentStatus: input.paymentMethod === "cash-on-delivery" ? "cod" : "pending",
    status: "new",
    createdAt,
  };

  let saved;
  try {
    saved = await sanity.create(document);
  } catch (error) {
    console.error("Failed to save order to Sanity", error);
    return NextResponse.json({error: "We couldn't save your order."}, {status: 502});
  }

  const notifications = await Promise.allSettled([
    notifyTelegram(orderId, input),
    sendConfirmationEmail(orderId, input),
    sendOrderWhatsApp(orderId, input),
    sendAdminOrderWhatsApp(orderId, input),
  ]);

  const notificationStatus = {
    telegram: notifications[0].status === "fulfilled" && notifications[0].value,
    email: notifications[1].status === "fulfilled" && notifications[1].value,
    whatsapp: notifications[2].status === "fulfilled" && notifications[2].value,
    whatsappAdmin:
      notifications[3].status === "fulfilled" && notifications[3].value,
  };
  const notificationErrors = notifications.map((notification) =>
    notification.status === "rejected"
      ? notification.reason instanceof Error
        ? notification.reason.message
        : String(notification.reason)
      : null,
  );
  for (const [index, notification] of notifications.entries()) {
    if (notification.status === "rejected") {
      console.error(
        `[orders] ${
          index === 0
            ? "Telegram"
            : index === 1
              ? "Resend"
              : index === 2
                ? "WhatsApp customer"
                : "WhatsApp admin"
        } notification failed:`,
        notification.reason,
      );
    }
  }

  return NextResponse.json({
    orderId,
    sanityId: saved._id,
    notifications: notificationStatus,
    notificationErrors,
  });
}
