import { Package, ShoppingCart, BarChart3, ArrowLeft, ImageIcon, Tags, Award, Percent, LayoutGrid, Users, Wrench, UserCog, ScrollText, DollarSign, Store } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useLocation, Link } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

const items = [
  { title: "Banners", url: "/admin/banners", icon: ImageIcon },
  { title: "Categorias", url: "/admin/categorias", icon: Tags },
  { title: "Clientes", url: "/admin/clientes", icon: Users },
  { title: "Dashboard", url: "/admin", icon: BarChart3 },
  { title: "Financeiro", url: "/admin/financeiro", icon: DollarSign },
  { title: "Logs", url: "/admin/logs", icon: ScrollText },
  { title: "Manutenção", url: "/admin/manutencao", icon: Wrench },
  { title: "Marcas", url: "/admin/marcas", icon: Award },
  { title: "Mini Banners", url: "/admin/mini-banners", icon: LayoutGrid },
  { title: "Pedidos", url: "/admin/pedidos", icon: ShoppingCart },
  { title: "Produtos", url: "/admin/produtos", icon: Package },
  { title: "Promoções Ativas", url: "/admin/promocoes", icon: Percent },
  { title: "Usuários", url: "/admin/usuarios", icon: UserCog },
];

export function AdminSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();

  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>
            {!collapsed && "Painel Admin"}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild isActive={location.pathname === item.url}>
                    <NavLink to={item.url} end activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium">
                      <item.icon className="mr-2 h-4 w-4" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <Link to="/pdv" target="_blank" rel="noopener noreferrer" className="bg-primary/10 text-primary hover:bg-primary/20 font-semibold">
                    <Store className="mr-2 h-4 w-4" />
                    {!collapsed && <span>Abrir PDV</span>}
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <Link to="/" className="text-muted-foreground hover:text-foreground">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    {!collapsed && <span>Voltar à Loja</span>}
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
