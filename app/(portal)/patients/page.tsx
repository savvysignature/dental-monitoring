import { PatientList } from "@/components/patient-list";

export default async function Patients({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q : "";
  // The key restarts the list when a new search comes from the top bar.
  return <PatientList key={query} query={query} />;
}
