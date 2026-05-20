import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import ScrollToTop from "@/components/ScrollToTop";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CartProvider } from "@/contexts/CartContext";
import { ProductsProvider } from "@/contexts/ProductsContext";
import { OrdersProvider } from "@/contexts/OrdersContext";
import { AuthProvider } from "@/contexts/AuthContext";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WhatsAppFloat from "@/components/WhatsAppFloat";
import Index from "./pages/Index";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import Auth from "./pages/Auth";
import MyAccount from "./pages/MyAccount";
import PoliticaPrivacidade from "./pages/PoliticaPrivacidade";
import TrocasDevolucoes from "./pages/TrocasDevolucoes";
import SobreNos from "./pages/SobreNos";
import Ofertas from "./pages/Ofertas";
import NotFound from "./pages/NotFound";
import AdminLayout from "./layouts/AdminLayout";
import Dashboard from "./pages/admin/Dashboard";
import AdminProducts from "./pages/admin/AdminProducts";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminBanners from "./pages/admin/AdminBanners";
import AdminMiniBanners from "./pages/admin/AdminMiniBanners";
import AdminCategories from "./pages/admin/AdminCategories";
import AdminBrands from "./pages/admin/AdminBrands";
import AdminPromotions from "./pages/admin/AdminPromotions";
import AdminCustomers from "./pages/admin/AdminCustomers";
import AdminMaintenance from "./pages/admin/AdminMaintenance";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminLogs from "./pages/admin/AdminLogs";
import AdminFinanceiro from "./pages/admin/AdminFinanceiro";
import AdminPermissions from "./pages/admin/AdminPermissions";
import AdminPriceCheck from "./pages/admin/AdminPriceCheck";
import AdminInventory from "./pages/admin/AdminInventory";
import AdminCaixa from "./pages/admin/AdminCaixa";
import PDV from "./pages/PDV";
import Maintenance from "./pages/Maintenance";
import { MaintenanceProvider, useMaintenance } from "@/contexts/MaintenanceContext";

const queryClient = new QueryClient();

const StoreRoutes = () => {
  const { isActive, loading } = useMaintenance();
  if (loading) return null;
  if (isActive) return <Maintenance />;
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/produto/:id" element={<ProductDetail />} />
          <Route path="/carrinho" element={<Cart />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/minha-conta" element={<MyAccount />} />
          <Route path="/politica-privacidade" element={<PoliticaPrivacidade />} />
          <Route path="/trocas-devolucoes" element={<TrocasDevolucoes />} />
          <Route path="/sobre-nos" element={<SobreNos />} />
          <Route path="/ofertas" element={<Ofertas />} />
          <Route path="/ofertas/:marca" element={<Ofertas />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
      <Footer />
      <WhatsAppFloat />
    </div>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <ProductsProvider>
          <OrdersProvider>
            <CartProvider>
              <MaintenanceProvider>
                <Toaster />
                <Sonner />
                <BrowserRouter>
                  <ScrollToTop />
                  <Routes>
                    {/* Admin routes - sempre acessíveis */}
                    <Route path="/admin" element={<AdminLayout />}>
                      <Route index element={<Dashboard />} />
                      <Route path="produtos" element={<AdminProducts />} />
                      <Route path="pedidos" element={<AdminOrders />} />
                      <Route path="banners" element={<AdminBanners />} />
                      <Route path="mini-banners" element={<AdminMiniBanners />} />
                      <Route path="categorias" element={<AdminCategories />} />
                      <Route path="marcas" element={<AdminBrands />} />
                      <Route path="promocoes" element={<AdminPromotions />} />
                      <Route path="clientes" element={<AdminCustomers />} />
                      <Route path="manutencao" element={<AdminMaintenance />} />
                      <Route path="usuarios" element={<AdminUsers />} />
                      <Route path="logs" element={<AdminLogs />} />
                      <Route path="financeiro" element={<AdminFinanceiro />} />
                      <Route path="permissoes" element={<AdminPermissions />} />
                      <Route path="precos" element={<AdminPriceCheck />} />
                      <Route path="estoque" element={<AdminInventory />} />
                      <Route path="caixa" element={<AdminCaixa />} />
                    </Route>

                    {/* PDV - acesso restrito a admin (validado dentro da página) */}
                    <Route path="/pdv" element={<PDV />} />

                    {/* Store routes - bloqueadas em manutenção */}
                    <Route path="*" element={<StoreRoutes />} />
                  </Routes>
                </BrowserRouter>
              </MaintenanceProvider>
            </CartProvider>
          </OrdersProvider>
        </ProductsProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
