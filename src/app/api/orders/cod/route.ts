import { NextResponse } from 'next/server';
import { saveOrder } from '@/lib/db';
import { priceOrder, readCustomer, readLines } from '@/lib/orderPricing';
import { sendCustomerOrderConfirmationEmail, sendAdminOrderNotificationEmail } from '@/lib/email';

// Places a Cash on Delivery order. Priced on the server at full price (the 10% discount is
// only for online payment); the customer pays the courier when the parcel arrives.
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    if (body.acceptedPolicies !== true) {
      return NextResponse.json({ error: 'Please accept the store policies to place your order.' }, { status: 400 });
    }
    const customer = readCustomer(body.customer);
    if (!customer) {
      return NextResponse.json({ error: 'Please check your name, email, mobile number, address and PIN code.' }, { status: 400 });
    }
    const lines = readLines(body.items);
    if (!lines) return NextResponse.json({ error: 'Your bag looks empty or invalid. Please refresh and try again.' }, { status: 400 });

    const priced = await priceOrder(lines, 'COD');
    if ('error' in priced) return NextResponse.json({ error: priced.error }, { status: 400 });

    const order = await saveOrder({
      customer,
      items: priced.items,
      paymentMethod: 'COD',
      subtotal: priced.subtotal,
      discount: 0,
      totalAmount: priced.total,
      status: 'Pending',
      policyAcceptedAt: new Date().toISOString(),
    });

    Promise.allSettled([sendCustomerOrderConfirmationEmail(order), sendAdminOrderNotificationEmail(order)]).then(
      (results) => console.log(`[COD Order] Email dispatch status for ${order.id}:`, results.map((r) => r.status))
    );

    return NextResponse.json({ success: true, order });
  } catch (error) {
    console.error('Error placing COD order:', error);
    return NextResponse.json({ error: 'Could not place your order. Please try again.' }, { status: 500 });
  }
}
