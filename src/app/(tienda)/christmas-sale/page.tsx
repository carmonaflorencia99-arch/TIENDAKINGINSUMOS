import type { Metadata } from "next";
import { CampaignPage } from "@/components/campaign-page";
import { CHRISTMAS_SALE } from "@/lib/promo";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Christmas Sale",
  description:
    "Christmas Sale en King Insumos, solo el miércoles 23 de diciembre: 15% OFF en Adhesivo Love de Clione, Adhesivo Lady Diana, adhesivos Abruxlashes y todo Melania.",
};

export default function ChristmasSalePage() {
  return <CampaignPage campaign={CHRISTMAS_SALE} />;
}
