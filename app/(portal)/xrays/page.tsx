import { XrayPage } from "@/components/xray-page";

export default async function Xrays({ searchParams }: { searchParams: Promise<{ patient?: string | string[] }> }) {
  const { patient } = await searchParams;
  const start = typeof patient === "string" ? patient : undefined;
  return <XrayPage key={start} start={start} />;
}
