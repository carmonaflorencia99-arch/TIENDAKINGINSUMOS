import { describe, expect, it } from "vitest";
import { activeCampaign, BLACK_FRIDAY, campaignActive, cartTierPct, nextCartTier, promoPctFor, type PromoSubject } from "./promo";
import { linePrice } from "./pricing";

const VIERNES = Date.parse("2026-11-27T18:00:00-03:00");
const SABADO_NOCHE = Date.parse("2026-11-28T23:59:00-03:00");
const DOMINGO = Date.parse("2026-11-29T00:00:00-03:00");
const JUEVES = Date.parse("2026-11-26T23:59:00-03:00");

const s = (o: Partial<PromoSubject>): PromoSubject => ({ productName: "", brandSlug: null, categorySlugs: [], ...o });
const pestanas = ["medida-unica", "extensiones-de-pestanas"];
const tecno = ["volumen-tecnologico", "extensiones-de-pestanas"];

describe("Black Friday: fechas", () => {
  it("vale viernes 27 y sábado 28 (hora de Mendoza)", () => {
    expect(campaignActive(BLACK_FRIDAY, VIERNES)).toBe(true);
    expect(campaignActive(BLACK_FRIDAY, SABADO_NOCHE)).toBe(true);
    expect(campaignActive(BLACK_FRIDAY, DOMINGO)).toBe(false);
    expect(campaignActive(BLACK_FRIDAY, JUEVES)).toBe(false);
  });
  it("fuera de fecha no hay descuento", () => {
    expect(promoPctFor(s({ brandSlug: "the-lion-beauty", productName: "Kit lifting" }), DOMINGO)).toBe(0);
  });
});

describe("Black Friday: productos", () => {
  const pct = (o: Partial<PromoSubject>) => promoPctFor(s(o), VIERNES);
  it("todo The Lion Beauty 10%", () => expect(pct({ brandSlug: "the-lion-beauty", productName: "Kit de lifting Lion Beauty" })).toBe(10));
  it("Lady Diana 15% aunque sea de Lion", () => expect(pct({ brandSlug: "the-lion-beauty", productName: "Adhesivo Lady Diana" })).toBe(15));
  it("Lady Diana como línea del Adhesivo Lion Beauty 15%; las otras líneas 10%", () => {
    expect(pct({ brandSlug: "the-lion-beauty", productName: "Adhesivo Lion Beauty", options: ["Lady Diana", "5 g", null] })).toBe(15);
    expect(pct({ brandSlug: "the-lion-beauty", productName: "Adhesivo Lion Beauty", options: ["Magno", "5 g", null] })).toBe(10);
  });
  it("Súper Bonder Golle 15%", () => expect(pct({ brandSlug: "golle", productName: "Super Bonder Golle 15 ml" })).toBe(15));
  it("Clione: solo la línea Love", () => {
    expect(pct({ brandSlug: "clione", productName: "Adhesivo Clione Prime", options: ["Love (0,3-1 seg)", "3 g", null] })).toBe(15);
    expect(pct({ brandSlug: "clione", productName: "Adhesivo Clione Prime", options: ["Master (2-3 seg)", "3 g", null] })).toBe(0);
    expect(pct({ brandSlug: "clione", productName: "Bonder Clione 20 ml" })).toBe(0);
  });
  it("3D Lumi única medida sin descuento", () =>
    expect(pct({ brandSlug: "zaphiria", productName: "Pestañas LUMI 3D 007 única medida curva D", categorySlugs: pestanas })).toBe(0));
  it("Lumi W mix no entra", () =>
    expect(pct({ brandSlug: "zaphiria", productName: "Pestañas Zaphiria Lumi W 3D mix 0.07", categorySlugs: tecno })).toBe(0));
  it("Zaphiria tecnológicas medidas únicas 60%", () =>
    expect(pct({ brandSlug: "zaphiria", productName: "Pestañas Zaphiria W 0.07 D única medida", categorySlugs: tecno })).toBe(60));
  it("Zaphiria cargada sin marca, como la subió Ivana", () =>
    expect(pct({ brandSlug: null, productName: "Pestañas Zaphiria medidas unicas tecnoloficas", categorySlugs: tecno, options: ["6D 8 MM", null, null] })).toBe(60));
  it("ninguna Lumi tiene 60%", () =>
    expect(pct({ brandSlug: "zaphiria", productName: "Pestañas LUMI 4D 007 única medida curva D", categorySlugs: pestanas })).toBe(0));
  it("las cajas grandes (Spike / Spire / Fan) no entran", () => {
    expect(pct({ brandSlug: "zaphiria", productName: "Pestañas Zaphiria Spike única medida", categorySlugs: pestanas })).toBe(0);
    expect(pct({ brandSlug: "zaphiria", productName: "Pestañas Zaphiria Spire Fan", categorySlugs: pestanas })).toBe(0);
  });
  it("otras marcas no entran", () =>
    expect(pct({ brandSlug: "nagaraku", productName: "Pestañas Nagaraku única medida curva D", categorySlugs: pestanas })).toBe(0));
  it("Zaphiria que no es pestaña no entra", () =>
    expect(pct({ brandSlug: "zaphiria", productName: "Primer Lumi Zaphiria 15 ml", categorySlugs: ["primers-selladores"] })).toBe(0));
});

