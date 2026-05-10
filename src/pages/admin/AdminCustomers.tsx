import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Pencil, Lock, Unlock, Search, Plus } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { logAdminAction } from "@/lib/adminLog";

type Customer = Tables<"customers">;

const PAGE_SIZE = 12;

const AdminCustomers = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [form, setForm] = useState<Partial<Customer>>({});
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newForm, setNewForm] = useState<Partial<Customer>>({});
  const [creatingSaving, setCreatingSaving] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);

  const fetchCep = async (cep: string) => {
    if (cep.length !== 8) return;
    setCepLoading(true);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const data = await res.json();
      if (data?.erro) {
        toast.error("CEP não encontrado");
        return;
      }
      setNewForm((f) => ({
        ...f,
        address_zip: cep,
        address_street: data.logradouro || f.address_street,
        address_neighborhood: data.bairro || (f as any).address_neighborhood,
        address_complement: data.complemento || f.address_complement,
        address_city: data.localidade || f.address_city,
        address_state: (data.uf || f.address_state || "").toUpperCase(),
      }));
    } catch {
      toast.error("Erro ao buscar CEP");
    } finally {
      setCepLoading(false);
    }
  };
  const [typeFilter, setTypeFilter] = useState<"all" | "pf" | "pj">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "blocked">("all");
  const [stateFilter, setStateFilter] = useState<string>("all");

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("customers")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) toast.error("Erro ao carregar clientes");
    setCustomers(data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const openEdit = (c: Customer) => {
    setEditing(c);
    setForm(c);
  };

  const handleSave = async () => {
    if (!editing) return;
    setSaving(true);
    const { error } = await supabase
      .from("customers")
      .update({
        name: form.name,
        email: form.email,
        phone: form.phone,
        cpf_cnpj: form.cpf_cnpj,
        cro: form.cro,
        address_street: form.address_street,
        address_complement: form.address_complement,
        address_neighborhood: (form as any).address_neighborhood,
        address_city: form.address_city,
        address_state: form.address_state,
        address_zip: form.address_zip,
      })
      .eq("id", editing.id);
    setSaving(false);
    if (error) {
      toast.error("Erro ao salvar: " + error.message);
      return;
    }
    logAdminAction({ action: "update", entity: "cliente", entity_id: editing.id, description: `Cliente atualizado: ${form.name ?? editing.name}` });
    toast.success("Cliente atualizado");
    setEditing(null);
    load();
  };

  const toggleBlock = async (c: Customer) => {
    const next = !c.blocked;
    const { error } = await supabase
      .from("customers")
      .update({ blocked: next })
      .eq("id", c.id);
    if (error) {
      toast.error("Erro: " + error.message);
      return;
    }
    logAdminAction({ action: "status_change", entity: "cliente", entity_id: c.id, description: `Cliente "${c.name}" ${next ? "bloqueado" : "desbloqueado"}` });
    toast.success(next ? "Cliente bloqueado" : "Cliente desbloqueado");
    load();
  };

  const filtered = customers.filter((c) => {
    const q = search.toLowerCase().trim();
    if (q) {
      const matches =
        c.name?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q) ||
        c.cpf_cnpj?.toLowerCase().includes(q) ||
        c.address_city?.toLowerCase().includes(q);
      if (!matches) return false;
    }
    if (typeFilter !== "all") {
      const digits = (c.cpf_cnpj ?? "").replace(/\D/g, "");
      const isPj = digits.length === 14;
      if (typeFilter === "pj" && !isPj) return false;
      if (typeFilter === "pf" && digits.length !== 11) return false;
    }
    if (statusFilter === "active" && c.blocked) return false;
    if (statusFilter === "blocked" && !c.blocked) return false;
    if (stateFilter !== "all" && (c.address_state ?? "").toUpperCase() !== stateFilter) return false;
    return true;
  });

  const states = Array.from(
    new Set(
      customers
        .map((c) => (c.address_state ?? "").toUpperCase().trim())
        .filter((s) => s.length === 2),
    ),
  ).sort();

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  // Reset to page 1 when search changes
  useEffect(() => {
    setPage(1);
  }, [search, typeFilter, statusFilter, stateFilter]);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Clientes</h1>
          <p className="text-muted-foreground text-sm">
            Gerencie os clientes cadastrados na loja
          </p>
        </div>
        <Button onClick={() => { setNewForm({}); setCreating(true); }}>
          <Plus className="h-4 w-4" /> Adicionar Cliente
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative max-w-sm flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar cliente..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as typeof typeFilter)}>
          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Tipo" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os tipos</SelectItem>
            <SelectItem value="pf">Pessoa Física</SelectItem>
            <SelectItem value="pj">Pessoa Jurídica</SelectItem>
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}>
          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os status</SelectItem>
            <SelectItem value="active">Ativos</SelectItem>
            <SelectItem value="blocked">Bloqueados</SelectItem>
          </SelectContent>
        </Select>

        <Select value={stateFilter} onValueChange={setStateFilter}>
          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Estado" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os estados</SelectItem>
            {states.map((s) => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-lg border bg-card text-xs">
        <Table>
          <TableHeader>
            <TableRow className="h-8">
              <TableHead className="py-1">Nome</TableHead>
              <TableHead className="py-1">CPF / CNPJ</TableHead>
              <TableHead className="py-1">Email</TableHead>
              <TableHead className="py-1">Cidade</TableHead>
              <TableHead className="py-1">Status</TableHead>
              <TableHead className="py-1 text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                  Carregando...
                </TableCell>
              </TableRow>
            ) : paginated.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                  Nenhum cliente encontrado
                </TableCell>
              </TableRow>
            ) : (
              paginated.map((c) => (
                <TableRow key={c.id} className="h-9">
                  <TableCell className="py-1 font-medium text-xs">{c.name}</TableCell>
                  <TableCell className="py-1">{c.cpf_cnpj || "-"}</TableCell>
                  <TableCell className="py-1">{c.email}</TableCell>
                  <TableCell className="py-1">{c.address_city || "-"}</TableCell>
                  <TableCell className="py-1">
                    {c.blocked ? (
                      <Badge variant="destructive" className="text-[10px] px-1.5 py-0">Bloqueado</Badge>
                    ) : (
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0">Ativo</Badge>
                    )}
                  </TableCell>
                  <TableCell className="py-1 text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => openEdit(c)}
                      title="Editar"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => toggleBlock(c)}
                      title={c.blocked ? "Desbloquear" : "Bloquear"}
                    >
                      {c.blocked ? (
                        <Unlock className="h-3.5 w-3.5 text-green-600" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 text-destructive" />
                      )}
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs">
          <p className="text-muted-foreground">
            Exibindo {(currentPage - 1) * PAGE_SIZE + 1}–
            {Math.min(currentPage * PAGE_SIZE, filtered.length)} de {filtered.length}
          </p>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" className="h-7 px-2" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>
              Anterior
            </Button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <Button
                key={n}
                variant={n === currentPage ? "default" : "outline"}
                size="sm"
                className="h-7 w-7 p-0"
                onClick={() => setPage(n)}
              >
                {n}
              </Button>
            ))}
            <Button variant="outline" size="sm" className="h-7 px-2" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}>
              Próxima
            </Button>
          </div>
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Cliente</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-2">
            <div className="md:col-span-2">
              <Label>Nome / Razão Social</Label>
              <Input
                value={form.name ?? ""}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <Label>Email</Label>
              <Input
                type="email"
                value={form.email ?? ""}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div>
              <Label>Telefone</Label>
              <Input
                value={form.phone ?? ""}
                onChange={(e) =>
                  setForm({ ...form, phone: e.target.value.replace(/\D/g, "") })
                }
              />
            </div>
            <div>
              <Label>CPF / CNPJ</Label>
              <Input
                value={form.cpf_cnpj ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    cpf_cnpj: e.target.value.replace(/\D/g, "").slice(0, 14),
                  })
                }
              />
            </div>
            <div>
              <Label>CRO</Label>
              <Input
                value={form.cro ?? ""}
                onChange={(e) => setForm({ ...form, cro: e.target.value })}
              />
            </div>
            <div className="md:col-span-2">
              <Label>Endereço</Label>
              <Input
                value={form.address_street ?? ""}
                onChange={(e) =>
                  setForm({ ...form, address_street: e.target.value })
                }
              />
            </div>
            <div className="md:col-span-2">
              <Label>Complemento</Label>
              <Input
                value={form.address_complement ?? ""}
                onChange={(e) =>
                  setForm({ ...form, address_complement: e.target.value })
                }
              />
            </div>
            <div>
              <Label>Bairro</Label>
              <Input
                value={(form as any).address_neighborhood ?? ""}
                onChange={(e) =>
                  setForm({ ...(form as any), address_neighborhood: e.target.value })
                }
              />
            </div>
            <div>
              <Label>Cidade</Label>
              <Input
                value={form.address_city ?? ""}
                onChange={(e) =>
                  setForm({ ...form, address_city: e.target.value })
                }
              />
            </div>
            <div>
              <Label>Estado</Label>
              <Input
                value={form.address_state ?? ""}
                maxLength={2}
                onChange={(e) =>
                  setForm({
                    ...form,
                    address_state: e.target.value.replace(/[^a-zA-Z]/g, "").toUpperCase(),
                  })
                }
              />
            </div>
            <div>
              <Label>CEP</Label>
              <Input
                value={form.address_zip ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    address_zip: e.target.value.replace(/\D/g, "").slice(0, 8),
                  })
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Adicionar Cliente</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-2">
            <div className="md:col-span-2">
              <Label>Nome / Razão Social *</Label>
              <Input value={newForm.name ?? ""} onChange={(e) => setNewForm({ ...newForm, name: e.target.value })} />
            </div>
            <div>
              <Label>Email *</Label>
              <Input type="email" value={newForm.email ?? ""} onChange={(e) => setNewForm({ ...newForm, email: e.target.value })} />
            </div>
            <div>
              <Label>Telefone</Label>
              <Input value={newForm.phone ?? ""} onChange={(e) => setNewForm({ ...newForm, phone: e.target.value.replace(/\D/g, "") })} />
            </div>
            <div>
              <Label>CPF / CNPJ</Label>
              <Input value={newForm.cpf_cnpj ?? ""} onChange={(e) => setNewForm({ ...newForm, cpf_cnpj: e.target.value.replace(/\D/g, "").slice(0, 14) })} />
            </div>
            <div>
              <Label>CRO</Label>
              <Input value={newForm.cro ?? ""} onChange={(e) => setNewForm({ ...newForm, cro: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <Label>CEP {cepLoading && <span className="text-xs text-muted-foreground">(buscando...)</span>}</Label>
              <Input
                value={newForm.address_zip ?? ""}
                placeholder="Digite o CEP para preencher endereço"
                onChange={(e) => {
                  const v = e.target.value.replace(/\D/g, "").slice(0, 8);
                  setNewForm({ ...newForm, address_zip: v });
                  if (v.length === 8) fetchCep(v);
                }}
                onBlur={(e) => {
                  const v = e.target.value.replace(/\D/g, "");
                  if (v.length === 8) fetchCep(v);
                }}
              />
            </div>
            <div className="md:col-span-2">
              <Label>Endereço</Label>
              <Input value={newForm.address_street ?? ""} onChange={(e) => setNewForm({ ...newForm, address_street: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <Label>Complemento</Label>
              <Input value={newForm.address_complement ?? ""} onChange={(e) => setNewForm({ ...newForm, address_complement: e.target.value })} />
            </div>
            <div>
              <Label>Bairro</Label>
              <Input value={(newForm as any).address_neighborhood ?? ""} onChange={(e) => setNewForm({ ...(newForm as any), address_neighborhood: e.target.value })} />
            </div>
            <div>
              <Label>Cidade</Label>
              <Input value={newForm.address_city ?? ""} onChange={(e) => setNewForm({ ...newForm, address_city: e.target.value })} />
            </div>
            <div>
              <Label>Estado</Label>
              <Input value={newForm.address_state ?? ""} maxLength={2} onChange={(e) => setNewForm({ ...newForm, address_state: e.target.value.replace(/[^a-zA-Z]/g, "").toUpperCase() })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreating(false)}>Cancelar</Button>
            <Button
              disabled={creatingSaving}
              onClick={async () => {
                if (!newForm.name?.trim() || !newForm.email?.trim()) {
                  toast.error("Nome e email são obrigatórios");
                  return;
                }
                setCreatingSaving(true);
                const { data, error } = await supabase
                  .from("customers")
                  .insert({
                    name: newForm.name!.trim(),
                    email: newForm.email!.trim(),
                    phone: newForm.phone ?? null,
                    cpf_cnpj: newForm.cpf_cnpj ?? null,
                    cro: newForm.cro ?? null,
                    address_street: newForm.address_street ?? null,
                    address_complement: newForm.address_complement ?? null,
                    address_city: newForm.address_city ?? null,
                    address_state: newForm.address_state ?? null,
                    address_zip: newForm.address_zip ?? null,
                    address_neighborhood: (newForm as any).address_neighborhood ?? null,
                  })
                  .select()
                  .single();
                setCreatingSaving(false);
                if (error) {
                  toast.error("Erro ao adicionar: " + error.message);
                  return;
                }
                logAdminAction({ action: "create", entity: "cliente", entity_id: data?.id, description: `Cliente criado: ${data?.name}` });
                toast.success("Cliente adicionado");
                setCreating(false);
                setNewForm({});
                load();
              }}
            >
              {creatingSaving ? "Salvando..." : "Adicionar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminCustomers;
