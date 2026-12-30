import { Frame } from "@/components/frame";
import { PortalState } from "@/components/portal-state";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return <PortalState><Frame>{children}</Frame></PortalState>;
}
