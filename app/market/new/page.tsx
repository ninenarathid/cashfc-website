import BazaarForm from "@/components/bazaar/BazaarForm";

export const metadata = { title: "ลงขาย — ตลาดนัด CASH" };

export default async function SellPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const edit = (await searchParams).edit;
  const id = typeof edit === "string" && /^\d{1,12}$/.test(edit) ? Number(edit) : null;
  return <BazaarForm editId={id} />;
}
