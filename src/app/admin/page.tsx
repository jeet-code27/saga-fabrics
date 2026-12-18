'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { Order, OrderStatus } from '@/types';
import Link from 'next/link';
import { ProductManager } from '@/components/admin/ProductManager';
import {
  Lock,
  ShoppingBag,
  IndianRupee,
  Package,
  Clock,
  CheckCircle2,
  Search,
  Eye,
  Trash2,
  ArrowLeft,
  RefreshCw,
  MapPin,
  Phone,
  Mail,
  X,
  Printer,
  Send,
} from 'lucide-react';

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [passcode, setPasscode] = useState('');
  const [passError, setPassError] = useState('');

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const [sendingEmailId, setSendingEmailId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const [tab, setTab] = useState<'orders' | 'products'>('orders');

  // The passcode is checked on the server; the session lives in an httpOnly cookie.
  useEffect(() => {
    try {
      localStorage.removeItem('saga_admin_auth'); // old client-side session
    } catch {}
    fetch('/api/admin/session')
      .then((r) => r.json())
      .then((d) => {
        if (d.authenticated) {
          setIsAuthenticated(true);
          fetchOrders();
        }
      })
      .catch(() => {})
      .finally(() => setCheckingAuth(false));
  }, []);

  const handleResendEmail = async (orderId: string, type: 'confirmation' | 'status_update' | 'admin_alert' = 'confirmation') => {
    setSendingEmailId(orderId);
    setToastMsg(null);
    try {
      const res = await fetch('/api/orders/resend-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, type }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setToastMsg({ text: `✉️ Email sent successfully to customer for order ${orderId}!`, type: 'success' });
      } else {
        setToastMsg({ text: data.error || 'Failed to send email', type: 'error' });
      }
    } catch (err) {
      setToastMsg({ text: 'Network error resending email', type: 'error' });
    } finally {
      setSendingEmailId(null);
      setTimeout(() => setToastMsg(null), 5000);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      if (res.ok) {
        setPasscode('');
        setIsAuthenticated(true);
        fetchOrders();
      } else {
        const data = await res.json().catch(() => ({}));
        setPassError(data.error === 'Incorrect passcode' ? 'Incorrect Admin Passcode. Please try again.' : data.error || 'Login failed');
      }
    } catch {
      setPassError('Network error. Please try again.');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' }).catch(() => {});
    setIsAuthenticated(false);
  };

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/orders');
      const data = await res.json();
      if (res.ok && data.orders) {
        setOrders(data.orders);
      }
    } catch (err) {
      console.error('Error loading admin orders:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (res.ok && data.order) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
        );
        if (selectedOrder && selectedOrder.id === orderId) {
          setSelectedOrder({ ...selectedOrder, status: newStatus });
        }
      }
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!confirm(`Are you sure you want to delete order ${orderId}?`)) return;

    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setOrders((prev) => prev.filter((o) => o.id !== orderId));
        if (selectedOrder?.id === orderId) setSelectedOrder(null);
      }
    } catch (err) {
      console.error('Error deleting order:', err);
    }
  };

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      order.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.customer.phone.includes(searchQuery) ||
      (order.razorpayPaymentId && order.razorpayPaymentId.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesStatus = statusFilter === 'ALL' || order.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalRevenue = orders.reduce((sum, o) => sum + o.totalAmount, 0);
  const totalOrders = orders.length;
  const totalUnitsSold = orders.reduce(
    (sum, o) => sum + (o.items?.reduce((s, it) => s + (it.quantity || 1), 0) || 0),
    0
  );
  const pendingShipments = orders.filter((o) => o.status === 'Processing' || o.status === 'Pending').length;
  const deliveredOrders = orders.filter((o) => o.status === 'Delivered').length;

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#FDFBF7] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[#9E6962] border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs text-[#78716C] font-medium tracking-wide">Verifying session...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#FDFBF7] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full border border-[#EDE7E1] shadow-xl text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-[#9E6962]/10 flex items-center justify-center text-[#9E6962] mx-auto">
            <Lock className="w-8 h-8" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold tracking-widest text-[#7D8F85]">Store Management</span>
            <h1 className="text-2xl font-bold font-serif text-[#2D2A26] mt-1">SAGA FABRICS Admin</h1>
            <p className="text-xs text-[#78716C] mt-1">Enter admin passcode to view store orders.</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {passError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
                {passError}
              </div>
            )}
            <input
              type="password"
              placeholder="Enter Admin Passcode"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              className="w-full px-4 py-3 bg-[#FDFBF7] border border-[#EDE7E1] rounded-xl text-sm focus:outline-none focus:border-[#9E6962] text-center font-mono"
            />
            <button
              type="submit"
              className="w-full py-3.5 bg-[#9E6962] hover:bg-[#885650] text-white font-bold text-sm rounded-xl shadow-md transition-colors"
            >
              Access Dashboard
            </button>
          </form>

          <div className="pt-2 border-t border-[#EDE7E1]">
            <Link href="/" className="text-xs text-[#78716C] hover:text-[#9E6962] flex items-center justify-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Store Homepage
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-[#2D2A26] flex flex-col">
      {/* Admin Top Header */}
      <header className="bg-white border-b border-[#EDE7E1] sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-20">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <Link href="/" className="p-1.5 sm:p-2 rounded-full hover:bg-gray-100 text-[#78716C] hover:text-[#9E6962] transition-colors shrink-0" title="Back to storefront">
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <Image src="/images/saga-fabrics-new.webp" alt="Saga Fabrics" width={110} height={36} className="h-8 sm:h-10 w-auto object-contain shrink-0" priority />
              <div className="min-w-0">
                <h1 className="text-base sm:text-xl font-bold font-serif text-[#9E6962] truncate">Admin</h1>
                <p className="text-[11px] text-[#78716C] font-medium hidden sm:block">Orders, products & stock</p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {tab === 'orders' && <button
                onClick={fetchOrders}
                className="p-2 sm:p-2.5 rounded-full bg-[#FDFBF7] hover:bg-[#9E6962] hover:text-white border border-[#EDE7E1] text-[#2D2A26] transition-all text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                title="Refresh Order List"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>}
              <button
                onClick={handleLogout}
                className="px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-full border border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100 text-xs font-semibold transition-colors cursor-pointer"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Section tabs */}
      <nav className="bg-white border-b border-[#EDE7E1]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-1">
          {(['orders', 'products'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-5 py-3 text-sm font-semibold border-b-2 -mb-px capitalize cursor-pointer ${
                tab === t ? 'border-[#7A1B38] text-[#7A1B38]' : 'border-transparent text-[#78716C]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </nav>

      {tab === 'products' && <ProductManager />}

      {/* Main Admin Body */}
      {tab === 'orders' && <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 flex-1 w-full space-y-5 sm:space-y-8">

        {/* Toast Alert Banner */}
        {toastMsg && (
          <div className={`p-4 rounded-2xl border text-sm font-semibold flex items-center justify-between shadow-md transition-all ${toastMsg.type === 'success' ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : 'bg-rose-50 border-rose-300 text-rose-800'
            }`}>
            <span>{toastMsg.text}</span>
            <button onClick={() => setToastMsg(null)} className="p-1 hover:opacity-75">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* KPI Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          <div className="bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-[#EDE7E1] shadow-xs flex items-center gap-3">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[#9E6962]/10 flex items-center justify-center text-[#9E6962] shrink-0">
              <IndianRupee className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] sm:text-[11px] text-[#78716C] font-medium block truncate">Total Revenue</span>
              <h3 className="text-lg sm:text-2xl font-bold text-[#2D2A26] font-serif truncate">₹{totalRevenue.toLocaleString('en-IN')}</h3>
            </div>
          </div>

          <div className="bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-[#EDE7E1] shadow-xs flex items-center gap-3">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-700 shrink-0">
              <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] sm:text-[11px] text-[#78716C] font-medium block truncate">Total Orders</span>
              <h3 className="text-lg sm:text-2xl font-bold text-[#2D2A26] font-serif truncate">{totalOrders}</h3>
            </div>
          </div>

          <div className="bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-[#EDE7E1] shadow-xs flex items-center gap-3">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-purple-50 flex items-center justify-center text-purple-700 shrink-0">
              <Package className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] sm:text-[11px] text-[#78716C] font-medium block truncate">Total Units</span>
              <h3 className="text-lg sm:text-2xl font-bold text-[#2D2A26] font-serif truncate">{totalUnitsSold}</h3>
            </div>
          </div>

          <div className="bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-[#EDE7E1] shadow-xs flex items-center gap-3">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-700 shrink-0">
              <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] sm:text-[11px] text-[#78716C] font-medium block truncate">Pending Dispatch</span>
              <h3 className="text-lg sm:text-2xl font-bold text-[#2D2A26] font-serif truncate">{pendingShipments}</h3>
            </div>
          </div>

          <div className="bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-[#EDE7E1] shadow-xs flex items-center gap-3 col-span-2 sm:col-span-1">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[#7D8F85]/15 flex items-center justify-center text-[#7D8F85] shrink-0">
              <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] sm:text-[11px] text-[#78716C] font-medium block truncate">Delivered Orders</span>
              <h3 className="text-lg sm:text-2xl font-bold text-[#2D2A26] font-serif truncate">{deliveredOrders}</h3>
            </div>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-[#EDE7E1] shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4">

          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-[#78716C] absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search Customer, Order ID, Phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-[#FDFBF7] border border-[#EDE7E1] rounded-xl text-xs focus:outline-none focus:border-[#9E6962]"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 w-full sm:w-auto">
            {['ALL', 'Pending', 'Processing', 'Dispatched', 'Delivered'].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 cursor-pointer ${statusFilter === status
                    ? 'bg-[#9E6962] text-white'
                    : 'bg-[#FDFBF7] text-[#5C554E] hover:bg-[#EDE7E1]'
                  }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* Orders Table & Mobile Cards */}
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-[#EDE7E1] shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[#EDE7E1] flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4">
            <h2 className="text-base sm:text-lg font-bold font-serif text-[#2D2A26]">Customer Orders List</h2>
            <span className="text-xs text-[#78716C]">Showing {filteredOrders.length} of {orders.length} orders</span>
          </div>

          {loading ? (
            <div className="p-12 text-center text-[#78716C] text-sm">Loading orders list...</div>
          ) : filteredOrders.length === 0 ? (
            <div className="p-12 text-center text-[#78716C] text-sm">No orders found matching your search.</div>
          ) : (
            <>
              {/* Mobile Orders Card View (Visible on screens < md) */}
              <div className="block md:hidden divide-y divide-[#EDE7E1]">
                {filteredOrders.map((order) => {
                  const totalUnitsInOrder = order.items?.reduce((sum, it) => sum + (it.quantity || 1), 0) || 0;
                  return (
                    <div key={order.id} className="p-4 space-y-3 hover:bg-[#FDFBF7]/60 transition-colors">
                      {/* Top Header: ID, Date & Status Dropdown */}
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-mono font-bold text-sm text-[#9E6962]">
                            {order.id}
                          </div>
                          <div className="text-[10px] text-[#78716C] mt-0.5">
                            {new Date(order.createdAt).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </div>

                        {/* Status dropdown */}
                        <select
                          value={order.status}
                          onChange={(e) => handleStatusChange(order.id, e.target.value as OrderStatus)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer focus:outline-none shrink-0 ${order.status === 'Delivered'
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                              : order.status === 'Dispatched'
                                ? 'bg-blue-100 text-blue-800 border-blue-300'
                                : order.status === 'Processing'
                                  ? 'bg-amber-100 text-amber-800 border-amber-300'
                                  : 'bg-gray-100 text-gray-800 border-gray-300'
                            }`}
                        >
                          <option value="Pending">Pending</option>
                          <option value="Processing">Processing</option>
                          <option value="Dispatched">Dispatched</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </div>

                      {/* Customer Details Box */}
                      <div className="bg-[#FDFBF7] p-2.5 rounded-xl border border-[#EDE7E1] text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#2D2A26]">{order.customer.name}</span>
                          <a
                            href={`tel:${order.customer.phone}`}
                            className="text-[#9E6962] font-semibold hover:underline flex items-center gap-1 text-[11px]"
                          >
                            <Phone className="w-3 h-3" />
                            {order.customer.phone}
                          </a>
                        </div>
                        <p className="text-[11px] text-[#78716C] truncate">
                          {order.customer.city}, {order.customer.state} ({order.customer.pincode})
                        </p>
                      </div>

                      {/* Products preview */}
                      {order.items && order.items.length > 0 && (
                        <div className="space-y-2">
                          {order.items.length > 1 && (
                            <div className="inline-flex items-center gap-1.5 bg-[#9E6962] text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-2xs">
                              <span>📦 {order.items.length} Products</span>
                              <span>•</span>
                              <span>{totalUnitsInOrder} Units</span>
                            </div>
                          )}
                          {order.items.map((item, idx) => (
                            <div key={idx} className="flex items-start gap-2.5 bg-[#FAF6F0]/80 p-2 rounded-xl border border-[#EDE7E1]">
                              <Image
                                src={item.image}
                                alt={item.productTitle}
                                width={40}
                                height={52}
                                className="w-10 h-13 object-cover object-top rounded-lg border border-[#EDE7E1] shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="font-bold text-[#2D2A26] line-clamp-1 font-serif text-xs" title={item.productTitle}>
                                  {item.productTitle}
                                </p>
                                <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                  {(!item.size || item.size.toLowerCase().includes('unstitched') || item.size.toLowerCase() === 'free size') ? (
                                    <span className="inline-block bg-[#9E6962] text-white font-bold text-[9px] px-1.5 py-0.5 rounded">
                                      Unstitched
                                    </span>
                                  ) : (
                                    <span className="inline-block bg-amber-600 text-white font-extrabold text-[9px] px-1.5 py-0.5 rounded shadow-2xs">
                                      Size: {item.size}
                                    </span>
                                  )}
                                  <span className="text-[10px] font-bold text-[#2D2A26] bg-white px-1.5 py-0.5 rounded border border-[#EDE7E1]">
                                    Qty: <strong className="text-[#9E6962]">{item.quantity || 1}</strong>
                                  </span>
                                  <span className="text-[10px] font-semibold text-[#5C554E]">
                                    ₹{(item.price * (item.quantity || 1)).toLocaleString('en-IN')}
                                  </span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Amount & Razorpay ID */}
                      <div className="flex items-center justify-between text-xs pt-1">
                        <div>
                          <span className="text-[10px] text-[#78716C] block">Total Amount</span>
                          <span className="font-bold text-sm text-[#2D2A26] font-serif">
                            ₹{order.totalAmount.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className={`inline-block text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded ${order.paymentMethod === 'COD' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>{order.paymentMethod === 'COD' ? 'COD' : 'Prepaid'}</span>
                          <span className="font-mono text-[10px] text-[#5C554E] block truncate max-w-[140px] mt-0.5">
                            {order.paymentMethod === 'COD' ? 'Collect cash on delivery' : order.razorpayPaymentId || '—'}
                          </span>
                        </div>
                      </div>

                      {/* Mobile Actions Toolbar */}
                      <div className="flex items-center gap-2 pt-2 border-t border-[#F2EAE1]">
                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="flex-1 py-2 px-3 rounded-xl bg-[#FDFBF7] hover:bg-[#9E6962] hover:text-white border border-[#EDE7E1] text-[#2D2A26] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Details</span>
                        </button>
                        <button
                          onClick={() => handleResendEmail(order.id, 'confirmation')}
                          disabled={sendingEmailId === order.id}
                          className="py-2 px-3 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white border border-blue-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                          title="Resend Email"
                        >
                          <Send className={`w-3.5 h-3.5 ${sendingEmailId === order.id ? 'animate-spin' : ''}`} />
                          <span className="hidden xs:inline">Email</span>
                        </button>
                        <button
                          onClick={() => handleDeleteOrder(order.id)}
                          className="py-2 px-3 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white border border-rose-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          title="Delete Order"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop/Tablet Orders Table (Hidden on screens < md) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FDFBF7] text-[#5C554E] font-bold border-b border-[#EDE7E1] uppercase tracking-wider">
                    <tr>
                      <th className="py-3.5 px-4">Order ID & Date</th>
                      <th className="py-3.5 px-4">Customer Details</th>
                      <th className="py-3.5 px-4">Product(s) & Specification</th>
                      <th className="py-3.5 px-4">Amount</th>
                      <th className="py-3.5 px-4">Payment</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2EAE1]">
                    {filteredOrders.map((order) => {
                      const totalUnitsInOrder = order.items?.reduce((sum, it) => sum + (it.quantity || 1), 0) || 0;
                      return (
                        <tr key={order.id} className="hover:bg-[#FDFBF7]/50 transition-colors">

                          <td className="py-4 px-4 font-mono font-bold text-[#9E6962] align-top">
                            <div>{order.id}</div>
                            <div className="text-[10px] text-[#78716C] font-sans font-normal mt-0.5">
                              {new Date(order.createdAt).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </div>
                          </td>

                          <td className="py-4 px-4 align-top">
                            <div className="font-bold text-[#2D2A26]">{order.customer.name}</div>
                            <div className="text-[#78716C]">{order.customer.phone}</div>
                            <div className="text-[11px] text-[#78716C] truncate max-w-[180px]">
                              {order.customer.city}, {order.customer.state} ({order.customer.pincode})
                            </div>
                          </td>

                          <td className="py-4 px-4 align-top">
                            {order.items && order.items.length > 0 ? (
                              <div className="space-y-2 min-w-[240px] max-w-[320px]">
                                {order.items.length > 1 && (
                                  <div className="inline-flex items-center gap-1.5 bg-[#9E6962] text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-2xs">
                                    <span>📦 {order.items.length} Products</span>
                                    <span>•</span>
                                    <span>{totalUnitsInOrder} Total Units</span>
                                  </div>
                                )}
                                {order.items.map((item, idx) => (
                                  <div key={idx} className="flex items-start gap-2.5 bg-[#FAF6F0]/80 p-2 rounded-xl border border-[#EDE7E1]">
                                    <Image
                                      src={item.image}
                                      alt={item.productTitle}
                                      width={38}
                                      height={48}
                                      className="w-9 h-11 object-cover object-top rounded-lg border border-[#EDE7E1] shrink-0"
                                    />
                                    <div className="min-w-0 flex-1">
                                      <p className="font-bold text-[#2D2A26] line-clamp-1 font-serif text-xs" title={item.productTitle}>
                                        {item.productTitle}
                                      </p>
                                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                        {(!item.size || item.size.toLowerCase().includes('unstitched') || item.size.toLowerCase() === 'free size') ? (
                                          <span className="inline-block bg-[#9E6962] text-white font-bold text-[9px] px-1.5 py-0.5 rounded">
                                            Unstitched
                                          </span>
                                        ) : (
                                          <span className="inline-block bg-amber-600 text-white font-extrabold text-[9px] px-1.5 py-0.5 rounded shadow-2xs">
                                            Size: {item.size}
                                          </span>
                                        )}
                                        <span className="text-[11px] font-bold text-[#2D2A26] bg-white px-1.5 py-0.5 rounded border border-[#EDE7E1]">
                                          Qty: <strong className="text-[#9E6962]">{item.quantity || 1}</strong>
                                        </span>
                                        <span className="text-[11px] font-semibold text-[#5C554E]">
                                          ₹{(item.price * (item.quantity || 1)).toLocaleString('en-IN')}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              'N/A'
                            )}
                          </td>

                          <td className="py-4 px-4 font-bold text-[#2D2A26] text-sm align-top">
                            <div>₹{order.totalAmount.toLocaleString('en-IN')}</div>
                            {order.items?.length > 1 && (
                              <span className="text-[10px] text-[#78716C] font-normal block mt-0.5">
                                ({order.items.length} products total)
                              </span>
                            )}
                          </td>

                          <td className="py-4 px-4 text-[11px] text-[#5C554E] align-top">
                            <span className={`inline-block text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded ${order.paymentMethod === 'COD' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>{order.paymentMethod === 'COD' ? 'COD' : 'Prepaid'}</span>
                            <span className="font-mono block mt-1">
                              {order.paymentMethod === 'COD' ? 'Collect on delivery' : order.razorpayPaymentId || '—'}
                            </span>
                          </td>

                          <td className="py-4 px-4">
                            <select
                              value={order.status}
                              onChange={(e) => handleStatusChange(order.id, e.target.value as OrderStatus)}
                              className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-colors cursor-pointer focus:outline-none ${order.status === 'Delivered'
                                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                  : order.status === 'Dispatched'
                                    ? 'bg-blue-100 text-blue-800 border-blue-300'
                                    : order.status === 'Processing'
                                      ? 'bg-amber-100 text-amber-800 border-amber-300'
                                      : 'bg-gray-100 text-gray-800 border-gray-300'
                                }`}
                            >
                              <option value="Pending">Pending</option>
                              <option value="Processing">Processing</option>
                              <option value="Dispatched">Dispatched</option>
                              <option value="Delivered">Delivered</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
                          </td>

                          <td className="py-4 px-4 text-right space-x-2">
                            <button
                              onClick={() => handleResendEmail(order.id, 'confirmation')}
                              disabled={sendingEmailId === order.id}
                              className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white border border-blue-200 transition-colors disabled:opacity-50 inline-flex items-center cursor-pointer"
                              title="Resend Order Confirmation Mail to Customer"
                            >
                              <Send className={`w-4 h-4 ${sendingEmailId === order.id ? 'animate-spin' : ''}`} />
                            </button>
                            <button
                              onClick={() => setSelectedOrder(order)}
                              className="p-1.5 rounded-lg bg-[#FDFBF7] hover:bg-[#9E6962] hover:text-white border border-[#EDE7E1] transition-colors inline-flex items-center cursor-pointer"
                              title="View Order Details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteOrder(order.id)}
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white transition-colors inline-flex items-center cursor-pointer"
                              title="Delete Order"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>

                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </main>}

      {/* Detailed Order Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-xl w-full p-4 sm:p-6 space-y-4 sm:space-y-6 border border-[#EDE7E1] shadow-2xl relative my-auto max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setSelectedOrder(null)}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-gray-100 text-gray-600 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#9E6962]/10 flex items-center justify-center text-[#9E6962] shrink-0">
                <Package className="w-5 h-5" />
              </div>
              <div className="min-w-0 pr-8">
                <h3 className="text-base sm:text-lg font-bold font-serif text-[#2D2A26] truncate">Order Details • {selectedOrder.id}</h3>
                <p className="text-xs text-[#78716C]">Placed on {new Date(selectedOrder.createdAt).toLocaleString('en-IN')}</p>
              </div>
            </div>

            <div className="p-3.5 sm:p-4 bg-[#FDFBF7] rounded-2xl border border-[#EDE7E1] space-y-2 text-xs">
              <h4 className="font-bold text-[#7D8F85] uppercase tracking-wider text-[10px]">Customer Shipping Details</h4>
              <p className="font-bold text-sm text-[#2D2A26]">{selectedOrder.customer.name}</p>
              <p className="flex items-center gap-1.5 text-[#5C554E]">
                <Phone className="w-3.5 h-3.5 text-[#9E6962] shrink-0" />
                <a href={`tel:${selectedOrder.customer.phone}`} className="hover:underline">{selectedOrder.customer.phone}</a>
              </p>
              <p className="flex items-center gap-1.5 text-[#5C554E]">
                <Mail className="w-3.5 h-3.5 text-[#9E6962] shrink-0" />
                <span className="truncate">{selectedOrder.customer.email || 'N/A'}</span>
              </p>
              <p className="flex items-start gap-1.5 text-[#5C554E] pt-1.5 border-t border-[#EDE7E1]">
                <MapPin className="w-3.5 h-3.5 text-[#9E6962] shrink-0 mt-0.5" />
                <span>{selectedOrder.customer.address}, {selectedOrder.customer.city}, {selectedOrder.customer.state} - {selectedOrder.customer.pincode}</span>
              </p>
            </div>

            {/* Products Ordered List */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <h4 className="font-bold text-[#7D8F85] uppercase tracking-wider text-[10px] sm:text-[11px] flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-[#9E6962]" />
                  <span>
                    Ordered Products ({selectedOrder.items?.length || 0} Products • {selectedOrder.items?.reduce((s, i) => s + (i.quantity || 1), 0) || 0} Total Units)
                  </span>
                </h4>
                <span className="text-xs font-semibold text-[#9E6962] bg-[#9E6962]/10 px-2.5 py-0.5 rounded-full w-fit">
                  Total: ₹{selectedOrder.totalAmount.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="space-y-2.5 max-h-[240px] sm:max-h-[280px] overflow-y-auto pr-1">
                {selectedOrder.items?.map((item, idx) => (
                  <div key={idx} className="p-3 sm:p-3.5 bg-[#FAF6F0]/70 rounded-2xl border border-[#EDE7E1] flex items-start gap-3">
                    <Image
                      src={item.image}
                      alt={item.productTitle}
                      width={56}
                      height={72}
                      className="w-12 h-16 sm:w-14 sm:h-18 object-cover object-top rounded-xl border border-[#EDE7E1] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-serif font-bold text-xs sm:text-sm text-[#2D2A26] line-clamp-1" title={item.productTitle}>
                          {item.productTitle}
                        </h4>
                        <span className="font-mono text-[9px] sm:text-[10px] text-[#78716C] bg-white px-1.5 py-0.5 rounded border border-[#EDE7E1] shrink-0">
                          SKU: {item.productId || 'N/A'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 sm:gap-2 text-xs text-[#5C554E] mt-1.5 flex-wrap">
                        {(!item.size || item.size.toLowerCase().includes('unstitched') || item.size.toLowerCase() === 'free size') ? (
                          <span className="text-[#9E6962] bg-[#9E6962]/10 px-1.5 sm:px-2 py-0.5 rounded font-bold text-[9px] sm:text-[10px]">
                            Unstitched Set
                          </span>
                        ) : (
                          <span className="text-amber-800 bg-amber-100 border border-amber-300 px-1.5 sm:px-2 py-0.5 rounded font-extrabold text-[9px] sm:text-[10px]">
                            👗 Size: {item.size}
                          </span>
                        )}
                        <span>•</span>
                        <span className="text-[11px]">Unit: <strong>₹{item.price.toLocaleString('en-IN')}</strong></span>
                        <span>•</span>
                        <span className="bg-white px-1.5 sm:px-2 py-0.5 rounded border border-[#EDE7E1] text-[11px]">
                          Qty: <strong className="text-[#9E6962] font-bold">{item.quantity || 1}</strong>
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-[#78716C] mt-2 pt-1 border-t border-[#EDE7E1]/60">
                        <span className="text-[11px]">Line Total:</span>
                        <strong className="text-[#2D2A26] font-bold">
                          ₹{(item.price * (item.quantity || 1)).toLocaleString('en-IN')}
                        </strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Financial & Payment Summary */}
            <div className="p-3.5 sm:p-4 bg-[#FAF6F0] rounded-2xl border border-[#EDE7E1] space-y-2 text-xs">
              <div className="flex justify-between text-[#78716C]">
                <span>Items Subtotal:</span>
                <span className="font-medium text-[#2D2A26]">
                  ₹{selectedOrder.items?.reduce((s, i) => s + (i.price * (i.quantity || 1)), 0).toLocaleString('en-IN')}
                </span>
              </div>
              {selectedOrder.discount ? (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Online payment discount:</span>
                  <span>−₹{selectedOrder.discount.toLocaleString('en-IN')}</span>
                </div>
              ) : null}
              <div className="flex justify-between text-[#78716C]">
                <span>Express Courier Shipping:</span>
                <span className="font-bold text-emerald-700">FREE (Complimentary)</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-[#2D2A26] pt-2 border-t border-[#EDE7E1]">
                <span>{selectedOrder.paymentMethod === 'COD' ? 'Cash to Collect on Delivery:' : 'Grand Total Paid:'}</span>
                <span className="text-[#9E6962] font-serif text-base font-bold">
                  ₹{selectedOrder.totalAmount.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="pt-2 text-[10px] sm:text-[11px] text-[#78716C] font-mono border-t border-dashed border-[#EDE7E1] flex flex-col sm:flex-row justify-between gap-1">
                <span className="truncate">
                  {selectedOrder.paymentMethod === 'COD'
                    ? 'Payment: Cash on Delivery'
                    : `Razorpay Payment: ${selectedOrder.razorpayPaymentId || '—'}`}
                </span>
                <span className="truncate">Order ID: {selectedOrder.razorpayOrderId || selectedOrder.id}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-2.5 sm:gap-3 pt-1 sm:pt-2">
              <button
                onClick={() => handleResendEmail(selectedOrder.id, 'confirmation')}
                disabled={sendingEmailId === selectedOrder.id}
                className="w-full sm:w-auto px-4 py-2.5 sm:py-3 bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-800 font-semibold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Send className={`w-4 h-4 text-blue-600 ${sendingEmailId === selectedOrder.id ? 'animate-spin' : ''}`} />
                {sendingEmailId === selectedOrder.id ? 'Sending...' : 'Resend Order Email'}
              </button>
              <button
                onClick={() => window.print()}
                className="w-full sm:w-auto px-4 py-2.5 sm:py-3 bg-[#FDFBF7] border border-[#EDE7E1] hover:bg-gray-100 text-[#2D2A26] font-semibold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-[#9E6962]" /> Print Packing Slip
              </button>
              <button
                onClick={() => setSelectedOrder(null)}
                className="w-full sm:flex-1 py-2.5 sm:py-3 bg-[#9E6962] hover:bg-[#885650] text-white font-semibold text-xs rounded-xl cursor-pointer"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
