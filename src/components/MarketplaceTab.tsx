'use client';

import { useState } from 'react';
import { ShoppingCart } from 'lucide-react';

export function MarketplaceTab({
  materialPrices,
  marketOrders,
  activeProjectId,
  onCheckout,
}: {
  materialPrices: any[];
  marketOrders: any[];
  activeProjectId?: string;
  onCheckout: (payload: Record<string, unknown>) => void;
}) {
  const [qty, setQty] = useState(50);
  const [addr, setAddr] = useState('Plot 14, Shelter Afrique Estate');

  return (
    <section className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900 p-6">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <ShoppingCart className="h-5 w-5 text-emerald-400" />
          Verified Material Marketplace (Paystack Escrow)
        </h2>
        <p className="text-xs text-slate-400">
          Buy direct from vetted suppliers—funds release only after delivery proof at site.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <input
          type="number"
          min={1}
          value={qty}
          onChange={(e) => setQty(Number(e.target.value))}
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          placeholder="Quantity"
        />
        <input
          value={addr}
          onChange={(e) => setAddr(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          placeholder="Site Delivery Address"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {materialPrices.map((item) => {
          const unitNgn = Math.round(item.priceMinor / 100);
          const totalNgn = unitNgn * qty;
          return (
            <div key={item.id} className="rounded-xl border border-slate-800 bg-slate-950 p-4">
              <div className="text-xs text-emerald-400">{item.city}</div>
              <div className="mt-1 font-semibold">{item.materialName}</div>
              <div className="mt-1 text-lg font-bold">
                ₦{unitNgn.toLocaleString()}{' '}
                <span className="text-xs font-normal text-slate-400">/ {item.unit}</span>
              </div>
              <button
                onClick={() =>
                  onCheckout({
                    kind: 'marketplace_order',
                    projectId: activeProjectId,
                    itemName: `${item.materialName} (${item.city})`,
                    quantity: qty,
                    deliveryAddress: addr,
                    amountNgn: totalNgn,
                  })
                }
                className="mt-3 w-full rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                Buy {qty} via Paystack (₦{totalNgn.toLocaleString()})
              </button>
            </div>
          );
        })}
      </div>

      {marketOrders.length > 0 && (
        <div className="space-y-2 border-t border-slate-800 pt-4">
          <h3 className="text-sm font-bold">Your Escrowed Material Orders</h3>
          {marketOrders.map((o) => (
            <div key={o.id} className="flex justify-between rounded-lg bg-slate-950 p-3 text-xs">
              <span>
                {o.metadata?.quantity}x {o.metadata?.itemName} → {o.metadata?.deliveryAddress}
              </span>
              <span className="font-bold text-emerald-400">
                ₦{(o.amountMinor / 100).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}