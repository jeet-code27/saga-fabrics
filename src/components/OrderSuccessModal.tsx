'use client';

import React, { useEffect } from 'react';
import Image from 'next/image';
import { Order } from '@/types';
import confetti from 'canvas-confetti';
import { CheckCircle, Package, Truck, Download, Home } from 'lucide-react';
import { OPEN_PACKAGE_NOTE } from '@/lib/checkout';

interface OrderSuccessModalProps {
  order: Order | null;
  onClose: () => void;
}

export const OrderSuccessModal: React.FC<OrderSuccessModalProps> = ({ order, onClose }) => {
  // BUG 3 FIX: useEffect MUST be before any early return (React Rules of Hooks)
  useEffect(() => {
    if (!order) return;
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#8B263E', '#C85A32', '#D4AF37', '#10B981'],
      });
    } catch (e) {
      console.log('Confetti trigger fallback');
    }
  }, [order]);

  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  const isCod = order.paymentMethod === 'COD';

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-[#E7E0D6] animate-scaleUp">
        
        {/* Celebration Header */}
        <div className="bg-gradient-to-br from-[#8B263E] to-[#721E32] text-white p-6 text-center relative">
          <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center mx-auto mb-3 border border-white/30">
            <CheckCircle className="w-10 h-10 text-[#FFD700]" />
          </div>
          <span className="text-xs uppercase tracking-widest text-[#FFD700] font-bold">
            {isCod ? 'Cash on Delivery' : 'Payment Verified'}
          </span>
          <h2 className="text-2xl font-bold font-serif mt-1">Order Placed Successfully!</h2>
          <p className="text-xs text-white/80 mt-1">Thank you for choosing SAGA FABRICS</p>
        </div>

        {/* Order Details Body */}
        <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
          
          {/* Order ID & Payment Info */}
          <div className="p-3.5 bg-[#FAF7F2] rounded-2xl border border-[#E7E0D6] flex items-center justify-between text-xs">
            <div>
              <span className="text-[#78716C] block">Order Number</span>
              <strong className="text-[#8B263E] text-sm font-bold">{order.id}</strong>
            </div>
            <div className="text-right">
              <span className="text-[#78716C] block">{isCod ? 'Pay on delivery' : 'Paid online'}</span>
              <strong className="text-[#1C1917] text-sm font-bold">₹{order.totalAmount.toLocaleString('en-IN')}</strong>
              {!isCod && order.discount ? (
                <span className="block text-[10px] text-[#1B4D3E] font-semibold">You saved ₹{order.discount.toLocaleString('en-IN')}</span>
              ) : null}
            </div>
          </div>

          {/* Products Bought Summary */}
          <div className="space-y-2.5">
            <span className="text-[11px] font-bold text-[#78716C] uppercase tracking-wider block">
              Purchased Products ({order.items.length} {order.items.length > 1 ? 'Items' : 'Item'})
            </span>
            {order.items.map((it, idx) => (
              <div key={idx} className="p-3 bg-white rounded-2xl border border-[#E7E0D6] flex items-center gap-3">
                <Image
                  src={it.image}
                  alt={it.productTitle}
                  width={56}
                  height={72}
                  className="w-12 h-16 object-cover object-top rounded-xl border border-[#E7E0D6] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-[#1C1917] font-serif truncate" title={it.productTitle}>
                    {it.productTitle}
                  </h4>
                  <div className="flex items-center gap-2 text-xs text-[#57534E] mt-1 flex-wrap">
                    <span>
                      Type: <strong className="text-[#8B263E]">{it.size === 'Unstitched' ? 'Unstitched Set' : `Size: ${it.size}`}</strong>
                    </span>
                    <span>•</span>
                    <span>Qty: <strong>{it.quantity || 1}</strong></span>
                    <span>•</span>
                    <span>₹{(it.price * (it.quantity || 1)).toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Customer Shipping Info */}
          <div className="p-4 bg-[#FAF7F2] rounded-2xl border border-[#E7E0D6] space-y-1.5 text-xs text-[#57534E]">
            <h5 className="font-bold text-[#1C1917] uppercase tracking-wider text-[11px] mb-2 flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-[#8B263E]" /> Shipping Address
            </h5>
            <p className="font-bold text-[#1C1917]">{order.customer.name}</p>
            <p>{order.customer.address}, {order.customer.city}, {order.customer.state} - {order.customer.pincode}</p>
            <p className="text-[#78716C]">Phone: {order.customer.phone}</p>
          </div>

          {/* Tracking Timeline */}
          <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
            <Package className="w-5 h-5 text-emerald-700 shrink-0" />
            <div>
              <p className="font-bold">Dispatching in 24 Hours from Workshop</p>
              <p className="text-[11px] text-emerald-800">Order confirmation & live courier tracking updates will be sent to your registered Email address.</p>
            </div>
          </div>

          <p className="p-3 bg-amber-50 rounded-2xl border border-amber-200 text-[11px] text-amber-900 leading-relaxed">
            <strong>Please note:</strong> {OPEN_PACKAGE_NOTE}
          </p>

        </div>

        {/* Modal Actions */}
        <div className="p-5 bg-[#FAF7F2] border-t border-[#E7E0D6] flex flex-col sm:flex-row items-center gap-3">
          <button
            onClick={handlePrint}
            className="w-full sm:w-1/2 py-3 px-4 bg-white border border-[#E7E0D6] hover:bg-gray-100 text-[#1C1917] font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors"
          >
            <Download className="w-4 h-4 text-[#8B263E]" /> Save Receipt
          </button>
          
          <button
            onClick={onClose}
            className="w-full sm:w-1/2 py-3 px-4 bg-[#8B263E] hover:bg-[#721E32] text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors"
          >
            <Home className="w-4 h-4" /> Continue Shopping
          </button>
        </div>

      </div>
    </div>
  );
};
