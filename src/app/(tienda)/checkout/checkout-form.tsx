"use client";
/**
 * Checkout por WhatsApp: la clienta deja sus datos y la dirección, se registra
 * el pedido y se abre WhatsApp con el pedido armado. King le pasa los datos
 * para transferir (o el link de pago / QR) y coordina el envío. Solo envíos.
 */
import Link from "next/link";
import { useMemo, useState } from "react";
import { useCart } from "@/components/cart";
import { money } from "@/lib/format";
import { computeTotals, discountPctFor, linePrice } from "@/lib/pricing";
import { activeCampaign, cartTierPct } from "@/lib/promo";
import type { Category, PaymentRule } from "@/lib/types";

/** Zonas de envío (Gran Mendoza). "Otros" pide escribir la localidad. */
const ZONES = ["Capital", "Godoy Cruz", "Las Heras", "Guaymallén", "Luján", "Maipú", "Otros"] as const;

interface Props {
  transferRule: PaymentRule | undefined;
  categories: Pick<Category, "id" | "parent_id">[];
}

export function CheckoutForm({ transferRule, categories }: Props) {
  const { lines, clear } = useCart();
  const [form, setForm] = useState({ name: "", phone: "", email: "", zone: "", otherZone: "", address: "", notes: "" });
  const [payment, setPayment] = useState<"transfer" | "card">("transfer");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ whatsapp: string; orderUrl: string } | null>(null);

  const tierPct = cartTierPct(lines.reduce((s, l) => s + l.priceList * l.qty, 0));
  const summary = useMemo(() => {
    const priced = lines.map((l) => {
      const pct = payment === "transfer" ? discountPctFor(transferRule, l.categoryId, categories) : 0;
      // no se suman: gana el mayor entre promo del producto, monto de compra y medio de pago
      const promo = Math.max(l.promoPct ?? 0, tierPct);
      return { variantId: l.variantId, qty: l.qty, unitListPrice: l.priceList, unitPrice: linePrice(l.priceList, pct, promo) };
    });
    return computeTotals(priced);
  }, [lines, transferRule, categories, payment, tierPct]);
  const campaign = activeCampaign();
  const hasPromo = tierPct > 0 || lines.some((l) => (l.promoPct ?? 0) > 0);
  const promoName = campaign?.name ?? "Promo";

  // Si el navegador no abrió WhatsApp solo, queda el botón para abrirlo a mano
  if (sent)
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="title">¡Listo! Ya armamos tu pedido</h1>
        <p className="mt-3 text-mute">Mandalo por WhatsApp y te pasamos los datos para pagar y coordinar el envío.</p>
        <a href={sent.whatsapp} className="btn mt-6 w-full bg-[#25D366] text-white">Enviar pedido por WhatsApp</a>
        <Link href={sent.orderUrl} className="mt-4 inline-block border-b border-ink pb-0.5 text-[12px] uppercase tracking-[2px]">
          Ver mi pedido
        </Link>
      </div>
    );

  if (lines.length === 0)
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="title">No hay productos en el carrito</h1>
        <Link href="/" className="btn mt-6">Ver productos</Link>
      </div>
    );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: lines.map((l) => ({ variantId: l.variantId, qty: l.qty })),
          customer: { name: form.name, phone: form.phone, email: form.email },
          zone: form.zone === "Otros" ? form.otherZone : form.zone,
          address: form.address,
          payment,
          notes: form.notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No pudimos armar el pedido.");
      clear();
      setSent(data);
      window.location.href = data.whatsapp;
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos armar el pedido.");
      setSending(false);
    }
  };

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <form onSubmit={submit} className="mx-auto max-w-2xl space-y-9 px-4 pb-36 pt-6">
      <div>
        <h1 className="text-[26px] leading-tight md:text-[32px]">Finalizar pedido</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-mute">
          Completá tus datos y te abrimos WhatsApp con el pedido listo para mandar. Ahí te pasamos los datos para
          pagar y coordinamos el envío.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="eyebrow">1 · Tus datos</h2>
        <input className="field" placeholder="Nombre y apellido" autoComplete="name" value={form.name} onChange={set("name")} required />
        <input className="field" placeholder="WhatsApp (ej. 261 555-1234)" type="tel" autoComplete="tel" inputMode="tel" value={form.phone} onChange={set("phone")} required />
        <input className="field" placeholder="Email (opcional)" type="email" autoComplete="email" value={form.email} onChange={set("email")} />
      </section>

      <section className="space-y-3">
        <h2 className="eyebrow">2 · Envío</h2>
        <select className="field" value={form.zone} onChange={set("zone")} required aria-label="Zona de envío">
          <option value="" disabled>Elegí tu zona</option>
          {ZONES.map((z) => (
            <option key={z} value={z}>{z}</option>
          ))}
        </select>
        {form.zone === "Otros" && (
          <input className="field" placeholder="¿Qué localidad?" value={form.otherZone} onChange={set("otherZone")} required />
        )}
        <input
          className="field"
          placeholder="Dirección (calle, número, piso/depto)"
          autoComplete="street-address"
          value={form.address}
          onChange={set("address")}
          required
        />
        <p className="text-sm leading-relaxed text-mute">
          Trabajamos solo con envíos. El pedido se abona completo antes de enviarlo y el costo del envío corre por tu
          cuenta.
        </p>
        <textarea className="field min-h-20" placeholder="¿Algo que tengamos que saber? (opcional)" value={form.notes} onChange={set("notes")} />
      </section>

      <section className="space-y-3">
        <h2 className="eyebrow">3 · Pago</h2>
        {(
          [
            ["transfer", "Transferencia — 10% OFF en todo", "Te pasamos el alias por WhatsApp."],
            ["card", "Tarjeta de crédito o débito", hasPromo ? `Te mandamos un link de pago o un QR. Los descuentos de ${promoName} se mantienen con tarjeta.` : "Te mandamos un link de pago o un QR. Precio de lista."],
          ] as const
        ).map(([value, title, hint]) => (
          <label
            key={value}
            className={`flex cursor-pointer gap-3 rounded-none border bg-white p-4 transition ${
              payment === value ? "border-ink ring-1 ring-ink" : "border-line"
            }`}
          >
            <input type="radio" name="payment" checked={payment === value} onChange={() => setPayment(value)} className="mt-1 accent-ink" />
            <span>
              <span className="block text-[15px] font-semibold">{title}</span>
              <span className="mt-0.5 block text-sm leading-relaxed text-mute">{hint}</span>
            </span>
          </label>
        ))}
      </section>

      <section className="rounded-none bg-white p-5 text-[15px]">
        <h2 className="eyebrow mb-3">Resumen · {lines.reduce((s, l) => s + l.qty, 0)} productos</h2>
        <div className="space-y-1.5">
          <div className="flex justify-between"><span className="text-mute">Subtotal</span><span>{money(summary.subtotal)}</span></div>
          {summary.discount > 0 && (
            <div className="flex justify-between text-ok"><span>{hasPromo ? `Descuentos ${promoName}${tierPct > 0 ? ` (${tierPct}% por monto de compra)` : ""}` : "Transferencia 10% OFF"}</span><span>−{money(summary.discount)}</span></div>
          )}
          <div className="flex justify-between border-t border-line pt-2 text-lg font-bold"><span>Total{payment === "transfer" ? " por transferencia" : " con tarjeta"}</span><span>{money(summary.total)}</span></div>
        </div>
        <p className="mt-3 text-xs text-mute">
          No realizamos cambios ni devoluciones.
        </p>
      </section>

      {error && <p role="alert" className="rounded-none bg-rose/10 p-3 text-sm font-semibold text-rose">{error}</p>}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 backdrop-blur md:static md:border-0 md:p-0">
        <button type="submit" className="btn w-full" disabled={sending}>
          {sending ? "Armando tu pedido…" : `Enviar pedido por WhatsApp · ${money(summary.total)}`}
        </button>
      </div>
    </form>
  );
}
