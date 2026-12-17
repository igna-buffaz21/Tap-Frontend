import { Outlet } from "react-router-dom";
import type { CSSProperties } from "react";

import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { PanelSidebar } from "./panel-sidebar";
import { PanelBreadcrumb } from "./panel-breadcrumb";

export default function PanelLayout() {
  return (
    <SidebarProvider style={{ "--sidebar-width": "18rem" } as CSSProperties}>
      <PanelSidebar />
      <SidebarInset className="min-w-0 overflow-hidden md:peer-data-[variant=inset]:rounded-2xl md:ring-1 md:ring-white/5">
        <header className="flex min-h-16 shrink-0 items-center gap-2 border-b py-3 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:min-h-12">
          <div className="flex min-w-0 items-center gap-2 px-4 md:px-6">
            <SidebarTrigger className="-ml-1" aria-label="Abrir o cerrar menú lateral" />
            <Separator orientation="vertical" className="mr-2 data-vertical:h-4 data-vertical:self-auto" />
            <PanelBreadcrumb />
          </div>
        </header>
        <div className="flex w-full min-w-0 flex-1 flex-col gap-4 p-4 md:p-6">
          <Outlet />
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
