/**
 * Campañas de descuento con fecha (Black Friday, Cyber Week…).
 *
 * Mientras una campaña está activa, los productos en oferta se venden al precio
 * de lista menos el % de la promo, con cualquier medio de pago. Los descuentos
 * NO se suman: a cada producto se le aplica el mayor entre el de la promo, el
 * del monto de la compra (si la campaña lo tiene) y el del medio de pago.
 * Fuera de las fechas todo vuelve solo a la normalidad: no hay que tocar nada.
 *
 * Funciones puras: se usan igual en el navegador (para mostrar) y en el
 * servidor (para cobrar).
 */

/** Lo que hace falta saber de un producto/variante para decidir si está en oferta. */
export interface PromoSubject {
  productName: string;
  brandSlug: string | null;
  /** slugs de la categoría del producto y de sus categorías padre */
  categorySlugs: string[];
  /** opciones de la variante (option1..3); vacío si se evalúa el producto entero */
  options?: (string | null)[];
}

interface PromoRule {
  pct: number;
  label: string;
  match: (s: PromoSubject) => boolean;
}

/** Descuento por monto de compra: desde `min` pesos (precio de lista) se aplica `pct`. */
export interface CartTier {
  min: number;
  pct: number;
}

export interface Campaign {
  id: string;
  name: string;
  /** página con todas las ofertas */
  path: string;
  starts: number;
  ends: number;
  /** el mayor % de la campaña, para los titulares ("Hasta X% OFF") */
  maxPct: number;
  datesLabel: string;
  /** frase corta para el cartel de las fichas, ej. "hasta el lunes 7" */
  untilLabel: string;
  /** resumen de las ofertas para el banner del inicio */
  summary: string;
  /** texto de la barra de anuncios de arriba */
  announcement: string;
  /** frases de la franja que se desliza en el inicio */
  marquee: string[];
  /** Gana la PRIMERA regla que coincide (por eso el orden importa). */
  rules: PromoRule[];
  /** productos que nunca tienen descuento en esta campaña */
  excluded?: (s: PromoSubject) => boolean;
  /** descuento por monto de compra, de mayor a menor */
  tiers?: CartTier[];
  /** grupos de la página de ofertas, de mayor a menor descuento */
  groups: { pct: number; title: string; note: string }[];
}

