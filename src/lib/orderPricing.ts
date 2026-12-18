// Server-only: prices a checkout from the product list, never from numbers the browser sends.
import { CustomerInfo, OrderItem, Product } from '@/types';
import { getAllProducts } from '@/lib/productStore';
import { isJewellery, isUnstitched } from '@/lib/catalog';
import { orderTotals, PaymentMethod } from '@/lib/checkout';

export interface CheckoutLine {
  productId: string;
  size: string;
  quantity: number;
}

export interface PricedOrder {
  items: OrderItem[];
  subtotal: number;
  discount: number;
  total: number;
}

const MAX_QTY = 10;

const allowedSizes = (p: Product): string[] =>
  isJewellery(p) ? ['Free Size'] : isUnstitched(p) ? ['Unstitched'] : p.sizes || [];

/** Reads the lines from a request body (accepts the cart's OrderItem shape too). */
export function readLines(raw: unknown): CheckoutLine[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 20) return null;
  const lines: CheckoutLine[] = [];
  for (const r of raw) {
    if (!r || typeof r !== 'object') return null;
    const { productId, size, quantity } = r as Record<string, unknown>;
    const qty = Number(quantity);
    if (typeof productId !== 'string' || typeof size !== 'string' || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
      return null;
    }
    lines.push({ productId, size, quantity: qty });
  }
  return lines;
}

export async function priceOrder(
  lines: CheckoutLine[],
  method: PaymentMethod
): Promise<{ error: string } | PricedOrder> {
  const products = await getAllProducts();
  const items: OrderItem[] = [];
  for (const line of lines) {
    const p = products.find((x) => x.id === line.productId);
    if (!p) return { error: 'One of the items in your bag is no longer available. Please remove it and try again.' };
    if (!p.inStock) return { error: `"${p.title}" is sold out. Please remove it from your bag.` };
    if (!allowedSizes(p).includes(line.size)) {
      return { error: `Size ${line.size} is not available for "${p.title}". Please pick another size.` };
    }
    items.push({
      productId: p.id,
      productTitle: p.title,
      image: p.images[0],
      size: line.size,
      price: p.price,
      quantity: line.quantity,
    });
  }
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  return { items, ...orderTotals(subtotal, method) };
}

/** Basic server-side check of the delivery details. */
export function readCustomer(raw: unknown): CustomerInfo | null {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as Record<string, unknown>;
  const str = (v: unknown, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const customer: CustomerInfo = {
    name: str(c.name, 120),
    email: str(c.email, 160),
    phone: str(c.phone, 20),
    address: str(c.address, 500),
    city: str(c.city, 80),
    state: str(c.state, 80),
    pincode: str(c.pincode, 6),
    notes: str(c.notes, 300),
  };
  const digits = customer.phone.replace(/\D/g, '');
  if (!customer.name || !customer.address) return null;
  if (!/^\S+@\S+\.\S+$/.test(customer.email)) return null;
  if (!/^[6-9]\d{9}$/.test(digits.slice(-10))) return null;
  if (!/^\d{6}$/.test(customer.pincode)) return null;
  return customer;
}
