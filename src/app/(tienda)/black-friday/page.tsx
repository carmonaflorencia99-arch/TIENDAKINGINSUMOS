import type { Metadata } from "next";
import { CampaignPage } from "@/components/campaign-page";
import { BLACK_FRIDAY } from "@/lib/promo";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Black Friday",
  description: "Black Friday en King Insumos: hasta 60% OFF en pestañas, adhesivos y The Lion Beauty.",
};

export default function BlackFridayPage() {
  return <CampaignPage campaign={BLACK_FRIDAY} />;
}
