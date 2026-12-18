import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { OpenPackageNotice } from '@/components/OpenPackageNotice';
import { ArrowLeft, ShieldAlert, FileText, Lock, Mail, Phone, MapPin } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms & Conditions | Saga Fabrics',
  description: "Read Saga Fabrics' terms of service order cancellation, damaged product replacement, shipping timelines & secure Razorpay payment terms.",
  alternates: {
    canonical: 'https://sagafabrics.in/terms-and-conditions',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://sagafabrics.in/terms-and-conditions',
    siteName: 'Saga Fabrics',
    title: 'Terms & Conditions | Saga Fabrics',
    description: "Read Saga Fabrics' terms of service order cancellation, damaged product replacement, shipping timelines & secure Razorpay payment terms.",
  },
};

export default function TermsAndConditionsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F1] text-[#2B2723] selection:bg-[#9E6962] selection:text-white">
      {/* Header Navigation */}
      <Navbar cartCount={0} />

      <main className="flex-1 py-12 md:py-20 px-6 lg:px-12 max-w-4xl mx-auto w-full">
        {/* Back Link */}
        <div className="mb-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#9E6962] hover:text-[#2B2723] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Storefront
          </Link>
        </div>

        {/* Hero Section */}
        <div className="text-center space-y-4 mb-12 border-b border-[#E4D9CC] pb-10">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#9E6962] bg-[#9E6962]/10 px-4 py-1.5 rounded-full border border-[#9E6962]/20">
            <FileText className="w-3.5 h-3.5 text-[#B59757]" /> Official Merchant Agreement
          </div>
          <h1 className="text-3xl sm:text-5xl font-serif font-bold text-[#2B2723] tracking-tight">
            Terms & Conditions
          </h1>
          <p className="text-xs sm:text-sm text-[#8A8178] max-w-xl mx-auto">
            Last Updated: August 2026 • Please read these terms carefully before placing an order on Saga Fabrics.
          </p>
        </div>

        {/* Highlight Summary Box */}
        <div className="mb-10 p-6 bg-white rounded-3xl border border-[#EDE7E1] shadow-sm space-y-3">
          <div className="flex items-center gap-3 text-[#9E6962]">
            <ShieldAlert className="w-6 h-6 shrink-0" />
            <h3 className="text-base font-serif font-bold">Store & Service Overview</h3>
          </div>
          <p className="text-xs sm:text-sm text-[#5C554E] leading-relaxed">
            Welcome to <strong>Saga Fabrics</strong> (sagafabrics.in). By browsing or placing an order on our website, you agree to be bound by the following terms, conditions, and payment guidelines. Online payments are securely processed in Indian Rupees (INR) via PCI-DSS compliant payment gateway <strong>Razorpay</strong>, and Cash on Delivery is also available.
          </p>
        </div>

        {/* Detailed Policy Sections */}
        <div className="space-y-8 text-xs sm:text-sm text-[#5C554E] leading-relaxed">
          <OpenPackageNotice />
          
          {/* Section 1 */}
          <section className="bg-white p-6 sm:p-8 rounded-3xl border border-[#EDE7E1] shadow-2xs space-y-3">
            <h2 className="text-xl font-serif font-bold text-[#2B2723] flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-[#9E6962]/10 text-[#9E6962] text-xs font-mono font-bold flex items-center justify-center">1</span>
              Product Descriptions: Stitched & Unstitched Collections
            </h2>
            <p>
              Saga Fabrics specializes in handcrafted ethnic wear, offering both <strong>Ready-to-Wear Stitched Garments</strong> (such as Short Kurtis, Long Kurtis, and Stitched Suits in sizes XS to XXL) and <strong>100% Pure Cotton Unstitched Suit Fabric Sets</strong>.
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-[#2B2723]">
              <li><strong>Unstitched Suit Sets:</strong> Include generous unstitched fabric lengths (~2.5m Kurti top, ~2.5m Bottom pants, ~2.25m Pure Dupatta) customizable by your personal tailor to any size from XS to 5XL.</li>
              <li><strong>Stitched Ready-to-Wear:</strong> Pre-stitched garments crafted according to our standard Women's Size Chart.</li>
              <li>Since our pieces feature authentic artisanal hand-embroidery and natural printing, minor variations in thread weave or color tone are natural hallmarks of handcrafted authenticity.</li>
            </ul>
          </section>

          {/* Section 2 */}
          <section className="bg-white p-6 sm:p-8 rounded-3xl border border-[#EDE7E1] shadow-2xs space-y-3">
            <h2 className="text-xl font-serif font-bold text-[#2B2723] flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-[#9E6962]/10 text-[#9E6962] text-xs font-mono font-bold flex items-center justify-center">2</span>
              Pricing & Payment Terms
            </h2>
            <p>
              All prices listed on our store are in Indian Rupees (INR) and inclusive of all applicable taxes.
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-[#2B2723]">
              <li><strong>Prepaid (online) orders</strong> receive a 10% discount on the items total, applied automatically at checkout.</li>
              <li><strong>Cash on Delivery orders</strong> are charged at the full listed price and paid to the courier at delivery.</li>
              <li>By placing an order you accept these Terms, our Privacy Policy, Cancellation &amp; Refund Policy and Shipping Policy.</li>
              <li>Please do not accept a package that is already open or tampered with. An opened package will not be taken back by us.</li>
            </ul>
            <div className="flex items-center gap-3 pt-2 text-xs font-semibold text-[#7D8F85]">
              <Lock className="w-4 h-4 text-[#9E6962]" /> Payments are securely processed via Razorpay supporting UPI (GPay, PhonePe, Paytm), Credit/Debit Cards, and Net Banking.
            </div>
          </section>

          {/* Section 3 */}
          <section className="bg-white p-6 sm:p-8 rounded-3xl border border-[#EDE7E1] shadow-2xs space-y-3">
            <h2 className="text-xl font-serif font-bold text-[#2B2723] flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-[#9E6962]/10 text-[#9E6962] text-xs font-mono font-bold flex items-center justify-center">3</span>
              Order Cancellation Policy
            </h2>
            <p>
              Customers can request an order cancellation within <strong>12 hours of placement</strong> or before the item has been dispatched by emailing <strong>support@sagafabrics.in</strong> or messaging WhatsApp <strong>+91 70233 52132</strong>.
            </p>
            <p className="text-xs text-[#2B2723]">
              Upon successful cancellation, a 100% full refund will be initiated back to your original payment source (Bank/UPI/Card) within <strong>5 to 7 business days</strong>.
            </p>
          </section>

          {/* Section 4 */}
          <section className="bg-white p-6 sm:p-8 rounded-3xl border border-[#EDE7E1] shadow-2xs space-y-3">
            <h2 className="text-xl font-serif font-bold text-[#2B2723] flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-[#9E6962]/10 text-[#9E6962] text-xs font-mono font-bold flex items-center justify-center">4</span>
              7-Day Return, Replacement & Size Exchange Policy
            </h2>
            <p>
              We want you to be completely satisfied with your purchase. Returns and size exchanges are accepted under the following clear conditions within <strong>7 days of delivery</strong>:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-xs text-[#2B2723]">
              <li>
                <strong>Defective, Damaged, or Incorrect Items (100% Free Replacement or Refund):</strong> If you receive a damaged, defective, or incorrect piece, please contact us within <strong>7 days of delivery</strong> at <a href="mailto:support@sagafabrics.in" className="text-[#9E6962] underline font-bold">support@sagafabrics.in</a> or WhatsApp <a href="https://wa.me/917023352132" className="text-[#9E6962] underline font-bold">+91 70233 52132</a> with unboxing photos or video evidence. We will arrange a free replacement or initiate a full refund.
              </li>
              <li>
                <strong>Size Fit & Exchange (For Stitched Kurtis & Suits):</strong> If you ordered a size that doesn't fit you, you can request a <strong>Size Exchange within 7 days of delivery</strong>. To process the size exchange, the customer is required to pay nominal reverse pickup and courier re-shipping charges. Simply contact our support team on WhatsApp with your Order ID and desired size.
              </li>
              <li>
                <strong>Eligibility Criteria:</strong> All returned or exchanged items must be completely unused, unwashed, unaltered, and packed in their original condition with all brand tags attached. Fabric pieces that have already been cut or stitched by your tailor cannot be returned.
              </li>
            </ul>
          </section>

          {/* Section 5 */}
          <section className="bg-white p-6 sm:p-8 rounded-3xl border border-[#EDE7E1] shadow-2xs space-y-3">
            <h2 className="text-xl font-serif font-bold text-[#2B2723] flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-[#9E6962]/10 text-[#9E6962] text-xs font-mono font-bold flex items-center justify-center">5</span>
              Shipping & Delivery Timelines
            </h2>
            <p>
              Orders are dispatched within 24 to 48 business hours. Delivery timelines range from 3 to 7 business days across India via courier partners (BlueDart, Delhivery, DTDC). Shipping is complimentary on all orders.
            </p>
          </section>

          {/* Section 6 */}
          <section className="bg-white p-6 sm:p-8 rounded-3xl border border-[#EDE7E1] shadow-2xs space-y-3">
            <h2 className="text-xl font-serif font-bold text-[#2B2723] flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-[#9E6962]/10 text-[#9E6962] text-xs font-mono font-bold flex items-center justify-center">6</span>
              Governing Law & Merchant Contact
            </h2>
            <p>
              These terms shall be governed by the laws of India. For any merchant inquiries or support:
            </p>
            <div className="space-y-1.5 pt-2 text-xs text-[#2B2723]">
              <p className="flex items-center gap-2"><Mail className="w-4 h-4 text-[#9E6962]" /> Email: <strong>support@sagafabrics.in</strong></p>
              <p className="flex items-center gap-2"><Phone className="w-4 h-4 text-[#9E6962]" /> Phone / WhatsApp: <strong>+91 70233 52132</strong></p>
              <p className="flex items-start gap-2"><MapPin className="w-4 h-4 text-[#9E6962] shrink-0 mt-0.5" /> Address: <strong>Jagatpura, Jaipur, Rajasthan - 302017, India</strong></p>
              <p className="flex items-center justify-between gap-2 pt-1 border-t border-[#EDE7E1] flex-wrap">
                <span className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#9E6962] shrink-0" />
                  <span>MSME Udyam Registration No.: <strong className="font-mono">UDYAM-RJ-17-0677985</strong></span>
                </span>
                <a
                  href="/msme-certificate.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-[#9E6962] hover:underline font-semibold bg-[#FAF6F1] px-2.5 py-1 rounded-md border border-[#EDE7E1] inline-flex items-center gap-1"
                >
                  View Certificate ↗
                </a>
              </p>
            </div>
          </section>

        </div>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
