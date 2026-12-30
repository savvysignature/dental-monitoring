import { Appointments } from "@/components/appointments";

export default async function AppointmentsPage({ searchParams }: { searchParams: Promise<{ day?: string | string[] }> }) {
  const day = Number((await searchParams).day);
  const start = Number.isInteger(day) && Math.abs(day) < 60 ? day : 0;
  return <Appointments key={start} start={start} />;
}
