import { Sprout } from "lucide-react";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="brand">
      <span className="brand-mark" style={light ? { background: "#dffb70", color: "#103d2d" } : undefined}>
        <Sprout size={19} strokeWidth={2.5} />
      </span>
      Trellis
    </span>
  );
}
