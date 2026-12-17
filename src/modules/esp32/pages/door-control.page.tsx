import { useAuth } from "@clerk/react";
import { DoorClosedIcon, DoorOpenIcon, Loader2Icon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import { esp32Service } from "../esp32.service";
import type { DoorState } from "../esp32.types";

type DoorCommand = Exclude<DoorState, "unknown">;

export default function DoorControlPage() {
  const { getToken } = useAuth();
  const [pending, setPending] = useState<DoorCommand | null>(null);
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  async function controlDoor(state: DoorCommand) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(state);

    try {
      const token = await getToken();
      if (controller.signal.aborted) return;
      await esp32Service.setDoor(token ?? "", state, controller.signal);
      if (!controller.signal.aborted) toast.success(state === "open" ? "Comando de apertura enviado." : "Comando de cierre enviado.");
    } catch (error) {
      if (!controller.signal.aborted) toast.error(errorMessage(error));
    } finally {
      if (!controller.signal.aborted) setPending(null);
      if (request.current === controller) request.current = null;
    }
  }

  return <section className="flex flex-1 flex-col gap-6" aria-labelledby="door-control-title">
    <h1 id="door-control-title" className="text-2xl font-semibold tracking-tight">Control de puerta</h1>
    <div className="my-auto grid grid-cols-1 gap-6" aria-busy={pending !== null}>
      <Button className="h-64 w-full flex-col gap-5 rounded-2xl text-3xl font-semibold" disabled={pending !== null} onClick={() => void controlDoor("open")}>
        {pending === "open" ? <Loader2Icon className="size-16 motion-safe:animate-spin" aria-hidden="true" /> : <DoorOpenIcon className="size-16" aria-hidden="true" />}
        {pending === "open" ? "Abriendo..." : "Abrir"}
      </Button>
      <Button variant="outline" className="h-64 w-full flex-col gap-5 rounded-2xl text-3xl font-semibold" disabled={pending !== null} onClick={() => void controlDoor("closed")}>
        {pending === "closed" ? <Loader2Icon className="size-16 motion-safe:animate-spin" aria-hidden="true" /> : <DoorClosedIcon className="size-16" aria-hidden="true" />}
        {pending === "closed" ? "Cerrando..." : "Cerrar"}
      </Button>
    </div>
  </section>;
}
