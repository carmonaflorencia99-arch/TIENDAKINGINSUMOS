import type { Metadata } from "next";
import { CampaignPage } from "@/components/campaign-page";
import { CHRISTMAS_SALE } from "@/lib/promo";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Christmas Sale",
  description:
    "Christmas Sale en King Insumos, del 23 al 31 de diciembre: 15% OFF en todo The Lion Beauty, Lady's Eye y Melania, pestañas Zaphiria Lumi 3D medidas únicas, Adhesivo Love de Clione y adhesivos Abruxlashes.",
};

export default function ChristmasSalePage() {
  return <CampaignPage campaign={CHRISTMAS_SALE} />;
}
