import BazaarDealView from "@/components/bazaar/BazaarDealView";

export const metadata = { title: "ดีล — ตลาดนัด CASH", robots: { index: false } };

export default async function DealPage({ params }: { params: Promise<{ id: string }> }) {
  const raw = (await params).id;
  return <BazaarDealView id={/^\d{1,12}$/.test(raw) ? Number(raw) : 0} />;
}
