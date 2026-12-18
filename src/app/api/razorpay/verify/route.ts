import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getRazorpayInstance, getRazorpayKeySecret } from '@/lib/razorpay';
import { saveOrder } from '@/lib/db';
import { getDb } from '@/lib/mongodb';
import { Order } from '@/types';
import { priceOrder, readCustomer, readLines } from '@/lib/orderPricing';
import { sendCustomerOrderConfirmationEmail, sendAdminOrderNotificationEmail } from '@/lib/email';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, acceptedPolicies } = body;

    // Always require all three Razorpay fields — never trust a client-sent mock flag
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json({ error: 'Missing Razorpay payment credentials' }, { status: 400 });
    }

    // Always verify HMAC SHA256 signature server-side — no bypasses
    const generated_signature = crypto
      .createHmac('sha256', getRazorpayKeySecret())
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');
    if (generated_signature !== razorpay_signature) {
      console.warn(`[Verify] Signature mismatch for order ${razorpay_order_id}`);
      return NextResponse.json({ error: 'Payment signature verification failed. Unauthorized.' }, { status: 400 });
    }

    // The same payment must never create two orders (e.g. a double tap or a retried request).
    try {
      const existing = await (await getDb())
        .collection<Order>('orders')
        .findOne({ razorpayOrderId: razorpay_order_id }, { projection: { _id: 0 } });
      if (existing) return NextResponse.json({ success: true, order: existing });
    } catch (err) {
      console.warn('[Verify] Duplicate check skipped:', err);
    }

    const customer = readCustomer(body.customer);
    const lines = readLines(body.items);
    if (!customer || !lines) {
      return NextResponse.json({ error: 'Missing required order details' }, { status: 400 });
    }

    const priced = await priceOrder(lines, 'Prepaid');
    if ('error' in priced) return NextResponse.json({ error: priced.error }, { status: 400 });

    // Record what was actually charged. If prices changed between opening the payment
    // window and paying, keep the paid amount and log it so the team can check.
    const rzpOrder = await getRazorpayInstance().orders.fetch(razorpay_order_id);
    const paid = Number(rzpOrder.amount) / 100;
    if (paid !== priced.total) {
      console.warn(`[Verify] ${razorpay_order_id}: paid ₹${paid} but current price is ₹${priced.total}`);
    }

    const newOrder = await saveOrder({
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      customer,
      items: priced.items,
      paymentMethod: 'Prepaid',
      subtotal: priced.subtotal,
      discount: priced.subtotal - paid,
      totalAmount: paid,
      status: 'Processing',
      policyAcceptedAt: acceptedPolicies === true ? new Date().toISOString() : undefined,
    });

    // Trigger automated emails asynchronously — non-blocking
    Promise.allSettled([
      sendCustomerOrderConfirmationEmail(newOrder),
      sendAdminOrderNotificationEmail(newOrder),
    ]).then((results) => {
      console.log(`[Order Verification] Email dispatch status for ${newOrder.id}:`, results.map((r) => r.status));
    });

    return NextResponse.json({
      success: true,
      order: newOrder,
      message: 'Payment verified & order created successfully!',
    });
  } catch (error) {
    console.error('Error verifying payment:', error);
    return NextResponse.json({ error: 'Payment verification failed. Please contact support.' }, { status: 500 });
  }
}
