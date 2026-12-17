import { CircleCheckIcon, CircleXIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Status } from "../products.types";

export function ProductStatusBadge({ status, labels = { active: "Activo", inactive: "Inactivo" } }: { status: Status; labels?: Record<Status, string> }) {
  const Icon = status === "active" ? CircleCheckIcon : CircleXIcon;
  return <Badge variant="outline" className="gap-1.5 rounded-full px-2 py-0.5 font-normal text-muted-foreground [&>svg]:size-3.5!">
    <Icon aria-hidden="true" className={status === "active" ? "fill-emerald-400 text-background [&>circle]:stroke-emerald-400" : "fill-red-400 text-background [&>circle]:stroke-red-400"} />{labels[status]}
  </Badge>;
}
