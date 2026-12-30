import { ScanReview } from "@/components/scan-review";

export default async function Review({ searchParams }: { searchParams: Promise<{ patient?: string | string[]; upload?: string }> }) {
  const { patient, upload } = await searchParams;
  const start = typeof patient === "string" ? patient : undefined;
  return <ScanReview key={start} start={start} upload={Boolean(upload)} />;
}
