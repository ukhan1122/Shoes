import {createClient} from "@sanity/client";
import {NextResponse} from "next/server";

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID?.trim();
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET?.trim() || "production";
const sanityToken = process.env.SANITY_API_TOKEN?.trim();

const orderQuery = `*[
  _type == "order" &&
  orderId == $orderId
][0]{
  orderId,
  customerName,
  phone,
  items[]{
    productName,
    color,
    size,
    price,
    quantity
  },
  subtotal,
  status,
  createdAt,
  paymentMethod
}`;

function normalizeOrderId(value: string) {
  return value
    .trim()
    .replace(/^#+/, "")
    .replace(/^[^a-zA-Z0-9-]+/, "")
    .replace(/[^a-zA-Z0-9-]+$/, "")
    .toUpperCase();
}

function normalizePhone(value: string) {
  let digits = value.trim().replace(/[^\d]/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = `92${digits.slice(1)}`;
  return digits;
}

export async function POST(request: Request) {
  if (!projectId || !sanityToken) {
    return NextResponse.json(
      {error: "Order lookup is not configured on the server."},
      {status: 503},
    );
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({error: "Invalid request body."}, {status: 400});
  }

  if (
    !input ||
    typeof input !== "object" ||
    typeof (input as {orderId?: unknown}).orderId !== "string" ||
    typeof (input as {phone?: unknown}).phone !== "string" ||
    !(input as {orderId: string}).orderId.trim() ||
    !(input as {phone: string}).phone.trim()
  ) {
    return NextResponse.json(
      {error: "Enter both your Order ID and phone number."},
      {status: 400},
    );
  }

  const {orderId, phone} = input as {orderId: string; phone: string};
  const normalizedOrderId = normalizeOrderId(orderId);
  const normalizedPhone = normalizePhone(phone);
  if (!normalizedOrderId || !normalizedPhone) {
    return NextResponse.json(
      {error: "Enter both your Order ID and phone number."},
      {status: 400},
    );
  }
  const sanity = createClient({
    projectId,
    dataset,
    apiVersion: "2024-01-01",
    token: sanityToken,
    useCdn: false,
    perspective: "published",
  });

  try {
    const order = await sanity.fetch(orderQuery, {
      orderId: normalizedOrderId,
    });
    if (!order || normalizePhone(order.phone) !== normalizedPhone) {
      return NextResponse.json(
        {error: "We couldn't find that order — check your Order ID and phone number."},
        {status: 404},
      );
    }
    const safeOrder = {...order};
    delete safeOrder.phone;
    return NextResponse.json({order: safeOrder});
  } catch (error) {
    console.error("[orders] Lookup failed:", error);
    return NextResponse.json({error: "We couldn't look up that order."}, {status: 502});
  }
}
