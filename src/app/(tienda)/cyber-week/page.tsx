import type { Metadata } from "next";
import { CampaignPage } from "@/components/campaign-page";
import { CYBER_WEEK } from "@/lib/promo";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Cyber Week",
  description:
    "Cyber Week en King Insumos, del 3 al 7 de diciembre: hasta 20% OFF, 15% en The Lion Beauty, 10% en pestañas Lumi 3D y hasta 15% OFF por monto de compra.",
};

export default function CyberWeekPage() {
  return <CampaignPage campaign={CYBER_WEEK} />;
}
