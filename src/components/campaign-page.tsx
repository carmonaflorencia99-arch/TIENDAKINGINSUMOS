import Link from "next/link";
import { getAllProducts, getCategories, getPaymentRules } from "@/lib/catalog";
import { productPrices } from "@/lib/display-prices";
import { money } from "@/lib/format";
import { campaignActive, type Campaign } from "@/lib/promo";
import { ProductCard } from "@/components/product-card";
import { CampaignCountdown } from "@/components/countdown";

/** Página de ofertas de una campaña (Black Friday, Cyber Week…). */
export async function CampaignPage({ campaign }: { campaign: Campaign }) {
  const active = campaignActive(campaign);
  const now = Date.now();
  const [products, categories, rules] = await Promise.all([getAllProducts(), getCategories(), getPaymentRules()]);
  const withPrices = active
    ? products.map((p) => ({ p, prices: productPrices(p, rules, categories) })).filter((x) => x.prices && x.prices.promoPct > 0)
    : [];
  const tiers = [...(campaign.tiers ?? [])].sort((a, b) => a.min - b.min);

  return (
    <>
      <section className="bg-ink px-4 py-12 text-center text-paper md:py-16">
        <p className="eyebrow text-paper/60">
          <span className="text-gold">✦</span> {campaign.datesLabel} <span className="text-gold">✦</span>
        </p>
        <h1 className="mt-4 text-[44px] font-light uppercase leading-none tracking-[6px] md:text-[72px]">
          <span data-text={campaign.name} className="campaign-title">{campaign.name}</span>
        </h1>
        <p className="mt-4 text-[22px] font-normal uppercase tracking-[4px] md:text-[28px]">
          Hasta <span className="text-gold">{campaign.maxPct}% OFF</span>
        </p>
        <div className="mt-7">
          <CampaignCountdown starts={campaign.starts} ends={campaign.ends} />
        </div>
        {tiers.length > 0 && (
          <div className="mx-auto mt-7 grid max-w-md grid-cols-2 gap-3">
            {tiers.map((t) => (
              <div key={t.min} className="border border-gold/50 px-3 py-4">
                <p className="text-[34px] font-medium leading-none text-gold">{t.pct}% OFF</p>
                <p className="mt-2 text-[12px] uppercase tracking-[2px] text-paper/80">comprando desde {money(t.min)}</p>
              </div>
            ))}
          </div>
        )}
        <p className="mx-auto mt-5 max-w-md text-[14px] text-paper/70">
          Descuentos sobre precio de lista, con cualquier medio de pago. No se suman entre sí ni al 10% de transferencia:
          siempre se aplica el mayor.
        </p>
      </section>

      <div className="mx-auto max-w-6xl px-4">
        {!active ? (
          <div className="py-16 text-center">
            <p className="title">{now < campaign.starts ? `${campaign.name} arranca pronto` : `${campaign.name} terminó`}</p>
            <p className="mt-2 text-mute">
              {now < campaign.starts ? campaign.datesLabel + "." : "Gracias por acompañarnos. Seguí viendo todo el catálogo."}
            </p>
            <Link href="/" className="btn mt-6">Ir a la tienda</Link>
          </div>
        ) : (
          campaign.groups.map((g) => {
            const items = withPrices.filter((x) => x.prices!.promoPct === g.pct);
            if (items.length === 0) return null;
            return (
              <section key={g.pct} className="mt-12">
                <h2 className="title text-center">{g.title}</h2>
                <p className="mx-auto mb-7 mt-2 max-w-xl text-center text-[14px] text-mute">{g.note}</p>
                <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
                  {items.map(({ p, prices }) => (
                    <ProductCard key={p.id} product={p} prices={prices} />
                  ))}
                </div>
              </section>
            );
          })
        )}
      </div>
    </>
  );
}
