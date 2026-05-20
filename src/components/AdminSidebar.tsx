import { Package, ShoppingCart, BarChart3, ArrowLeft, ImageIcon, Tags, Award, Percent, LayoutGrid, Users, Wrench, UserCog, ScrollText, DollarSign, Store, ShieldCheck, TrendingUp, Boxes, Wallet } from "lucide-react";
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
import { useAdminAccess } from "@/lib/adminAccess";

const items = [
  { title: "Banners", url: "/admin/banners", icon: ImageIcon, key: "banners" },
  { title: "Caixa", url: "/admin/caixa", icon: Wallet, key: "caixa" },
  { title: "Categorias", url: "/admin/categorias", icon: Tags, key: "categorias" },
  { title: "Clientes", url: "/admin/clientes", icon: Users, key: "clientes" },
  { title: "Dashboard", url: "/admin", icon: BarChart3, key: "dashboard" },
  { title: "Estoque", url: "/admin/estoque", icon: Boxes, key: "estoque" },
  { title: "Financeiro", url: "/admin/financeiro", icon: DollarSign, key: "financeiro" },
  { title: "Logs", url: "/admin/logs", icon: ScrollText, key: "logs" },
  { title: "Manutenção", url: "/admin/manutencao", icon: Wrench, key: "manutencao" },
  { title: "Marcas", url: "/admin/marcas", icon: Award, key: "marcas" },
  { title: "Mini Banners", url: "/admin/mini-banners", icon: LayoutGrid, key: "mini-banners" },
  { title: "Pedidos", url: "/admin/pedidos", icon: ShoppingCart, key: "pedidos" },
  { title: "Permissões", url: "/admin/permissoes", icon: ShieldCheck, key: "permissoes" },
  { title: "Produtos", url: "/admin/produtos", icon: Package, key: "produtos" },
  { title: "Promoções Ativas", url: "/admin/promocoes", icon: Percent, key: "promocoes" },
  { title: "Usuários", url: "/admin/usuarios", icon: UserCog, key: "usuarios" },
  { title: "Verificar Preços", url: "/admin/precos", icon: TrendingUp, key: "precos" },
];

export function AdminSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();
  const { allowed, loading } = useAdminAccess();

  const visibleItems = loading ? items : items.filter((i) => allowed.has(i.key));
  const showPdv = loading || allowed.has("pdv");

  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>
            {!collapsed && "Painel Admin"}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {visibleItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild isActive={location.pathname === item.url}>
                    <NavLink to={item.url} end activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium">
                      <item.icon className="mr-2 h-4 w-4" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
              {showPdv && (
                <SidebarMenuItem>
                  <SidebarMenuButton asChild>
                    <Link to="/pdv" target="_blank" rel="noopener noreferrer" className="bg-primary/10 text-primary hover:bg-primary/20 font-semibold">
                      <Store className="mr-2 h-4 w-4" />
                      {!collapsed && <span>Abrir PDV</span>}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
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