describe("precio con promo", () => {
  it("no se suma al 10% de transferencia", () => {
    expect(linePrice(10000, 10, 15)).toBe(8500);
    expect(linePrice(10000, 0, 15)).toBe(8500);
    expect(linePrice(10000, 10, 10)).toBe(9000);
    expect(linePrice(10000, 10, 0)).toBe(9000);
  });
});

describe("Cyber Week (3 al 7 de diciembre)", () => {
  const CW = Date.parse("2026-12-05T15:00:00-03:00");
  const pct = (o: Partial<PromoSubject>) => promoPctFor(s(o), CW);
  it("fechas", () => {
    expect(activeCampaign(Date.parse("2026-12-02T23:59:00-03:00"))).toBeNull();
    expect(activeCampaign(Date.parse("2026-12-03T00:00:00-03:00"))?.id).toBe("cyber-week");
    expect(activeCampaign(Date.parse("2026-12-07T23:59:00-03:00"))?.id).toBe("cyber-week");
    expect(activeCampaign(Date.parse("2026-12-08T00:00:00-03:00"))).toBeNull();
  });
  it("The Lion 15% (lo máximo que permite la marca)", () =>
    expect(pct({ brandSlug: "the-lion-beauty", productName: "Adhesivo Lion Beauty", options: ["Odín", "3 g", null] })).toBe(15));
  it("Love de Clione 15%, otras líneas Clione nada", () => {
    expect(pct({ brandSlug: "clione", productName: "Adhesivo Clione Prime", options: ["Love (0,3-1 seg)", "3 g", null] })).toBe(15);
    expect(pct({ brandSlug: "clione", productName: "Adhesivo Clione Prime", options: ["Master (2-3 seg)", "3 g", null] })).toBe(0);
  });
  it("Bálsamo Iconsign 15%, otros bálsamos nada", () => {
    expect(pct({ brandSlug: "iconsign", productName: "Bálsamo para lifting Iconsign 8 g" })).toBe(15);
    expect(pct({ brandSlug: "cherimoya", productName: "Bálsamo para lifting Cherimoya 5 g" })).toBe(0);
  });
  it("Bonder Lumi 20%, otros bonder nada", () => {
    expect(pct({ brandSlug: "zaphiria", productName: "Bonder Zaphiria Lumi 15 ml", categorySlugs: ["primers-selladores"] })).toBe(20);
    expect(pct({ brandSlug: "zaphiria", productName: "Bonder Zaphiria 20 ml", categorySlugs: ["primers-selladores"] })).toBe(0);
  });
  it("Lumi 3D única medida 20%", () =>
    expect(pct({ brandSlug: "zaphiria", productName: "Pestañas LUMI 3D 007 única medida curva D", categorySlugs: tecno })).toBe(20));
  it("10% solo en las Lumi 3D; las demás pestañas sin promo", () => {
    expect(pct({ brandSlug: "zaphiria", productName: "Pestañas Zaphiria Lumi 3D mix 0.07", categorySlugs: tecno })).toBe(10);
    expect(pct({ brandSlug: "zaphiria", productName: "Pestañas Zaphiria Lumi W 4D mix 0.07", categorySlugs: tecno })).toBe(0);
    expect(pct({ brandSlug: "zaphiria", productName: "Pestañas Zaphiria W 0.07 D única medida", categorySlugs: tecno })).toBe(0);
    expect(pct({ brandSlug: "nagaraku", productName: "Pestañas Mix Nagaraku Premium curva D", categorySlugs: ["pestanas-mix", "extensiones-de-pestanas"] })).toBe(0);
  });
  it("cabezas y esponjas de práctica no son pestañas", () =>
    expect(pct({ productName: "Cabeza de práctica para pestañas", categorySlugs: ["pestanas-de-practica", "extensiones-de-pestanas"] })).toBe(0));
  it("otros productos sin promo (solo descuento por monto)", () =>
    expect(pct({ brandSlug: "golle", productName: "Removedor Golle", categorySlugs: ["removedores"] })).toBe(0));
  it("descuento por monto: 10% desde $60.000 y 15% desde $100.000", () => {
    expect(cartTierPct(59999, CW)).toBe(0);
    expect(cartTierPct(60000, CW)).toBe(10);
    expect(cartTierPct(99999, CW)).toBe(10);
    expect(cartTierPct(100000, CW)).toBe(15);
    expect(nextCartTier(45000, CW)).toEqual({ missing: 15000, pct: 10 });
    expect(nextCartTier(80000, CW)).toEqual({ missing: 20000, pct: 15 });
    expect(nextCartTier(120000, CW)).toBeNull();
    expect(cartTierPct(150000, Date.parse("2026-12-10T12:00:00-03:00"))).toBe(0);
  });
});

