import { notFound } from "next/navigation";
import { PatientRecord } from "@/components/patient-record";
import { patients } from "@/data/patients";

export default async function PatientPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string | string[] }> }) {
  const [{ id }, { tab }] = await Promise.all([params, searchParams]);
  if (!patients.some((p) => p.id === id)) notFound();
  return <PatientRecord key={`${id}-${tab}`} id={id} start={typeof tab === "string" ? tab : undefined} />;
}
