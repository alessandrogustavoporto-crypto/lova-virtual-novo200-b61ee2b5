import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { logAdminAction } from "@/lib/adminLog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ADMIN_LEVELS, type AdminLevel } from "@/lib/adminAccess";

type AdminRow = {
  id: string;
  user_id: string;
  email: string | null;
  created_at: string;
  admin_level: AdminLevel | null;
};

export default function AdminUsers() {
  const [rows, setRows] = useState<AdminRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selfId, setSelfId] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newLevel, setNewLevel] = useState<AdminLevel>("vendedor");

  const [deleting, setDeleting] = useState<AdminRow | null>(null);

  const updateLevel = async (row: AdminRow, level: AdminLevel) => {
    const { error } = await (supabase as any)
      .from("user_roles")
      .update({ admin_level: level })
      .eq("id", row.id);
    if (error) {
      toast({ title: "Erro ao alterar nível", description: error.message, variant: "destructive" });
      return;
    }
    logAdminAction({ action: "update", entity: "admin_user", entity_id: row.id, description: `Nível alterado para ${level}: ${row.email ?? row.user_id}` });
    toast({ title: "Nível atualizado", description: `${row.email ?? "Usuário"} agora é ${level}.` });
    load();
  };

  const load = async () => {
    setLoading(true);
    const { data: sessionData } = await supabase.auth.getSession();
    setSelfId(sessionData.session?.user.id ?? null);

    const { data, error } = await (supabase as any)
      .from("user_roles")
      .select("id, user_id, email, created_at, admin_level")
      .eq("role", "admin")
      .order("created_at", { ascending: true });

    if (error) {
      toast({
        title: "Erro ao carregar usuários",
        description: error.message,
        variant: "destructive",
      });
      setRows([]);
    } else {
      setRows((data ?? []) as AdminRow[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async () => {
    const email = newEmail.trim();
    if (!email || newPassword.length < 6) {
      toast({
        title: "Dados inválidos",
        description: "Informe e-mail e senha com no mínimo 6 caracteres.",
        variant: "destructive",
      });
      return;
    }
    setSaving(true);

    // 1) Marca o e-mail como "pendente para virar admin" ANTES do signUp.
    //    O trigger no banco vai promover automaticamente quando o usuário
    //    for criado/confirmado em auth.users.
    const { error: pendingErr } = await (supabase as any)
      .from("pending_admin_emails")
      .upsert({ email }, { onConflict: "email" });

    if (pendingErr) {
      setSaving(false);
      toast({
        title: "Erro ao preparar promoção a admin",
        description: pendingErr.message,
        variant: "destructive",
      });
      return;
    }

    // 2) Guarda a sessão atual pra restaurar depois
    const { data: currentSession } = await supabase.auth.getSession();

    // 3) Cria o usuário
    const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
      email,
      password: newPassword,
      options: { emailRedirectTo: `${window.location.origin}/admin` },
    });

    // 4) Restaura sessão do admin atual
    if (currentSession.session) {
      await supabase.auth.setSession({
        access_token: currentSession.session.access_token,
        refresh_token: currentSession.session.refresh_token,
      });
    }

    setSaving(false);

    if (signUpErr) {
      // Limpa pendente se falhou
      await (supabase as any).from("pending_admin_emails").delete().eq("email", email);
      toast({
        title: "Erro ao criar usuário",
        description: signUpErr.message,
        variant: "destructive",
      });
      return;
    }

    logAdminAction({ action: "create", entity: "admin_user", entity_id: signUpData?.user?.id ?? null, description: `Novo admin criado: ${email} (${newLevel})` });

    // Tenta gravar o nível assim que o trigger criar a linha em user_roles.
    if (signUpData?.user?.id) {
      for (let i = 0; i < 5; i++) {
        const { data: updated } = await (supabase as any)
          .from("user_roles")
          .update({ admin_level: newLevel })
          .eq("user_id", signUpData.user.id)
          .eq("role", "admin")
          .select("id");
        if (updated && updated.length > 0) break;
        await new Promise((r) => setTimeout(r, 400));
      }
    }

    toast({
      title: "Admin criado",
      description: "Usuário já pode acessar o painel admin com o e-mail e senha cadastrados.",
    });
    setCreateOpen(false);
    setNewEmail("");
    setNewPassword("");
    setNewLevel("vendedor");
    load();
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    const { error } = await (supabase as any)
      .from("user_roles")
      .delete()
      .eq("id", deleting.id);
    setSaving(false);
    if (error) {
      toast({
        title: "Erro ao remover",
        description: error.message,
        variant: "destructive",
      });
      return;
    }
    logAdminAction({ action: "delete", entity: "admin_user", entity_id: deleting.id, description: `Acesso admin removido: ${deleting.email ?? deleting.user_id}` });
    toast({
      title: "Acesso de admin removido",
      description: "A conta de login continua existindo, mas sem acesso ao painel.",
    });
    setDeleting(null);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Usuários Administradores</h1>
          <p className="text-sm text-muted-foreground">
            Gerencie quem pode acessar o painel admin.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> Novo Admin
        </Button>
      </div>

      <div className="rounded-md border bg-card">
        {loading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>E-mail</TableHead>
                <TableHead className="w-40">Nível</TableHead>
                <TableHead>Criado em</TableHead>
                <TableHead className="w-32 text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                    Nenhum administrador encontrado.
                    <br />
                    <span className="text-xs">
                      Rode <code>migration/admin_users_email.sql</code> no SQL
                      Editor do Supabase para ativar a listagem.
                    </span>
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((r) => {
                  const isSelf = r.user_id === selfId;
                  const lvl = (r.admin_level ?? "master") as AdminLevel;
                  return (
                    <TableRow key={r.id}>
                      <TableCell>
                        {r.email ?? <span className="text-muted-foreground italic">sem e-mail</span>}
                        {isSelf && (
                          <span className="ml-2 text-xs text-muted-foreground">(você)</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Select value={lvl} onValueChange={(v) => updateLevel(r, v as AdminLevel)}>
                          <SelectTrigger className="h-8 capitalize">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {ADMIN_LEVELS.map((l) => (
                              <SelectItem key={l} value={l} className="capitalize">{l}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        {new Date(r.created_at).toLocaleDateString("pt-BR")}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="icon"
                          variant="ghost"
                          disabled={isSelf}
                          onClick={() => setDeleting(r)}
                          title={isSelf ? "Você não pode remover a si mesmo" : "Remover acesso admin"}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        Para alterar a própria senha, o admin pode usar a opção "Esqueci minha
        senha" na tela de login.
      </p>

      {/* Criar */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Novo Usuário Admin</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-email">E-mail</Label>
              <Input
                id="new-email"
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="usuario@exemplo.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-password">Senha (mín. 6 caracteres)</Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-level">Nível de acesso</Label>
              <Select value={newLevel} onValueChange={(v) => setNewLevel(v as AdminLevel)}>
                <SelectTrigger id="new-level" className="capitalize">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ADMIN_LEVELS.map((l) => (
                    <SelectItem key={l} value={l} className="capitalize">{l}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Configure as abas de cada nível em <b>Permissões</b>.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleCreate} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Criar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Remover */}
      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover acesso admin?</AlertDialogTitle>
            <AlertDialogDescription>
              <b>{deleting?.email ?? "Este usuário"}</b> perderá o acesso ao
              painel admin. A conta de login continuará existindo.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={saving}>
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
