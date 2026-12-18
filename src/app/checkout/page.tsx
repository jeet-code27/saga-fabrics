'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { Order, CustomerInfo } from '@/types';
import {
  ShieldCheck,
  Lock,
  ArrowLeft,
  Truck,
  CheckCircle2,
  AlertCircle,
  ShoppingBag,
  HelpCircle,
  FileText,
  RotateCcw,
  Sparkles,
  Mail,
  Banknote,
  Smartphone,
  PackageX,
} from 'lucide-react';
import { OrderSuccessModal } from '@/components/OrderSuccessModal';
import { trackInitiateCheckout, trackAddPaymentInfo, trackPurchase, setUserData } from '@/lib/metaPixel';
import { trackGABeginCheckout, trackGAAddPaymentInfo, trackGAPurchase } from '@/lib/gtag';
import { getDeliveryEstimate } from '@/lib/deliveryEstimator';
import {
  orderTotals,
  prepaidDiscount,
  PaymentMethod,
  PREPAID_DISCOUNT_LABEL,
  OPEN_PACKAGE_NOTE,
} from '@/lib/checkout';

declare global {
  interface Window {
    Razorpay: any;
  }
}

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Delhi NCR',
  'Chandigarh',
  'Jammu & Kashmir',
  'Ladakh',
  'Puducherry',
];

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, directBuyItem, clearCart, clearDirectBuy, cartTotal, cartCount } = useCart();

  // Determine effective checkout items: directBuyItem takes precedence if present, otherwise whole cart
  const checkoutItems = directBuyItem ? [directBuyItem] : cart;
  const effectiveTotal = directBuyItem
    ? directBuyItem.price * directBuyItem.quantity
    : cartTotal;
  const effectiveCount = directBuyItem ? directBuyItem.quantity : cartCount;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Prepaid');
  const [agreed, setAgreed] = useState(false);

  // Shown here and charged on the server with the same rule (src/lib/checkout.ts).
  const totals = orderTotals(effectiveTotal, paymentMethod);
  const onlineSaving = prepaidDiscount(effectiveTotal);
  const isCod = paymentMethod === 'COD';

  const [form, setForm] = useState<CustomerInfo>({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: 'Rajasthan',
    pincode: '',
    notes: '',
  });

  // Track begin_checkout on page load if items exist
  useEffect(() => {
    if (checkoutItems.length > 0) {
      const firstItem = checkoutItems[0];
      const dummyProd = {
        id: firstItem.productId,
        title: checkoutItems.map((i) => i.productTitle).join(', '),
        price: effectiveTotal,
        originalPrice: effectiveTotal,
        subtitle: '',
        description: '',
        fabric: '',
        craft: '',
        care: '',
        color: '',
        colorHex: '',
        images: [firstItem.image],
        tags: [],
        inStock: true,
        rating: 5,
        reviewsCount: 1,
      };
      trackInitiateCheckout(dummyProd, effectiveCount, effectiveTotal);
      trackGABeginCheckout(dummyProd, effectiveCount, firstItem.size, effectiveTotal);
    }
  }, []);

  // Pre-fill remembered pincode from product page if available
  useEffect(() => {
    try {
      const savedPin = localStorage.getItem('saga_fabrics_pincode');
      if (savedPin && /^\d{6}$/.test(savedPin)) {
        setForm((prev) => ({ ...prev, pincode: savedPin }));
      }
    } catch (e) {}
  }, []);

  const deliveryEstimate = getDeliveryEstimate(form.pincode);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    if (name === 'pincode') {
      const clean = value.replace(/\D/g, '').slice(0, 6);
      setForm({ ...form, pincode: clean });
      if (clean.length === 6) {
        try {
          localStorage.setItem('saga_fabrics_pincode', clean);
        } catch (err) {}
      }
    } else {
      setForm({ ...form, [name]: value });
    }
    if (error) setError(null);
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Form Validations
    if (!form.name.trim() || !form.phone.trim() || !form.email.trim() || !form.address.trim() || !form.pincode.trim()) {
      setError('Please fill in your Name, Mobile Number, Email, Address, and 6-digit Pincode.');
      return;
    }

    const digits = form.phone.replace(/\D/g, '');
    if (digits.length < 10 || !/^[6-9]\d{9}$/.test(digits.slice(-10))) {
      setError('Please enter a valid 10-digit Indian mobile number (starting with 6, 7, 8, or 9).');
      return;
    }

    if (!/^\d{6}$/.test(form.pincode.trim())) {
      setError('Please enter a valid 6-digit Indian PIN code.');
      return;
    }

    if (checkoutItems.length === 0) {
      setError('Your shopping bag is empty. Please add items to checkout.');
      return;
    }

    if (!agreed) {
      setError('Please tick the box to accept our store policies before placing your order.');
      return;
    }

    // Only ids, sizes and quantities go to the server; it looks up the prices itself.
    const lineItems = checkoutItems.map((i) => ({ productId: i.productId, size: i.size, quantity: i.quantity }));

    setLoading(true);

    // Advanced Meta Pixel matching
    setUserData(form);
    const firstItem = checkoutItems[0];
    const dummyProd = {
      id: firstItem.productId,
      title: checkoutItems.map((i) => i.productTitle).join(', '),
      price: effectiveTotal,
      originalPrice: effectiveTotal,
      subtitle: '',
      description: '',
      fabric: '',
      craft: '',
      care: '',
      color: '',
      colorHex: '',
      images: [firstItem.image],
      tags: [],
      inStock: true,
      rating: 5,
      reviewsCount: 1,
    };
    trackAddPaymentInfo(dummyProd, totals.total, effectiveCount);
    trackGAAddPaymentInfo(dummyProd, totals.total, effectiveCount, firstItem.size);

    const onOrderPlaced = (order: Order, orderId: string) => {
      trackPurchase({ orderId, product: dummyProd, totalAmount: order.totalAmount, quantity: effectiveCount });
      trackGAPurchase({
        orderId,
        product: dummyProd,
        totalAmount: order.totalAmount,
        quantity: effectiveCount,
        size: firstItem.size,
      });
      clearCart();
      clearDirectBuy();
      setCompletedOrder(order);
    };

    try {
      if (isCod) {
        const res = await fetch('/api/orders/cod', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ customer: form, items: lineItems, acceptedPolicies: true }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.error || 'Could not place your order. Please try again.');
        onOrderPlaced(data.order, data.order.id);
        setLoading(false);
        return;
      }

      // 1. Create Razorpay order on server (the server works out the discounted amount)
      const res = await fetch('/api/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: lineItems }),
      });

      const orderData = await res.json();

      if (!res.ok || orderData.error) {
        throw new Error(orderData.error || 'Could not initiate Razorpay checkout');
      }

      // 2. Open Razorpay Checkout modal
      const options = {
        key: orderData.key,
        amount: orderData.amount,
        currency: 'INR',
        name: 'SAGA FABRICS',
        description: `Handcrafted Ethnic Order (${effectiveCount} Items)`,
        image: 'https://res.cloudinary.com/dnd8u5sll/image/upload/v1787209605/saga-fabrics-logo-new_skmnli.png',
        order_id: orderData.id,
        prefill: {
          name: form.name,
          email: form.email,
          contact: form.phone,
        },
        theme: {
          color: '#7A1B38',
        },
        retry: {
          enabled: true,
        },
        modal: {
          confirm_close: false,
          ondismiss: function () {
            setLoading(false);
          },
        },
        handler: async function (response: any) {
          try {
            // 3. Verify Razorpay payment signature on backend
            const verifyRes = await fetch('/api/razorpay/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                customer: form,
                items: lineItems,
                acceptedPolicies: true,
              }),
            });

            const verifyData = await verifyRes.json();

            if (verifyRes.ok && verifyData.success) {
              onOrderPlaced(verifyData.order, response.razorpay_payment_id || verifyData.order.id);
            } else {
              setError(verifyData.error || 'Payment verification failed. Please contact support.');
            }
          } catch (err: any) {
            console.error('Payment verification error:', err);
            setError('Payment verification failed. If your money was deducted, it will be refunded or your order confirmed shortly.');
          } finally {
            setLoading(false);
          }
        },
      };

      if (!window.Razorpay) {
        throw new Error('Razorpay SDK failed to load. Please refresh and check your internet connection.');
      }

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (resp: any) {
        console.error('Payment failed:', resp.error);
        setError(`Payment failed: ${resp.error.description || 'Transaction cancelled'}`);
        setLoading(false);
      });
      rzp.open();
    } catch (err: any) {
      console.error('Checkout error:', err);
      setError(err.message || 'Payment processing error. Please try again.');
      setLoading(false);
    }
  };


  return (
    <div className="min-h-screen bg-[#FAF6F1] text-[#2B2723] flex flex-col selection:bg-[#7A1B38] selection:text-white">
      
      {/* Checkout Minimalist Header */}
      <header className="bg-white border-b border-[#E4D9CC] sticky top-0 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 h-16 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#8A8178] hover:text-[#7A1B38] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Continue Shopping</span>
          </Link>

          <Link href="/" className="flex items-center justify-center">
            <Image
              src="/images/saga-fabrics-new.webp"
              alt="Saga Fabrics"
              width={160}
              height={50}
              priority
              className="h-10 w-auto object-contain"
            />
          </Link>

          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1B4D3E] bg-[#1B4D3E]/10 px-3 py-1 rounded-full border border-[#1B4D3E]/20">
            <Lock className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">256-Bit SSL Secure</span>
            <span className="sm:hidden">Secure</span>
          </div>
        </div>
      </header>

      {/* Main Checkout Body */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-8 sm:py-12 w-full">
        {checkoutItems.length === 0 && !completedOrder ? (
          <div className="max-w-md mx-auto text-center py-16 bg-white rounded-3xl p-8 border border-[#E4D9CC] shadow-sm space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#FAF6F1] mx-auto flex items-center justify-center text-[#7A1B38]">
              <ShoppingBag className="w-8 h-8 opacity-60" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-[#2B2723]">
              Your Bag is Empty
            </h2>
            <p className="text-xs text-[#8A8178]">
              You don't have any items in your checkout session. Browse our collection to add handcrafted suits & kurtis.
            </p>
            <Link
              href="/"
              className="inline-flex items-center justify-center px-6 py-3 bg-[#7A1B38] hover:bg-[#5C142A] text-white text-xs font-bold rounded-full shadow-md transition-colors"
            >
              Explore Collection
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            
            {/* ================================================================= */}
            {/* LEFT COLUMN (7 Cols): SHIPPING DETAILS FORM & TRUST POLICIES     */}
            {/* ================================================================= */}
            <div className="lg:col-span-7 space-y-8">
              
              <form onSubmit={handlePay} className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E4D9CC] shadow-sm space-y-6">
                
                {/* Form Heading */}
                <div className="border-b border-[#F3ECE2] pb-4">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#7A1B38]">
                    Step 1 of 2
                  </span>
                  <h1 className="text-xl sm:text-2xl font-serif font-bold text-[#2B2723] mt-0.5">
                    Shipping & Delivery Details
                  </h1>
                  <p className="text-xs text-[#8A8178] mt-1">
                    Free express doorstep delivery across all PIN codes in India directly from Jaipur.
                  </p>
                </div>

                {/* Error Banner */}
                {error && (
                  <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3 text-rose-800 text-xs">
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
                    <div>
                      <p className="font-bold">Checkout Notice</p>
                      <p className="mt-0.5 leading-relaxed">{error}</p>
                    </div>
                  </div>
                )}

                {/* Contact Information */}
                <div className="space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#2B2723]">
                    1. Contact Information
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#2B2723] mb-1.5">
                        Full Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        placeholder="e.g. Ananya Sharma"
                        required
                        className="w-full px-4 py-3 rounded-2xl border border-[#DCD3C7] focus:border-[#7A1B38] focus:ring-2 focus:ring-[#7A1B38]/10 text-xs outline-none bg-[#FAF6F1]/50 focus:bg-white transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#2B2723] mb-1.5 flex items-center justify-between">
                        <span>Mobile Number <span className="text-rose-500">*</span></span>
                        <span className="text-[10px] text-[#1B4D3E] font-bold">For Live Tracking</span>
                      </label>
                      <input
                        type="tel"
                        name="phone"
                        value={form.phone}
                        onChange={handleChange}
                        placeholder="10-digit mobile (e.g. 9876543210)"
                        maxLength={10}
                        required
                        className="w-full px-4 py-3 rounded-2xl border border-[#DCD3C7] focus:border-[#7A1B38] focus:ring-2 focus:ring-[#7A1B38]/10 text-xs outline-none bg-[#FAF6F1]/50 focus:bg-white transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2B2723] mb-1.5 flex items-center justify-between">
                      <span>Email Address <span className="text-rose-500">*</span></span>
                      <span className="text-[10px] text-[#8A8178]">Order receipt will be sent here</span>
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="your.email@example.com"
                      required
                      className="w-full px-4 py-3 rounded-2xl border border-[#DCD3C7] focus:border-[#7A1B38] focus:ring-2 focus:ring-[#7A1B38]/10 text-xs outline-none bg-[#FAF6F1]/50 focus:bg-white transition-all"
                    />
                  </div>
                </div>

                {/* Delivery Address */}
                <div className="space-y-4 pt-4 border-t border-[#F3ECE2]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#2B2723]">
                    2. Doorstep Delivery Address
                  </h3>

                  <div>
                    <label className="block text-xs font-semibold text-[#2B2723] mb-1.5">
                      House / Flat No., Building & Street Address <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      name="address"
                      value={form.address}
                      onChange={handleChange}
                      rows={2}
                      placeholder="e.g. Flat 304, Green Heights, MG Road, near City Center"
                      required
                      className="w-full px-4 py-3 rounded-2xl border border-[#DCD3C7] focus:border-[#7A1B38] focus:ring-2 focus:ring-[#7A1B38]/10 text-xs outline-none bg-[#FAF6F1]/50 focus:bg-white transition-all resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#2B2723] mb-1.5">
                        City <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="city"
                        value={form.city}
                        onChange={handleChange}
                        placeholder="e.g. Jaipur"
                        required
                        className="w-full px-4 py-3 rounded-2xl border border-[#DCD3C7] focus:border-[#7A1B38] focus:ring-2 focus:ring-[#7A1B38]/10 text-xs outline-none bg-[#FAF6F1]/50 focus:bg-white transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#2B2723] mb-1.5">
                        State <span className="text-rose-500">*</span>
                      </label>
                      <select
                        name="state"
                        value={form.state}
                        onChange={handleChange}
                        required
                        className="w-full px-3 py-3 rounded-2xl border border-[#DCD3C7] focus:border-[#7A1B38] focus:ring-2 focus:ring-[#7A1B38]/10 text-xs outline-none bg-[#FAF6F1]/50 focus:bg-white transition-all cursor-pointer"
                      >
                        {INDIAN_STATES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#2B2723] mb-1.5">
                        PIN Code <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="pincode"
                        value={form.pincode}
                        onChange={handleChange}
                        placeholder="6-digit PIN"
                        maxLength={6}
                        required
                        className="w-full px-4 py-3 rounded-2xl border border-[#DCD3C7] focus:border-[#7A1B38] focus:ring-2 focus:ring-[#7A1B38]/10 text-xs outline-none bg-[#FAF6F1]/50 focus:bg-white transition-all font-mono"
                      />
                    </div>
                  </div>

                  {/* Dynamic Realistic Delivery Window (5-7 Days Trust Factor) */}
                  {deliveryEstimate.isValid && (
                    <div className="p-3.5 bg-[#FAF6F1] border border-[#E4D9CC] rounded-2xl flex items-start sm:items-center justify-between gap-3 text-xs animate-fadeIn">
                      <div className="flex items-start sm:items-center gap-2.5">
                        <div className="p-1.5 rounded-lg bg-[#1B4D3E]/10 text-[#1B4D3E] shrink-0 mt-0.5 sm:mt-0">
                          <Truck className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-[#1B4D3E]">
                              Estimated Delivery: {deliveryEstimate.dateRangeText}
                            </span>
                            <span className="text-[10px] font-semibold text-[#8A8178]">
                              ({deliveryEstimate.minDays}–{deliveryEstimate.maxDays} Business Days)
                            </span>
                          </div>
                          <span className="text-[11px] text-[#63584F] block mt-0.5">
                            Dispatched within 24–48h directly from Jaipur Atelier via Delhivery / Bluedart
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] uppercase font-bold text-[#1B4D3E] bg-[#1B4D3E]/15 px-2.5 py-1 rounded-md shrink-0">
                        FREE SHIPPING
                      </span>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-[#2B2723] mb-1.5">
                      Landmark / Special Instructions (Optional)
                    </label>
                    <input
                      type="text"
                      name="notes"
                      value={form.notes}
                      onChange={handleChange}
                      placeholder="e.g. Near Metro Pillar 12, Deliver after 2 PM"
                      className="w-full px-4 py-3 rounded-2xl border border-[#DCD3C7] focus:border-[#7A1B38] focus:ring-2 focus:ring-[#7A1B38]/10 text-xs outline-none bg-[#FAF6F1]/50 focus:bg-white transition-all"
                    />
                  </div>
                </div>

                {/* Payment method */}
                <div className="space-y-3 pt-2">
                  <h3 className="font-serif font-bold text-base text-[#2B2723]">Payment method</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {([
                      {
                        id: 'Prepaid' as const,
                        icon: Smartphone,
                        title: 'Pay online',
                        note: 'UPI, cards or netbanking',
                        badge: onlineSaving > 0 ? `Save ${PREPAID_DISCOUNT_LABEL} · ₹${onlineSaving.toLocaleString('en-IN')} off` : `Save ${PREPAID_DISCOUNT_LABEL}`,
                      },
                      {
                        id: 'COD' as const,
                        icon: Banknote,
                        title: 'Cash on Delivery',
                        note: 'Pay when the parcel arrives',
                        badge: null,
                      },
                    ]).map((opt) => {
                      const selected = paymentMethod === opt.id;
                      const Icon = opt.icon;
                      return (
                        <label
                          key={opt.id}
                          className={`relative flex items-start gap-3 p-4 rounded-2xl border-2 cursor-pointer transition-colors ${
                            selected ? 'border-[#7A1B38] bg-[#7A1B38]/5' : 'border-[#E4D9CC] bg-white hover:border-[#C9B8A6]'
                          }`}
                        >
                          <input
                            type="radio"
                            name="paymentMethod"
                            value={opt.id}
                            checked={selected}
                            onChange={() => {
                              setPaymentMethod(opt.id);
                              if (error) setError(null);
                            }}
                            className="mt-1 accent-[#7A1B38]"
                          />
                          <div className="min-w-0">
                            <span className="flex items-center gap-1.5 text-sm font-bold text-[#2B2723]">
                              <Icon className="w-4 h-4 text-[#7A1B38]" />
                              {opt.title}
                            </span>
                            <span className="block text-[11px] text-[#8A8178] mt-0.5">{opt.note}</span>
                            {opt.badge && (
                              <span className="inline-block mt-2 text-[10px] font-bold uppercase tracking-wide text-[#1B4D3E] bg-[#1B4D3E]/10 px-2 py-0.5 rounded">
                                {opt.badge}
                              </span>
                            )}
                          </div>
                        </label>
                      );
                    })}
                  </div>
                  {isCod && onlineSaving > 0 && (
                    <p className="text-[11px] text-[#63584F]">
                      Tip: pay online instead and save ₹{onlineSaving.toLocaleString('en-IN')} on this order.
                    </p>
                  )}
                </div>

                {/* Open package note + policy agreement */}
                <div className="space-y-3">
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex items-start gap-3">
                    <PackageX className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                    <div className="text-xs text-amber-900 leading-relaxed">
                      <p className="font-bold">Do not accept an opened package</p>
                      <p className="mt-0.5">{OPEN_PACKAGE_NOTE}</p>
                    </div>
                  </div>

                  <label className="flex items-start gap-3 p-4 rounded-2xl border border-[#E4D9CC] bg-[#FAF6F1]/60 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={agreed}
                      onChange={(e) => {
                        setAgreed(e.target.checked);
                        if (error) setError(null);
                      }}
                      className="mt-0.5 w-4 h-4 accent-[#7A1B38] shrink-0"
                    />
                    <span className="text-xs text-[#2B2723] leading-relaxed">
                      By placing this order, I agree to the{' '}
                      <Link href="/terms-and-conditions" target="_blank" className="text-[#7A1B38] font-semibold underline">
                        Terms &amp; Conditions
                      </Link>
                      ,{' '}
                      <Link href="/privacy-policy" target="_blank" className="text-[#7A1B38] font-semibold underline">
                        Privacy Policy
                      </Link>
                      ,{' '}
                      <Link href="/refund-policy" target="_blank" className="text-[#7A1B38] font-semibold underline">
                        Cancellation &amp; Refund Policy
                      </Link>{' '}
                      and{' '}
                      <Link href="/shipping-policy" target="_blank" className="text-[#7A1B38] font-semibold underline">
                        Shipping Policy
                      </Link>
                      , including the note above about opened packages.
                    </span>
                  </label>
                </div>

                {/* Primary Payment Trigger Button */}
                <div className="pt-2 space-y-3">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-4 px-6 bg-[#7A1B38] hover:bg-[#5C142A] text-white font-bold text-sm sm:text-base rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center gap-3 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed group"
                  >
                    {isCod ? <Banknote className="w-5 h-5 text-[#B59757]" /> : <Lock className="w-5 h-5 text-[#B59757]" />}
                    <span>
                      {loading
                        ? isCod
                          ? 'Placing your order...'
                          : 'Connecting to Secure Gateway...'
                        : isCod
                          ? `Place order · Pay ₹${totals.total.toLocaleString('en-IN')} on delivery`
                          : `Pay ₹${totals.total.toLocaleString('en-IN')} online`}
                    </span>
                  </button>

                  <div className="flex items-center justify-center gap-2 text-[11px] text-[#8A8178] text-center">
                    <ShieldCheck className="w-4 h-4 text-[#1B4D3E] shrink-0" />
                    <span>
                      {isCod
                        ? 'Pay the courier in cash when your parcel arrives.'
                        : 'Secured by Razorpay · UPI (GPay/PhonePe/Paytm), Cards & NetBanking'}
                    </span>
                  </div>

                </div>

              </form>

              {/* ================================================================= */}
              {/* DEDICATED POLICY & TRUST SECTION (CRITICAL REQUIREMENT)            */}
              {/* ================================================================= */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E4D9CC] shadow-sm space-y-5">
                <div className="flex items-center gap-2 text-[#7A1B38]">
                  <ShieldCheck className="w-5 h-5" />
                  <h3 className="font-serif font-bold text-base text-[#2B2723]">
                    Customer Trust & Store Policies
                  </h3>
                </div>

                <p className="text-xs text-[#8A8178] leading-relaxed">
                  We believe in 100% transparency. Please review our official merchant policies before completing your order:
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                  
                  {/* Cancellation & Refund Policy Link Card */}
                  <Link
                    href="/refund-policy"
                    target="_blank"
                    className="p-4 rounded-2xl bg-[#FAF6F1] border border-[#E4D9CC] hover:border-[#7A1B38] transition-all group flex items-start gap-3"
                  >
                    <div className="p-2 rounded-xl bg-white text-[#7A1B38] shrink-0 group-hover:scale-105 transition-transform">
                      <RotateCcw className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-[#2B2723] group-hover:text-[#7A1B38]">
                        Cancellation & Refund
                      </h4>
                      <p className="text-[11px] text-[#8A8178] mt-0.5 leading-relaxed">
                        12-hour cancellation window • 7-day free replacement for defects or size exchange.
                      </p>
                    </div>
                  </Link>

                  {/* Shipping & Delivery Policy Link Card */}
                  <Link
                    href="/shipping-policy"
                    target="_blank"
                    className="p-4 rounded-2xl bg-[#FAF6F1] border border-[#E4D9CC] hover:border-[#7A1B38] transition-all group flex items-start gap-3"
                  >
                    <div className="p-2 rounded-xl bg-white text-[#1B4D3E] shrink-0 group-hover:scale-105 transition-transform">
                      <Truck className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-[#2B2723] group-hover:text-[#7A1B38]">
                        Shipping & Delivery
                      </h4>
                      <p className="text-[11px] text-[#8A8178] mt-0.5 leading-relaxed">
                        Free express delivery pan-India • Dispatched within 24h from Jaipur with live AWB tracking.
                      </p>
                    </div>
                  </Link>

                  {/* Privacy Policy Link Card */}
                  <Link
                    href="/privacy-policy"
                    target="_blank"
                    className="p-4 rounded-2xl bg-[#FAF6F1] border border-[#E4D9CC] hover:border-[#7A1B38] transition-all group flex items-start gap-3"
                  >
                    <div className="p-2 rounded-xl bg-white text-[#4285F4] shrink-0 group-hover:scale-105 transition-transform">
                      <Lock className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-[#2B2723] group-hover:text-[#7A1B38]">
                        Privacy Policy
                      </h4>
                      <p className="text-[11px] text-[#8A8178] mt-0.5 leading-relaxed">
                        100% confidential • Encrypted transaction data • No spam guarantee.
                      </p>
                    </div>
                  </Link>

                  {/* Terms & Conditions Link Card */}
                  <Link
                    href="/terms-and-conditions"
                    target="_blank"
                    className="p-4 rounded-2xl bg-[#FAF6F1] border border-[#E4D9CC] hover:border-[#7A1B38] transition-all group flex items-start gap-3"
                  >
                    <div className="p-2 rounded-xl bg-white text-[#B59757] shrink-0 group-hover:scale-105 transition-transform">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-[#2B2723] group-hover:text-[#7A1B38]">
                        Terms & Conditions
                      </h4>
                      <p className="text-[11px] text-[#8A8178] mt-0.5 leading-relaxed">
                        Official terms governing purchases, warranties, and verified artisan craftsmanship.
                      </p>
                    </div>
                  </Link>

                </div>

                {/* Direct Founder Helpline Note */}
                <div className="p-3.5 bg-[#FAF6F1] rounded-2xl border border-[#E4D9CC] flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-[#7A1B38] shrink-0" />
                    <span className="text-[#2B2723] font-medium">
                      Questions regarding sizing or dispatch? Email us:
                    </span>
                  </div>
                  <a href="mailto:support@sagafabrics.in" className="text-[#7A1B38] font-bold underline hover:text-[#5C142A]">
                    support@sagafabrics.in
                  </a>
                </div>

              </div>

            </div>

            {/* ================================================================= */}
            {/* RIGHT COLUMN (5 Cols): STICKY ORDER SUMMARY & TRUST GUARANTEES   */}
            {/* ================================================================= */}
            <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
              
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E4D9CC] shadow-sm space-y-6">
                
                {/* Header */}
                <div className="flex items-center justify-between border-b border-[#F3ECE2] pb-4">
                  <h2 className="font-serif font-bold text-lg text-[#2B2723]">
                    Order Summary
                  </h2>
                  <span className="text-xs font-mono font-bold text-[#7A1B38] bg-[#7A1B38]/10 px-2.5 py-1 rounded-full">
                    {effectiveCount} {effectiveCount === 1 ? 'item' : 'items'}
                  </span>
                </div>

                {/* Items List */}
                <div className="space-y-4 max-h-80 overflow-y-auto pr-1 divide-y divide-[#F3ECE2]">
                  {checkoutItems.map((item, idx) => (
                    <div key={`${item.productId}-${item.size}-${idx}`} className="pt-3.5 first:pt-0 flex gap-3.5 items-center">
                      <div className="relative w-16 h-20 rounded-xl overflow-hidden bg-[#FAF6F1] border border-[#E4D9CC] shrink-0">
                        <Image
                          src={item.image}
                          alt={item.productTitle}
                          fill
                          sizes="64px"
                          className="object-cover object-top"
                        />
                        <span className="absolute top-1 right-1 w-4 h-4 bg-[#7A1B38] text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                          {item.quantity}
                        </span>
                      </div>

                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-serif font-bold text-[#2B2723] line-clamp-1">
                          {item.productTitle}
                        </h4>
                        <div className="mt-0.5 flex items-center gap-2">
                          <span className="text-[10px] font-semibold text-[#8A8178]">
                            {item.size === 'Unstitched' ? 'Unstitched Fabric' : `Size: ${item.size}`}
                          </span>
                          <span className="text-[10px] text-[#8A8178]">
                            Qty: {item.quantity}
                          </span>
                        </div>
                        <p className="font-serif font-bold text-xs text-[#2B2723] mt-1">
                          ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Price Breakdown */}
                <div className="pt-4 border-t border-[#F3ECE2] space-y-2 text-xs">
                  <div className="flex justify-between text-[#8A8178]">
                    <span>Items Subtotal:</span>
                    <span className="font-medium text-[#2B2723]">
                      ₹{effectiveTotal.toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="flex justify-between items-start text-[#1B4D3E] font-medium">
                    <div>
                      <span>Express Doorstep Delivery:</span>
                      <span className="text-[10px] text-[#8A8178] block">
                        {deliveryEstimate.isValid
                          ? `Expected: ${deliveryEstimate.dateRangeText} (${deliveryEstimate.minDays}–${deliveryEstimate.maxDays} days)`
                          : 'Expected in 5–7 business days'}
                      </span>
                    </div>
                    <span className="font-bold uppercase tracking-wider text-[11px] bg-[#1B4D3E]/10 px-2 py-0.5 rounded text-[#1B4D3E]">
                      FREE
                    </span>
                  </div>

                  {totals.discount > 0 && (
                    <div className="flex justify-between text-[#1B4D3E] font-semibold">
                      <span>Online payment discount ({PREPAID_DISCOUNT_LABEL}):</span>
                      <span>−₹{totals.discount.toLocaleString('en-IN')}</span>
                    </div>
                  )}

                  <div className="pt-3 border-t border-[#E4D9CC] flex justify-between items-baseline">
                    <div>
                      <span className="font-serif font-bold text-base text-[#2B2723] block">
                        {isCod ? 'Pay on Delivery' : 'Total Amount Payable'}
                      </span>
                      <span className="text-[10px] text-[#8A8178]">
                        Inclusive of all taxes
                      </span>
                    </div>
                    <span className="font-serif text-2xl font-bold text-[#7A1B38]">
                      ₹{totals.total.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                {/* Trust Badges */}
                <div className="p-4 bg-[#FAF6F1] rounded-2xl border border-[#E4D9CC] space-y-2 text-[11px] text-[#615850]">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#1B4D3E] shrink-0" />
                    <span>Free shipping across India</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#1B4D3E] shrink-0" />
                    <span>Personally inspected by founders Gaurav & Sonica</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#1B4D3E] shrink-0" />
                    <span>Dispatched in 24 hours from Jaipur Atelier</span>
                  </div>
                </div>

              </div>

            </div>

          </div>
        )}
      </main>

      {/* Order Success Confetti Modal */}
      {completedOrder && (
        <OrderSuccessModal
          order={completedOrder}
          onClose={() => {
            setCompletedOrder(null);
            router.push('/');
          }}
        />
      )}

    </div>
  );
}
