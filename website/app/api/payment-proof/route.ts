import { createClient } from "@sanity/client";

const MAX_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

function field(form: FormData, name: string, max = 200): string {
  const value = form.get(name);
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function writeClient() {
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID?.trim();
  const token = process.env.SANITY_API_TOKEN?.trim();
  if (!projectId || !token) return null;
  return createClient({
    projectId,
    dataset: process.env.NEXT_PUBLIC_SANITY_DATASET?.trim() || "production",
    apiVersion: "2024-01-01",
    token,
    useCdn: false,
  });
}

/** Sends the screenshot to the shop owner's WhatsApp as an image with a caption. */
async function sendToOwner(imageUrl: string, caption: string) {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const to = process.env.WHATSAPP_ADMIN_NUMBER?.trim().replace(/\D/g, "");
  if (!accessToken || !phoneNumberId || !to) {
    throw new Error("WhatsApp is not configured");
  }
  const res = await fetch(`https://graph.facebook.com/v22.0/${phoneNumberId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "image",
      image: { link: imageUrl, caption: caption.slice(0, 1000) },
    }),
  });
  if (!res.ok) throw new Error(`WhatsApp returned ${res.status}: ${await res.text()}`);
}

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Invalid upload." }, { status: 400 });
  }

  const file = form.get("screenshot");
  const name = field(form, "name", 80);
  const phone = field(form, "phone", 20);
  const orderId = field(form, "orderId", 40);
  const note = field(form, "note", 300);

  if (!(file instanceof File) || file.size === 0) {
    return Response.json({ error: "Please attach the payment screenshot." }, { status: 400 });
  }
  if (!IMAGE_TYPES.includes(file.type)) {
    return Response.json({ error: "Please upload an image (JPG or PNG)." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return Response.json({ error: "Image is too large (max 5 MB)." }, { status: 400 });
  }
  if (!name || phone.replace(/\D/g, "").length < 10) {
    return Response.json({ error: "Please enter your name and phone number." }, { status: 400 });
  }

  const client = writeClient();
  if (!client) {
    return Response.json({ error: "Uploads are not available right now." }, { status: 503 });
  }

  let imageUrl: string;
  try {
    const asset = await client.assets.upload("image", Buffer.from(await file.arrayBuffer()), {
      filename: `payment-${Date.now()}`,
      contentType: file.type,
    });
    imageUrl = asset.url;
    await client.create({
      _type: "paymentProof",
      customerName: name,
      phone,
      orderId: orderId || undefined,
      note: note || undefined,
      status: "pending",
      createdAt: new Date().toISOString(),
      screenshot: { _type: "image", asset: { _type: "reference", _ref: asset._id } },
    });
  } catch (error) {
    console.error("[payment-proof] save failed", error);
    return Response.json({ error: "Could not upload. Please try again." }, { status: 500 });
  }

  const caption = [
    "💳 New payment screenshot",
    `Name: ${name}`,
    `Phone: ${phone}`,
    orderId ? `Order ID: ${orderId}` : null,
    note ? `Note: ${note}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    await sendToOwner(imageUrl, caption);
  } catch (error) {
    // The screenshot is still saved in Studio → "Payment screenshots".
    console.error("[payment-proof] WhatsApp send failed", error);
  }

  return Response.json({ ok: true });
}
