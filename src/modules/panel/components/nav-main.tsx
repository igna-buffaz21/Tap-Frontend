import { BoxesIcon, ChartNoAxesCombinedIcon, ChevronRightIcon, DoorOpenIcon, PackageIcon, ReceiptTextIcon, UsersIcon } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { APP_ROUTES } from "@/config/app.routes";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarMenuSub, SidebarMenuSubButton, SidebarMenuSubItem, useSidebar } from "@/components/ui/sidebar";

const items = [
  { title: "Productos", url: APP_ROUTES.panel.products },
  { title: "Categorías", url: APP_ROUTES.panel.categories },
];

const stockItems = [
  { title: "Existencias", url: APP_ROUTES.panel.stock },
  { title: "Movimientos", url: APP_ROUTES.panel.stockMovements },
];

const menuButtonClassName = "h-12 gap-3 rounded-xl px-3 text-base font-medium [&>svg]:size-5 data-[active=true]:[&>svg:first-child]:text-tertiary group-data-[collapsible=icon]:[&>svg]:size-4";
const subMenuButtonClassName = "h-10 rounded-lg px-3 data-[size=md]:text-[15px]";
const groupClassName = "pt-4 first:pt-0 group-data-[collapsible=icon]:pt-2";
const groupLabelClassName = "mb-1 px-3 text-xs text-sidebar-foreground/60";

export function NavMain() {
  const { pathname } = useLocation();
  const { setOpenMobile } = useSidebar();
  return <>
    <SidebarGroup className={groupClassName}>
      <SidebarGroupLabel className={groupLabelClassName}>Estadísticas</SidebarGroupLabel>
      <SidebarMenu className="gap-2">
        <SidebarMenuItem><SidebarMenuButton className={menuButtonClassName} asChild tooltip="Estadísticas" isActive={pathname === APP_ROUTES.panel.analytics}><NavLink to={APP_ROUTES.panel.analytics} onClick={() => setOpenMobile(false)}><ChartNoAxesCombinedIcon /><span>Estadísticas</span></NavLink></SidebarMenuButton></SidebarMenuItem>
        <SidebarMenuItem><SidebarMenuButton className={menuButtonClassName} asChild tooltip="Ventas" isActive={pathname === APP_ROUTES.panel.sales}><NavLink to={APP_ROUTES.panel.sales} onClick={() => setOpenMobile(false)}><ReceiptTextIcon /><span>Ventas</span></NavLink></SidebarMenuButton></SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroup>
    <SidebarGroup className={groupClassName}>
      <SidebarGroupLabel className={groupLabelClassName}>Gestión de productos</SidebarGroupLabel>
      <SidebarMenu className="gap-2"><Collapsible asChild className="group/collapsible">
    <SidebarMenuItem>
      <CollapsibleTrigger asChild><SidebarMenuButton className={menuButtonClassName} tooltip="Productos" isActive={items.some((item) => pathname === item.url)}><PackageIcon /><span>Productos</span><ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" /></SidebarMenuButton></CollapsibleTrigger>
      <CollapsibleContent><SidebarMenuSub className={items.some((item) => pathname === item.url) ? "border-tertiary" : undefined}>
        {items.map((item) => <SidebarMenuSubItem key={item.url}><SidebarMenuSubButton className={subMenuButtonClassName} asChild isActive={pathname === item.url}><NavLink to={item.url} onClick={() => setOpenMobile(false)}>{item.title}</NavLink></SidebarMenuSubButton></SidebarMenuSubItem>)}
      </SidebarMenuSub></CollapsibleContent>
    </SidebarMenuItem>
  </Collapsible>
    <Collapsible asChild className="group/collapsible"><SidebarMenuItem>
      <CollapsibleTrigger asChild><SidebarMenuButton className={menuButtonClassName} tooltip="Stock" isActive={pathname.startsWith(APP_ROUTES.panel.stock)}><BoxesIcon /><span>Stock</span><ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" /></SidebarMenuButton></CollapsibleTrigger>
      <CollapsibleContent><SidebarMenuSub className={pathname === APP_ROUTES.panel.stock || pathname.startsWith(`${APP_ROUTES.panel.stock}/`) ? "border-tertiary" : undefined}>{stockItems.map((item) => <SidebarMenuSubItem key={item.url}><SidebarMenuSubButton className={subMenuButtonClassName} asChild isActive={pathname === item.url}><NavLink to={item.url} onClick={() => setOpenMobile(false)}>{item.title}</NavLink></SidebarMenuSubButton></SidebarMenuSubItem>)}</SidebarMenuSub></CollapsibleContent>
    </SidebarMenuItem></Collapsible>
      </SidebarMenu>
    </SidebarGroup>
    <SidebarGroup className={groupClassName}>
      <SidebarGroupLabel className={groupLabelClassName}>Gestión de clientes</SidebarGroupLabel>
      <SidebarMenu className="gap-2">
        <SidebarMenuItem><SidebarMenuButton className={menuButtonClassName} asChild tooltip="Clientes" isActive={pathname === APP_ROUTES.panel.customers}><NavLink to={APP_ROUTES.panel.customers} onClick={() => setOpenMobile(false)}><UsersIcon /><span>Clientes</span></NavLink></SidebarMenuButton></SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroup>
    <SidebarGroup className={groupClassName}>
      <SidebarGroupLabel className={groupLabelClassName}>Control cámara</SidebarGroupLabel>
      <SidebarMenu className="gap-2">
    <SidebarMenuItem><SidebarMenuButton className={menuButtonClassName} asChild tooltip="Control de puerta" isActive={pathname === APP_ROUTES.panel.door}><NavLink to={APP_ROUTES.panel.door} onClick={() => setOpenMobile(false)}><DoorOpenIcon /><span>Control de puerta</span></NavLink></SidebarMenuButton></SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroup>
  </>;
}
