import { NextResponse } from 'next/server';
import { getRazorpayInstance, getRazorpayKeyId } from '@/lib/razorpay';
import { priceOrder, readLines } from '@/lib/orderPricing';

// Creates the Razorpay order for an online (prepaid) checkout. The amount is worked out here
// from the product list, with the prepaid discount applied — never taken from the browser.
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const lines = readLines(body.items);
    if (!lines) return NextResponse.json({ error: 'Your bag looks empty or invalid. Please refresh and try again.' }, { status: 400 });

    const priced = await priceOrder(lines, 'Prepaid');
    if ('error' in priced) return NextResponse.json({ error: priced.error }, { status: 400 });

    const order = await getRazorpayInstance().orders.create({
      amount: priced.total * 100, // paise
      currency: 'INR',
      receipt: `saga_${Date.now()}`,
      notes: { subtotal: String(priced.subtotal), prepaid_discount: String(priced.discount) },
    });

    return NextResponse.json({
      ...order,
      key: getRazorpayKeyId(),
      pricing: { subtotal: priced.subtotal, discount: priced.discount, total: priced.total },
    });
  } catch (error) {
    console.error('Error creating Razorpay order:', error);
    return NextResponse.json(
      { error: 'Payment gateway temporarily unavailable. Please try again in a moment.' },
      { status: 503 }
    );
  }
}