describe("Christmas Sale (23 al 31 de diciembre)", () => {
  const XM = Date.parse("2026-12-23T15:00:00-03:00");
  const pct = (o: Partial<PromoSubject>) => promoPctFor(s(o), XM);
  it("fechas", () => {
    expect(activeCampaign(Date.parse("2026-12-22T23:59:00-03:00"))).toBeNull();
    expect(activeCampaign(Date.parse("2026-12-23T00:00:00-03:00"))?.id).toBe("christmas-sale");
    expect(activeCampaign(Date.parse("2026-12-31T23:59:00-03:00"))?.id).toBe("christmas-sale");
    expect(activeCampaign(Date.parse("2027-01-01T00:00:00-03:00"))).toBeNull();
  });
  it("Love de Clione 15%, otras líneas nada", () => {
    expect(pct({ brandSlug: "clione", productName: "Adhesivo Clione Prime", options: ["Love (0,3-1 seg)", "3 g", null] })).toBe(15);
    expect(pct({ brandSlug: "clione", productName: "Adhesivo Clione Prime", options: ["Master (2-3 seg)", "3 g", null] })).toBe(0);
  });
  it("todo The Lion 15% (Lady Diana incluido)", () => {
    expect(pct({ brandSlug: "the-lion-beauty", productName: "Adhesivo Lion Beauty", options: ["Lady Diana", "5 g", null] })).toBe(15);
    expect(pct({ brandSlug: "the-lion-beauty", productName: "Adhesivo Lion Beauty", options: ["Odín", "3 g", null] })).toBe(15);
    expect(pct({ brandSlug: "the-lion-beauty", productName: "Kit de lifting Lion Beauty" })).toBe(15);
  });
  it("todo Lady's Eye 15% (cargado sin marca)", () => {
    expect(pct({ productName: "Nutrición Lady's Eye monodosis", categorySlugs: ["nutricion-botox"] })).toBe(15);
    expect(pct({ productName: "Paso 1 y 2 lifting Lady's Eye", categorySlugs: ["nutricion-botox"] })).toBe(15);
  });
  it("adhesivos Abruxlashes 15%, bonder/booster nada", () => {
    expect(pct({ brandSlug: "abruxlashes", productName: "Adhesivo Abruxlashes 5 g", categorySlugs: ["adhesivos"], options: ["Furia (0,5 seg)", null, null] })).toBe(15);
    expect(pct({ brandSlug: "abruxlashes", productName: "Magic Bonder Abruxlashes", categorySlugs: ["primers-selladores"] })).toBe(0);
  });
  it("todo Melania 15%", () => {
    expect(pct({ brandSlug: "melania", productName: "Pro Lash Botox Melania 15 g", categorySlugs: ["nutricion-botox"] })).toBe(15);
    expect(pct({ brandSlug: "melania", productName: "Paso 1 y 2 Melania 10 ml", categorySlugs: ["nutricion-botox"] })).toBe(15);
  });
  it("Lumi 3D medidas únicas 15%; Lumi 3D mix y Lumi W nada", () => {
    expect(pct({ brandSlug: "zaphiria", productName: "Pestañas LUMI 3D 007 única medida curva D", categorySlugs: ["volumen-tecnologico"] })).toBe(15);
    expect(pct({ brandSlug: "zaphiria", productName: "Pestañas Zaphiria Lumi 3D mix 0.07", categorySlugs: ["volumen-tecnologico"] })).toBe(0);
    expect(pct({ brandSlug: "zaphiria", productName: "Pestañas LUMI 4D 007 única medida curva D", categorySlugs: ["medida-unica"] })).toBe(0);
  });
  it("otras pestañas y otros productos sin promo", () => {
    expect(pct({ brandSlug: "nagaraku", productName: "Pestañas Nagaraku única medida curva D", categorySlugs: ["medida-unica"] })).toBe(0);
    expect(pct({ brandSlug: "lomansa", productName: "Adhesivo Lomansa", categorySlugs: ["adhesivos"] })).toBe(0);
    expect(cartTierPct(150000, XM)).toBe(0);
  });
});
