import { notFound } from "next/navigation";
import { Bake } from "@/components/bake";

/** A workshop page for redrawing the sample pictures. It does not exist in the built site. */
export default function BakePage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Bake />;
}
