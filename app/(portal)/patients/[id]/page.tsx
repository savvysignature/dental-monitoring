import { PatientRecord } from "@/components/patient-record";

export default async function PatientPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string | string[] }> }) {
  const [{ id }, { tab }] = await Promise.all([params, searchParams]);
  return <PatientRecord key={`${id}-${tab}`} id={id} start={typeof tab === "string" ? tab : undefined} />;
}
