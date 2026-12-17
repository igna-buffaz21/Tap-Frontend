import { CircleCheckIcon, CircleIcon, CircleXIcon, Clock3Icon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { saleStatus } from "../sales-format";

export function SaleStatusBadge({ status }: { status: string }) {
  const Icon = status === "COMPLETED" ? CircleCheckIcon : status === "CANCELLED" ? CircleXIcon : status === "PENDING" || status === "OPEN" ? Clock3Icon : CircleIcon;
  const color = status === "COMPLETED" ? "fill-emerald-400 text-background [&>circle]:stroke-emerald-400" : status === "CANCELLED" ? "fill-red-400 text-background [&>circle]:stroke-red-400" : "text-muted-foreground";

  return <Badge variant="outline" className="gap-1.5 rounded-full px-2 py-0.5 font-normal text-muted-foreground [&>svg]:size-3.5!">
    <Icon className={color} aria-hidden="true" />{saleStatus(status)}
  </Badge>;
}
