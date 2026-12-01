import { BoxesIcon, ChevronRightIcon, DoorOpenIcon, PackageIcon, ReceiptTextIcon } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { APP_ROUTES } from "@/config/app.routes";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { SidebarGroup, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarMenuSub, SidebarMenuSubButton, SidebarMenuSubItem, useSidebar } from "@/components/ui/sidebar";

const items = [
  { title: "Productos", url: APP_ROUTES.panel.products },
  { title: "Categorías", url: APP_ROUTES.panel.categories },
];

const stockItems = [
  { title: "Existencias", url: APP_ROUTES.panel.stock },
  { title: "Movimientos", url: APP_ROUTES.panel.stockMovements },
];

export function NavMain() {
  const { pathname } = useLocation();
  const { setOpenMobile } = useSidebar();
  return <SidebarGroup><SidebarMenu><Collapsible asChild defaultOpen className="group/collapsible">
    <SidebarMenuItem>
      <CollapsibleTrigger asChild><SidebarMenuButton tooltip="Productos"><PackageIcon /><span>Productos</span><ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" /></SidebarMenuButton></CollapsibleTrigger>
      <CollapsibleContent><SidebarMenuSub>
        {items.map((item) => <SidebarMenuSubItem key={item.url}><SidebarMenuSubButton asChild isActive={pathname === item.url}><NavLink to={item.url} onClick={() => setOpenMobile(false)}>{item.title}</NavLink></SidebarMenuSubButton></SidebarMenuSubItem>)}
      </SidebarMenuSub></CollapsibleContent>
    </SidebarMenuItem>
  </Collapsible>
    <SidebarMenuItem><SidebarMenuButton asChild tooltip="Ventas" isActive={pathname === APP_ROUTES.panel.sales}><NavLink to={APP_ROUTES.panel.sales} onClick={() => setOpenMobile(false)}><ReceiptTextIcon /><span>Ventas</span></NavLink></SidebarMenuButton></SidebarMenuItem>
    <Collapsible asChild defaultOpen className="group/collapsible"><SidebarMenuItem>
      <CollapsibleTrigger asChild><SidebarMenuButton tooltip="Stock" isActive={pathname.startsWith(APP_ROUTES.panel.stock)}><BoxesIcon /><span>Stock</span><ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" /></SidebarMenuButton></CollapsibleTrigger>
      <CollapsibleContent><SidebarMenuSub>{stockItems.map((item) => <SidebarMenuSubItem key={item.url}><SidebarMenuSubButton asChild isActive={pathname === item.url}><NavLink to={item.url} onClick={() => setOpenMobile(false)}>{item.title}</NavLink></SidebarMenuSubButton></SidebarMenuSubItem>)}</SidebarMenuSub></CollapsibleContent>
    </SidebarMenuItem></Collapsible>
    <SidebarMenuItem><SidebarMenuButton asChild tooltip="Control de puerta" isActive={pathname === APP_ROUTES.panel.door}><NavLink to={APP_ROUTES.panel.door} onClick={() => setOpenMobile(false)}><DoorOpenIcon /><span>Control de puerta</span></NavLink></SidebarMenuButton></SidebarMenuItem>
  </SidebarMenu></SidebarGroup>;
}
