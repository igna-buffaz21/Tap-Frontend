import { Link } from "react-router-dom";
import { useAuthUser } from "@/modules/auth/auth.context";
import { APP_ROUTES } from "@/config/app.routes";
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarRail } from "@/components/ui/sidebar";
import { NavMain } from "./nav-main";
import { NavUser } from "./nav-user";

export function PanelSidebar() {
  const user = useAuthUser();
  return <Sidebar variant="inset" collapsible="icon">
    <SidebarHeader className="border-b border-sidebar-border px-4 py-4 group-data-[collapsible=icon]:p-2">
      <SidebarMenu><SidebarMenuItem><SidebarMenuButton size="lg" className="h-16 justify-center rounded-xl p-2 group-data-[collapsible=icon]:p-0!" asChild><Link to={APP_ROUTES.panel.root} aria-label="Luggo Box · Inicio del panel">
        <img src="/logo6.svg" alt="Luggo Box" width={1586} height={358} className="h-auto w-52 max-w-full object-contain" />
      </Link></SidebarMenuButton></SidebarMenuItem></SidebarMenu>
    </SidebarHeader>
    <SidebarContent className="pt-3"><NavMain /></SidebarContent>
    <SidebarFooter><NavUser user={{ name: user.name, email: user.email, avatar: user.photoUrl }} /></SidebarFooter>
    <SidebarRail />
  </Sidebar>;
}
