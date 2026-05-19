import { useState, useEffect } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AdminSidebar } from "@/components/AdminSidebar";
import { useAdminAccess, ADMIN_TABS } from "@/lib/adminAccess";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock, User, Loader2, UserCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { logAdminAction } from "@/lib/adminLog";

function AdminLogin({ onLogin }: { onLogin: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      console.log("[AdminLogin] tentando login para:", email.trim());
      const { data, error: signErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signErr || !data.user) {
        console.error("[AdminLogin] erro de autenticação:", signErr);
        setError(
          signErr?.message?.toLowerCase().includes("invalid")
            ? "E-mail ou senha incorretos. Verifique se este usuário existe no Supabase."
            : `Erro de login: ${signErr?.message ?? "desconhecido"}`
        );
        return;
      }
      console.log("[AdminLogin] auth OK, user_id:", data.user.id, "— checando role admin via RPC has_role");

      const { data: isAdmin, error: roleErr } = await (supabase as any).rpc("has_role", {
        _user_id: data.user.id,
        _role: "admin",
      });

      if (roleErr) {
        console.error("[AdminLogin] erro ao chamar has_role:", roleErr);
        await supabase.auth.signOut();
        setError(
          "Não foi possível verificar permissões. Verifique se a tabela 'user_roles' e a função 'has_role' existem no Supabase."
        );
        return;
      }

      if (!isAdmin) {
        console.warn("[AdminLogin] usuário sem role admin:", data.user.id);
        await supabase.auth.signOut();
        setError("Este usuário não tem permissão de administrador. Adicione uma linha em user_roles com role='admin'.");
        return;
      }

      console.log("[AdminLogin] login admin bem-sucedido");
      // Registra log de login (não bloqueia o fluxo)
      logAdminAction({ action: "login", entity: "admin", description: `Login no painel admin (${data.user.email})` });
      onLogin();
    } catch (err) {
      console.error("[AdminLogin] exceção:", err);
      setError("Erro inesperado ao fazer login");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30">
      <div className="w-full max-w-sm rounded-xl border bg-card p-8 shadow-lg">
        <div className="flex flex-col items-center gap-2 mb-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg hero-gradient text-primary-foreground font-bold text-xl">
            M
          </div>
          <h1 className="text-xl font-bold">Dental Muller Admin</h1>
          <p className="text-sm text-muted-foreground">Faça login para acessar o painel</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="admin@admin.com" className="pl-10" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Senha</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••" className="pl-10" />
            </div>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Entrar"}
          </Button>
        </form>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  const [logged, setLogged] = useState<boolean | null>(null);
  const [currentEmail, setCurrentEmail] = useState<string>("");

  const checkSession = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) { setLogged(false); setCurrentEmail(""); return; }
    const { data: isAdmin, error } = await (supabase as any).rpc("has_role", {
      _user_id: session.user.id,
      _role: "admin",
    });
    if (error) {
      console.error("[AdminLayout] checkSession has_role erro:", error);
      setLogged(false);
      setCurrentEmail("");
      return;
    }
    setCurrentEmail(session.user.email ?? "");
    setLogged(!!isAdmin);
  };

  useEffect(() => {
    checkSession();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      setTimeout(() => { checkSession(); }, 0);
    });
    return () => subscription.unsubscribe();
  }, []);

  if (logged === null) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!logged) return <AdminLogin onLogin={() => setLogged(true)} />;

  return (
    <AdminLayoutInner
      currentEmail={currentEmail}
      onLogout={async () => { await supabase.auth.signOut(); setLogged(false); }}
    />
  );
}

// Ordem da sidebar (alfabética) usada para escolher a primeira aba acessível
const SIDEBAR_ORDER: { key: string; path: string }[] = [
  { key: "banners", path: "/admin/banners" },
  { key: "categorias", path: "/admin/categorias" },
  { key: "clientes", path: "/admin/clientes" },
  { key: "dashboard", path: "/admin" },
  { key: "estoque", path: "/admin/estoque" },
  { key: "financeiro", path: "/admin/financeiro" },
  { key: "logs", path: "/admin/logs" },
  { key: "manutencao", path: "/admin/manutencao" },
  { key: "marcas", path: "/admin/marcas" },
  { key: "mini-banners", path: "/admin/mini-banners" },
  { key: "pedidos", path: "/admin/pedidos" },
  { key: "permissoes", path: "/admin/permissoes" },
  { key: "produtos", path: "/admin/produtos" },
  { key: "promocoes", path: "/admin/promocoes" },
  { key: "usuarios", path: "/admin/usuarios" },
];

function pathToKey(pathname: string): string | null {
  if (pathname === "/admin" || pathname === "/admin/") return "dashboard";
  const m = pathname.match(/^\/admin\/([^/]+)/);
  return m ? m[1] : null;
}

function AdminLayoutInner({ currentEmail, onLogout }: { currentEmail: string; onLogout: () => void }) {
  const { allowed, loading: accessLoading } = useAdminAccess();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (accessLoading) return;
    const currentKey = pathToKey(location.pathname);
    if (!currentKey) return;
    if (allowed.has(currentKey)) return;
    const firstAllowed = SIDEBAR_ORDER.find((i) => allowed.has(i.key));
    if (firstAllowed) {
      navigate(firstAllowed.path, { replace: true });
    }
  }, [accessLoading, allowed, location.pathname, navigate]);

  if (accessLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AdminSidebar />
        <div className="flex-1 flex flex-col">
          <header className="h-14 flex items-center border-b px-4 bg-card gap-3">
            <SidebarTrigger className="mr-2" />
            <h1 className="text-lg font-semibold text-foreground">Dental Muller Admin</h1>
            <div className="ml-auto flex items-center gap-3">
              {currentEmail && (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-muted/50 border">
                  <UserCircle2 className="h-4 w-4 text-primary" />
                  <span className="text-xs font-medium text-foreground hidden sm:inline">
                    {currentEmail}
                  </span>
                </div>
              )}
              <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={onLogout}>
                Sair
              </Button>
            </div>
          </header>
          <main className="flex-1 p-6 bg-background overflow-auto">
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
