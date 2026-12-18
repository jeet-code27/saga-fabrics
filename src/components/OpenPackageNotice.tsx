import { PackageX } from 'lucide-react';
import { OPEN_PACKAGE_NOTE } from '@/lib/checkout';

/** The client's "do not accept an opened package" note, shown on the policy pages. */
export function OpenPackageNotice() {
  return (
    <div className="p-5 sm:p-6 rounded-3xl bg-amber-50 border-2 border-amber-300 flex items-start gap-3">
      <PackageX className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
      <div className="text-amber-900">
        <h2 className="font-serif font-bold text-base sm:text-lg">Important: do not accept an opened package</h2>
        <p className="mt-1 text-xs sm:text-sm leading-relaxed">{OPEN_PACKAGE_NOTE}</p>
        <p className="mt-1 text-xs sm:text-sm leading-relaxed">
          If the parcel looks open, torn or tampered with when the courier hands it over, please refuse it and email us
          at <strong>support@sagafabrics.in</strong> with your order number.
        </p>
      </div>
    </div>
  );
}