const norm = (s: string | null | undefined) =>
  (s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const nameHas = (s: PromoSubject, re: RegExp) => re.test(norm(s.productName));
const anyHas = (s: PromoSubject, re: RegExp) => [s.productName, ...(s.options ?? [])].some((t) => re.test(norm(t)));

const isUnica = (s: PromoSubject) => nameHas(s, /\bunicas?\b/) || s.categorySlugs.includes("medida-unica");
const isLashes = (s: PromoSubject) =>
  s.categorySlugs.includes("extensiones-de-pestanas") || norm(s.productName).startsWith("pestanas");
const isLumiLashes = (s: PromoSubject) => isLashes(s) && nameHas(s, /\blumi\b/);
const isClioneLove = (s: PromoSubject) =>
  (s.brandSlug === "clione" || nameHas(s, /clione/)) && anyHas(s, /\blove\b/);

export const BLACK_FRIDAY: Campaign = {
  id: "black-friday",
  name: "Black Friday",
  path: "/black-friday",
  starts: Date.parse("2026-11-27T00:00:00-03:00"),
  ends: Date.parse("2026-11-29T00:00:00-03:00"), // hasta el sábado 28 a las 23:59
  maxPct: 60,
  datesLabel: "Solo viernes 27 y sábado 28 de noviembre",
  untilLabel: "solo viernes 27 y sábado 28",
  announcement: "Black Friday · hasta 60% OFF · solo viernes 27 y sábado 28",
  marquee: ["Black Friday · hasta 60% OFF", "Solo viernes 27 y sábado 28", "Descuentos con cualquier medio de pago"],
  summary:
    "60% en pestañas tecnológicas Zaphiria medidas únicas · 15% en Love de Clione, Lady Diana y Súper Bonder Gollee · 10% en todo The Lion Beauty",
  excluded: isLumiLashes, // ninguna pestaña Lumi tiene descuento
  rules: [
    {
      pct: 60,
      label: "Pestañas tecnológicas Zaphiria medidas únicas, cajas chicas",
      match: (s) =>
        (s.brandSlug === "zaphiria" || nameHas(s, /zaphiria/)) && // a veces se carga sin marca
        isLashes(s) &&
        isUnica(s) &&
        !nameHas(s, /\b(spike|spikes|spire|fan|wings?|espigas?)\b/), // cajas grandes afuera
    },
    { pct: 15, label: "Adhesivo Lady Diana (The Lion)", match: (s) => anyHas(s, /lady\s*diana/) },
    {
      pct: 15,
      label: "Súper Bonder de Gollee",
      match: (s) => nameHas(s, /super\s*bonder/) && (s.brandSlug === "golle" || nameHas(s, /goll?ee?/)),
    },
    { pct: 15, label: "Adhesivo Love de Clione", match: isClioneLove },
    { pct: 10, label: "Todo The Lion Beauty", match: (s) => s.brandSlug === "the-lion-beauty" },
  ],
  groups: [
    { pct: 60, title: "60% OFF", note: "Pestañas tecnológicas Zaphiria medidas únicas, cajas chicas. Últimas unidades." },
    { pct: 15, title: "15% OFF", note: "Adhesivo Love de Clione, Adhesivo Lady Diana y Súper Bonder de Gollee." },
    { pct: 10, title: "10% OFF", note: "Todo The Lion Beauty." },
  ],
};

/** Cyber Week — números aprobados por Ivana (2/12). The Lion permite hasta 15%. */
export const CYBER_WEEK: Campaign = {
  id: "cyber-week",
  name: "Cyber Week",
  path: "/cyber-week",
  starts: Date.parse("2026-12-03T00:00:00-03:00"),
  ends: Date.parse("2026-12-08T00:00:00-03:00"), // hasta el lunes 7 a las 23:59
  maxPct: 20,
  datesLabel: "Del jueves 3 al lunes 7 de diciembre",
  untilLabel: "hasta el lunes 7",
  announcement: "Cyber Week · hasta 20% OFF · 15% OFF comprando desde $100.000",
  marquee: [
    "Cyber Week · hasta 20% OFF",
    "10% OFF desde $60.000",
    "15% OFF desde $100.000",
    "Del jueves 3 al lunes 7",
  ],
  summary:
    "10% OFF comprando desde $60.000 y 15% OFF desde $100.000 · 15% en todo The Lion Beauty y Adhesivo Love de Clione · 10% en pestañas Lumi 3D",
  rules: [
    {
      pct: 20,
      label: "Pestañas Zaphiria Lumi 3D medidas únicas",
      match: (s) => isLumiLashes(s) && nameHas(s, /\b3d\b/) && isUnica(s),
    },
    { pct: 20, label: "Bonder Zaphiria Lumi", match: (s) => nameHas(s, /\bbonder\b/) && nameHas(s, /\blumi\b/) },
    { pct: 15, label: "Adhesivo Love de Clione", match: isClioneLove },
    {
      pct: 15,
      label: "Bálsamo Iconsign",
      match: (s) => nameHas(s, /\bbalsamo\b/) && (s.brandSlug === "iconsign" || nameHas(s, /iconsi?n[gs]?/)),
    },
    { pct: 15, label: "Todo The Lion Beauty", match: (s) => s.brandSlug === "the-lion-beauty" },
    // el resto de las Lumi 3D (mix, etc.); las demás pestañas NO tienen descuento
    { pct: 10, label: "Pestañas Zaphiria Lumi 3D", match: (s) => isLumiLashes(s) && nameHas(s, /\b3d\b/) },
  ],
  tiers: [
    { min: 100000, pct: 15 },
    { min: 60000, pct: 10 },
  ],
  groups: [
    { pct: 20, title: "20% OFF", note: "Pestañas Zaphiria Lumi 3D medidas únicas y Bonder Zaphiria Lumi." },
    { pct: 15, title: "15% OFF", note: "Todo The Lion Beauty, Adhesivo Love de Clione y bálsamos Iconsign." },
    { pct: 10, title: "10% OFF", note: "Pestañas Zaphiria Lumi 3D." },
  ],
};

/** Christmas Sale — pedido de Ivana (22/12): del miércoles 23 hasta fin de año. */
export const CHRISTMAS_SALE: Campaign = {
  id: "christmas-sale",
  name: "Christmas Sale",
  path: "/christmas-sale",
  starts: Date.parse("2026-12-23T00:00:00-03:00"),
  ends: Date.parse("2027-01-01T00:00:00-03:00"), // hasta el miércoles 31 a las 23:59
  maxPct: 15,
  datesLabel: "Del miércoles 23 al miércoles 31 de diciembre",
  untilLabel: "hasta el 31 de diciembre",
  announcement: "Christmas Sale · 15% OFF en The Lion, Melania, Lumi 3D y más · hasta el 31 de diciembre",
  marquee: ["Christmas Sale · 15% OFF", "Hasta el 31 de diciembre", "Descuentos con cualquier medio de pago"],
  summary: "15% en todo The Lion Beauty, Lady's Eye y Melania · Lumi 3D medidas únicas · Adhesivo Love de Clione y adhesivos Abruxlashes",
  rules: [
    { pct: 15, label: "Adhesivo Love de Clione", match: isClioneLove },
    { pct: 15, label: "Todo The Lion Beauty", match: (s) => s.brandSlug === "the-lion-beauty" || anyHas(s, /lady\s*diana/) },
    { pct: 15, label: "Todo Lady's Eye", match: (s) => anyHas(s, /lady'?\s*s?\s*eye/) },
    {
      pct: 15,
      label: "Adhesivos Abruxlashes",
      match: (s) =>
        (s.brandSlug === "abruxlashes" || nameHas(s, /abrux/)) &&
        (s.categorySlugs.includes("adhesivos") || nameHas(s, /\badhesivos?\b/)),
    },
    { pct: 15, label: "Todo Melania", match: (s) => s.brandSlug === "melania" || nameHas(s, /\bmelania\b/) },    {
      pct: 15,
      label: "Pestañas Zaphiria Lumi 3D medidas únicas",
      match: (s) => isLumiLashes(s) && nameHas(s, /\b3d\b/) && isUnica(s),
    },
  ],
  groups: [
    {
      pct: 15,
      title: "15% OFF",
      note: "Todo The Lion Beauty, Lady's Eye y Melania, pestañas Zaphiria Lumi 3D medidas únicas, Adhesivo Love de Clione y adhesivos Abruxlashes.",
    },
  ],
};

export const CAMPAIGNS: Campaign[] = [BLACK_FRIDAY, CYBER_WEEK, CHRISTMAS_SALE];

/** Horas antes del inicio en que se muestra la cuenta regresiva ("arranca en…"). */
export const TEASER_HOURS = 48;

/** La próxima campaña si arranca dentro de TEASER_HOURS (o null). */
export function upcomingCampaign(now: number = Date.now()): Campaign | null {
  return CAMPAIGNS.find((c) => now < c.starts && now >= c.starts - TEASER_HOURS * 3600_000) ?? null;
}

export function campaignActive(c: Campaign, now: number = Date.now()): boolean {
  return now >= c.starts && now < c.ends;
}

/** La campaña vigente ahora (o null). */
export function activeCampaign(now: number = Date.now()): Campaign | null {
  return CAMPAIGNS.find((c) => campaignActive(c, now)) ?? null;
}

/** % de promo para una variante (0 si no está en oferta o no hay campaña vigente). */
export function promoPctFor(subject: PromoSubject, now: number = Date.now()): number {
  const c = activeCampaign(now);
  if (!c || c.excluded?.(subject)) return 0;
  return c.rules.find((r) => r.match(subject))?.pct ?? 0;
}

/** % por monto de compra (subtotal a precio de lista). 0 si no corresponde. */
export function cartTierPct(subtotalList: number, now: number = Date.now()): number {
  const tiers = activeCampaign(now)?.tiers ?? [];
  return tiers.find((t) => subtotalList >= t.min)?.pct ?? 0;
}

/** El próximo escalón del descuento por monto: cuánto falta y qué % da. */
export function nextCartTier(subtotalList: number, now: number = Date.now()): { missing: number; pct: number } | null {
  const tiers = [...(activeCampaign(now)?.tiers ?? [])].sort((a, b) => a.min - b.min);
  const next = tiers.find((t) => subtotalList < t.min);
  return next ? { missing: next.min - subtotalList, pct: next.pct } : null;
}

/** Slugs de una categoría y sus padres, a partir de la lista completa de categorías. */
export function categorySlugsFor(
  categoryId: number | null,
  categories: { id: number; parent_id: number | null; slug: string }[],
): string[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const out: string[] = [];
  let cur = categoryId != null ? byId.get(categoryId) : undefined;
  while (cur && !out.includes(cur.slug)) {
    out.push(cur.slug);
    cur = cur.parent_id != null ? byId.get(cur.parent_id) : undefined;
  }
  return out;
}
