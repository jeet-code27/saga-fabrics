// Shared by the checkout page and the server, so both show and charge the same numbers.

export type PaymentMethod = 'Prepaid' | 'COD';

/** Online (prepaid) orders get this much off the items subtotal. */
export const PREPAID_DISCOUNT_RATE = 0.1;
export const PREPAID_DISCOUNT_LABEL = '10%';

export const prepaidDiscount = (subtotal: number): number => Math.round(subtotal * PREPAID_DISCOUNT_RATE);

export function orderTotals(subtotal: number, method: PaymentMethod) {
  const discount = method === 'Prepaid' ? prepaidDiscount(subtotal) : 0;
  return { subtotal, discount, total: subtotal - discount };
}

/** Shown at checkout, on the policy pages and in the order emails. */
export const OPEN_PACKAGE_NOTE =
  'Please do not accept a package that is already open or looks tampered with. An opened package will not be taken back by us.';
