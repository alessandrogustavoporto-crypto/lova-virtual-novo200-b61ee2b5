import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Printer, LockOpen, Lock, RefreshCw, Wallet, Minus, Trash2, Plus } from "lucide-react";
import { toast } from "sonner";
import { logAdminAction } from "@/lib/adminLog";

const BRL = (v: number | null | undefined) =>
  Number(v ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const todayISO = () => {
  const d = new Date();
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tz).toISOString().slice(0, 10);
};

const prevDateISO = (d: string) => {
  const dt = new Date(d + "T12:00:00");
  dt.setDate(dt.getDate() - 1);
  return dt.toISOString().slice(0, 10);
};

type Register = {
  id: string;
  business_date: string;
  opening_amount: number;
  closing_amount: number | null;
  opened_at: string;
  closed_at: string | null;
  opened_by_email: string | null;
  closed_by_email: string | null;
  notes: string | null;
  auto_closed: boolean;
  totals: any;
};

type Withdrawal = {
  id: string;
  register_id: string;
  business_date: string;
  amount: number;
  notes: string | null;
  created_by_email: string | null;
  created_at: string;
};

type Order = {
  id: string;
  customer_name: string;
  total: number;
  discount: number | null;
  payment_method: string | null;
  status: string;
  created_at: string;
  source: string | null;
};

const PAYMENT_LABELS: Record<string, string> = {
  dinheiro: "Dinheiro",
  cartao_credito: "Cartão de Crédito",
  credito: "Cartão de Crédito",
  cartao_debito: "Cartão de Débito",
  debito: "Cartão de Débito",
  pix: "Pix",
  boleto: "Boleto",
  outros: "Outros",
};

const normalizePM = (pm: string | null | undefined) => {
  const k = (pm || "outros").toLowerCase().trim().replace(/\s|-/g, "_");
  if (k.includes("credito") || k.includes("crédito")) return "cartao_credito";
  if (k.includes("debito") || k.includes("débito")) return "cartao_debito";
  if (k.includes("dinheiro") || k === "cash") return "dinheiro";
  if (k.includes("pix")) return "pix";
  if (k.includes("boleto")) return "boleto";
  return "outros";
};

export default function AdminCaixa() {
  const [date, setDate] = useState<string>(todayISO());
  const [register, setRegister] = useState<Register | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [loading, setLoading] = useState(false);
  const [openingAmount, setOpeningAmount] = useState("0");
  const [closingAmount, setClosingAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [prevDayCash, setPrevDayCash] = useState<number | null>(null);

  // Modal de retirada
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawNotes, setWithdrawNotes] = useState("");
  const [savingWithdraw, setSavingWithdraw] = useState(false);

  const fetchWithdrawalsByRegister = useCallback(async (registerId: string): Promise<Withdrawal[]> => {
    const { data, error } = await (supabase as any)
      .from("cash_withdrawals")
      .select("*")
      .eq("register_id", registerId)
      .order("created_at", { ascending: true });

    if (error) {
      console.warn("Falha ao buscar retiradas do caixa", error);
      return [];
    }

    return (data as Withdrawal[]) || [];
  }, []);

  // Calcula caixa esperado em dinheiro do dia anterior (para sugerir abertura)
  const computePrevDayCash = useCallback(async (d: string): Promise<number | null> => {
    const prev = prevDateISO(d);
    const { data: prevReg } = await (supabase as any)
      .from("cash_registers").select("*").eq("business_date", prev).maybeSingle();
    // Se já tem closing_amount registrado, usar ele
    if (prevReg?.closing_amount != null) return Number(prevReg.closing_amount);
    // Senão calcular esperado
    const start = `${prev}T00:00:00`;
    const end = `${prev}T23:59:59.999`;
    const { data: ords } = await supabase
      .from("orders")
      .select("total, payment_method, status")
      .gte("created_at", start)
      .lte("created_at", end);
    const wds = prevReg?.id ? await fetchWithdrawalsByRegister(prevReg.id) : [];
    if (!prevReg && (!ords || ords.length === 0)) return null;
    const totals = computeTotals((ords as any) || [], Number(prevReg?.opening_amount || 0), wds.reduce((s, w) => s + Number(w.amount || 0), 0));
    return totals.cashExpected;
  }, [fetchWithdrawalsByRegister]);

  const fetchData = useCallback(async (d: string) => {
    setLoading(true);
    const start = `${d}T00:00:00`;
    const end = `${d}T23:59:59.999`;

    const [regRes, ordRes] = await Promise.all([
      (supabase as any).from("cash_registers").select("*").eq("business_date", d).maybeSingle(),
      supabase
        .from("orders")
        .select("id, customer_name, total, discount, payment_method, status, created_at, source")
        .gte("created_at", start)
        .lte("created_at", end)
        .order("created_at", { ascending: true }),
    ]);

    const reg = regRes.data || null;
    setRegister(reg);
    setOrders((ordRes.data as any) || []);

    const prevCash = await computePrevDayCash(d);
    setPrevDayCash(prevCash);

    if (reg) {
      const wds = await fetchWithdrawalsByRegister(reg.id);
      setWithdrawals(wds);
      setOpeningAmount(String(reg.opening_amount ?? 0));
      setClosingAmount(reg.closing_amount != null ? String(reg.closing_amount) : "");
      setNotes(reg.notes || "");
    } else {
      setWithdrawals([]);
      setOpeningAmount(prevCash != null ? String(prevCash) : "0");
      setClosingAmount("");
      setNotes("");
    }
    setLoading(false);
  }, [computePrevDayCash, fetchWithdrawalsByRegister]);

  // Auto fechamento de caixas anteriores em aberto
  const autoCloseOldRegisters = useCallback(async () => {
    const today = todayISO();
    const { data } = await (supabase as any)
      .from("cash_registers")
      .select("*")
      .is("closed_at", null)
      .lt("business_date", today);
    if (!data || data.length === 0) return;
    for (const r of data) {
      const start = `${r.business_date}T00:00:00`;
      const end = `${r.business_date}T23:59:59.999`;
      const [{ data: ords }, { data: wds }] = await Promise.all([
        supabase.from("orders").select("total, payment_method, status").gte("created_at", start).lte("created_at", end),
        (supabase as any).from("cash_withdrawals").select("amount").eq("register_id", r.id),
      ]);
      const totalWd = (wds || []).reduce((s: number, w: any) => s + Number(w.amount || 0), 0);
      const totals = computeTotals((ords as any) || [], Number(r.opening_amount || 0), totalWd);
      await (supabase as any)
        .from("cash_registers")
        .update({
          closed_at: new Date().toISOString(),
          closing_amount: totals.cashExpected,
          auto_closed: true,
          totals,
          closed_by_email: "sistema (auto)",
        })
        .eq("id", r.id);

      // Propaga o saldo em dinheiro para o caixa do dia seguinte (se já existir e ainda não fechado)
      const nextDate = (() => {
        const dt = new Date(r.business_date + "T12:00:00");
        dt.setDate(dt.getDate() + 1);
        return dt.toISOString().slice(0, 10);
      })();
      const { data: nextReg } = await (supabase as any)
        .from("cash_registers").select("*").eq("business_date", nextDate).maybeSingle();
      if (nextReg && !nextReg.closed_at) {
        await (supabase as any)
          .from("cash_registers")
          .update({ opening_amount: totals.cashExpected })
          .eq("id", nextReg.id);
      }
    }
  }, []);

  useEffect(() => {
    autoCloseOldRegisters().then(() => fetchData(date));
  }, [autoCloseOldRegisters, fetchData, date]);

  const validOrders = useMemo(
    () => orders.filter((o) => o.status !== "cancelado"),
    [orders]
  );

  const totalWithdrawals = useMemo(
    () => withdrawals.reduce((s, w) => s + Number(w.amount || 0), 0),
    [withdrawals]
  );

  const totals = useMemo(
    () => computeTotals(validOrders, Number(openingAmount || 0), totalWithdrawals),
    [validOrders, openingAmount, totalWithdrawals]
  );

  const getOpeningShortfall = (
    opening = Number(openingAmount || 0),
    withdrawalsTotal = totalWithdrawals,
    previousCash = prevDayCash,
  ) => {
    if (previousCash == null) return null;
    const minOpening = Math.max(0, previousCash - withdrawalsTotal);
    const diff = minOpening - opening;
    return diff > 0.009
      ? { previousClosing: previousCash, withdrawalsTotal, minOpening, diff }
      : null;
  };

  const isToday = date === todayISO();
  const isOpen = !!register && !register.closed_at;
  const isClosed = !!register && !!register.closed_at;

  const handleOpen = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const latestPrevDayCash = await computePrevDayCash(date);
    const userOpening = Number(openingAmount || 0);
    let resolvedOpeningAmount = userOpening;
    let withdrawalDiff = 0;

    if (latestPrevDayCash != null) {
      const diff = latestPrevDayCash - userOpening;
      if (diff > 0.009) {
        // Valor de abertura menor que fechamento anterior — exige retirada para justificar
        const ok = confirm(
          `Atenção: o troco informado (${BRL(userOpening)}) é menor que o fechamento do dia anterior (${BRL(latestPrevDayCash)}).\n\n` +
          `Diferença: ${BRL(diff)}.\n\n` +
          `Deseja registrar essa diferença como uma RETIRADA de caixa para justificar a redução?\n\n` +
          `• OK = registra a retirada e abre o caixa com ${BRL(userOpening)}\n` +
          `• Cancelar = não abre o caixa`
        );
        if (!ok) {
          toast.error("Abertura cancelada. Informe um troco igual ou maior que o fechamento anterior, ou registre uma retirada.");
          return;
        }
        withdrawalDiff = diff;
        resolvedOpeningAmount = userOpening;
      } else if (diff < -0.009) {
        // Usuário quer abrir com mais que o saldo anterior (sobra) - apenas informar
        const ok = confirm(
          `O troco informado (${BRL(userOpening)}) é maior que o fechamento do dia anterior (${BRL(latestPrevDayCash)}).\n\n` +
          `Diferença: ${BRL(Math.abs(diff))} a mais. Deseja continuar?`
        );
        if (!ok) return;
        resolvedOpeningAmount = userOpening;
      } else {
        resolvedOpeningAmount = latestPrevDayCash;
      }
    }

    const payload = {
      business_date: date,
      opening_amount: resolvedOpeningAmount,
      opened_by_email: user?.email || "desconhecido",
      opened_at: new Date().toISOString(),
      notes: notes || null,
    };
    const { data: inserted, error } = await (supabase as any)
      .from("cash_registers").insert(payload).select().single();
    if (error) {
      toast.error("Erro ao abrir caixa: " + error.message);
      return;
    }

    if (withdrawalDiff > 0 && inserted?.id) {
      const { error: wErr } = await (supabase as any).from("cash_withdrawals").insert({
        register_id: inserted.id,
        business_date: date,
        amount: withdrawalDiff,
        notes: `Retirada na abertura (diferença em relação ao fechamento anterior de ${BRL(latestPrevDayCash || 0)})`,
        created_by_email: user?.email || "desconhecido",
      });
      if (wErr) {
        await (supabase as any).from("cash_registers").delete().eq("id", inserted.id);
        toast.error("Caixa não foi aberto: falhou ao registrar a retirada obrigatória. " + wErr.message);
        return;
      }
    }

    setOpeningAmount(String(resolvedOpeningAmount));
    setPrevDayCash(latestPrevDayCash);
    await logAdminAction({ action: "open", entity: "caixa", description: `Abertura caixa ${date} - ${BRL(payload.opening_amount)}${withdrawalDiff > 0 ? ` (retirada inicial ${BRL(withdrawalDiff)})` : ""}` });
    toast.success(
      withdrawalDiff > 0
        ? `Caixa aberto com ${BRL(resolvedOpeningAmount)}. Retirada de ${BRL(withdrawalDiff)} registrada.`
        : latestPrevDayCash != null
          ? `Caixa aberto com saldo anterior de ${BRL(resolvedOpeningAmount)}`
          : "Caixa aberto!"
    );
    fetchData(date);
  };

  const handleClose = async () => {
    if (!register) return;
    const latestPrevDayCash = await computePrevDayCash(date);
    setPrevDayCash(latestPrevDayCash);
    const latestWithdrawals = await fetchWithdrawalsByRegister(register.id);
    const latestTotalWithdrawals = latestWithdrawals.reduce((s, w) => s + Number(w.amount || 0), 0);
    const openingShortfall = getOpeningShortfall(
      Number(register.opening_amount || openingAmount || 0),
      latestTotalWithdrawals,
      latestPrevDayCash,
    );
    if (openingShortfall) {
      toast.error(
        `Não é possível fechar: o troco inicial está ${BRL(openingShortfall.diff)} abaixo do permitido sem retirada registrada.`
      );
      alert(
        `Erro no caixa: o troco inicial (${BRL(Number(register.opening_amount || openingAmount || 0))}) é menor que o saldo comprovado.\n\n` +
        `Fechamento anterior: ${BRL(openingShortfall.previousClosing)}\n` +
        `Retiradas registradas: ${BRL(openingShortfall.withdrawalsTotal)}\n` +
        `Mínimo permitido para abrir: ${BRL(openingShortfall.minOpening)}\n` +
        `Diferença sem comprovação: ${BRL(openingShortfall.diff)}\n\n` +
        `Registre uma retirada ou ajuste o troco inicial antes de fechar.`
      );
      return;
    }
    const closing = closingAmount === "" ? totals.cashExpected : Number(closingAmount);
    const diff = closing - totals.cashExpected;
    let registerAsWithdrawal = false;
    if (Math.abs(diff) >= 0.01) {
      if (diff < 0) {
        const ok = confirm(
          `Erro no fechamento: o valor informado (${BRL(closing)}) é menor que o esperado em caixa (${BRL(totals.cashExpected)}).\n\n` +
          `Falta: ${BRL(Math.abs(diff))}.\n\n` +
          `Para fechar, essa falta precisa ser registrada como retirada.\n\n` +
          `• OK = registra retirada e fecha\n` +
          `• Cancelar = não fecha o caixa`
        );
        if (!ok) {
          toast.error("Fechamento cancelado. Registre a retirada ou informe o valor correto.");
          return;
        }
        registerAsWithdrawal = true;
      } else {
        const ok = confirm(
          `Atenção: o valor informado (${BRL(closing)}) é maior que o esperado em caixa (${BRL(totals.cashExpected)}).\n\n` +
          `Sobra: ${BRL(diff)}. Deseja fechar mesmo assim?`
        );
        if (!ok) return;
      }
    }
    const { data: { user } } = await supabase.auth.getUser();

    // Se confirmado, lança a falta como retirada antes de fechar
    if (registerAsWithdrawal) {
      const { error: wErr } = await (supabase as any).from("cash_withdrawals").insert({
        register_id: register.id,
        business_date: register.business_date,
        amount: Math.abs(diff),
        notes: "Diferença de fechamento (falta)",
        created_by_email: user?.email || "desconhecido",
      });
      if (wErr) { toast.error("Erro ao registrar retirada: " + wErr.message); return; }
    }

    // Recalcula totals considerando a retirada adicional
    const finalTotals = registerAsWithdrawal
      ? { ...totals, withdrawals: (totals.withdrawals || 0) + Math.abs(diff), cashExpected: totals.cashExpected + diff }
      : totals;

    const { error } = await (supabase as any)
      .from("cash_registers")
      .update({
        closed_at: new Date().toISOString(),
        closing_amount: closing,
        closed_by_email: user?.email || "desconhecido",
        notes: notes || null,
        totals: finalTotals,
      })
      .eq("id", register.id);
    if (error) {
      toast.error("Erro ao fechar caixa: " + error.message);
      return;
    }
    await logAdminAction({ action: "close", entity: "caixa", description: `Fechamento caixa ${date} - ${BRL(closing)} (esperado ${BRL(totals.cashExpected)}, dif ${BRL(diff)})${registerAsWithdrawal ? " — falta lançada como retirada" : ""}` });
    toast.success(
      Math.abs(diff) < 0.01
        ? "Caixa fechado — valores conferem!"
        : registerAsWithdrawal
          ? `Caixa fechado. Falta de ${BRL(Math.abs(diff))} lançada como retirada.`
          : `Caixa fechado com diferença de ${BRL(Math.abs(diff))}`
    );
    fetchData(date);
  };

  const handleReopen = async () => {
    if (!register) return;
    const openingShortfall = getOpeningShortfall(Number(register.opening_amount || openingAmount || 0));
    if (openingShortfall) {
      const ok = confirm(
        `Este caixa está com erro de valor.\n\n` +
        `Troco inicial: ${BRL(Number(register.opening_amount || openingAmount || 0))}\n` +
        `Fechamento anterior: ${BRL(openingShortfall.previousClosing)}\n` +
        `Retiradas registradas: ${BRL(openingShortfall.withdrawalsTotal)}\n` +
        `Diferença sem comprovação: ${BRL(openingShortfall.diff)}\n\n` +
        `Ao reabrir, corrija o troco inicial ou registre a retirada antes de fechar novamente. Deseja reabrir para corrigir?`
      );
      if (!ok) return;
    }
    const { error } = await (supabase as any)
      .from("cash_registers")
      .update({ closed_at: null, closing_amount: null, closed_by_email: null, auto_closed: false })
      .eq("id", register.id);
    if (error) { toast.error(error.message); return; }
    await logAdminAction({ action: "reopen", entity: "caixa", description: `Reabertura caixa ${date}` });
    toast.success("Caixa reaberto");
    fetchData(date);
  };

  const handleAddWithdrawal = async () => {
    if (!register) { toast.error("Abra o caixa antes de fazer retiradas."); return; }
    const amt = Number(withdrawAmount);
    if (!amt || amt <= 0) { toast.error("Valor inválido."); return; }
    setSavingWithdraw(true);
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await (supabase as any).from("cash_withdrawals").insert({
      register_id: register.id,
      business_date: register.business_date,
      amount: amt,
      notes: withdrawNotes || null,
      created_by_email: user?.email || "desconhecido",
    });
    setSavingWithdraw(false);
    if (error) { toast.error("Erro ao registrar retirada: " + error.message); return; }
    await logAdminAction({ action: "withdraw", entity: "caixa", description: `Retirada ${BRL(amt)} - ${withdrawNotes || "sem observação"}` });
    toast.success("Retirada registrada!");
    setWithdrawOpen(false);
    setWithdrawAmount("");
    setWithdrawNotes("");
    fetchData(date);
  };

  const handleDeleteWithdrawal = async (id: string, amount: number) => {
    if (!confirm("Excluir esta retirada?")) return;
    const { error } = await (supabase as any).from("cash_withdrawals").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    await logAdminAction({ action: "delete", entity: "caixa", description: `Retirada removida ${BRL(amount)}` });
    toast.success("Retirada excluída");
    fetchData(date);
  };

  const handlePrint = () => window.print();

  return (
    <div className="space-y-6 print:space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><Wallet className="h-6 w-6" /> Controle de Caixa</h1>
          <p className="text-sm text-muted-foreground">Abra e feche o caixa diário, registre retiradas e acompanhe entradas por forma de pagamento.</p>
        </div>
        <div className="flex items-end gap-2">
          <div>
            <Label htmlFor="data">Data</Label>
            <Input id="data" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-44" />
          </div>
          <Button variant="outline" size="icon" onClick={() => fetchData(date)} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
          <Button variant="outline" onClick={handlePrint}><Printer className="h-4 w-4 mr-2" />Imprimir</Button>
        </div>
      </div>

      {/* Status do caixa */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-lg">Caixa de {new Date(date + "T12:00:00").toLocaleDateString("pt-BR")}</CardTitle>
            <div className="mt-1 flex items-center gap-2 text-sm">
              {!register && <Badge variant="outline">Não aberto</Badge>}
              {isOpen && <Badge className="bg-green-600">Aberto</Badge>}
              {isClosed && <Badge variant="secondary">Fechado{register?.auto_closed ? " (auto)" : ""}</Badge>}
              {register?.opened_by_email && <span className="text-muted-foreground">Aberto por {register.opened_by_email}</span>}
              {register?.closed_by_email && <span className="text-muted-foreground">• Fechado por {register.closed_by_email}</span>}
            </div>
          </div>
          <div className="flex gap-2 print:hidden">
            {!register && (
              <Button onClick={handleOpen}><LockOpen className="h-4 w-4 mr-2" />Abrir Caixa</Button>
            )}
            {isOpen && (
              <>
                <Button onClick={() => setWithdrawOpen(true)} variant="outline"><Minus className="h-4 w-4 mr-2" />Retirada</Button>
                <Button onClick={handleClose} variant="default"><Lock className="h-4 w-4 mr-2" />Fechar Caixa</Button>
              </>
            )}
            {isClosed && (
              <Button onClick={handleReopen} variant="outline"><LockOpen className="h-4 w-4 mr-2" />Reabrir</Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <div>
            <Label>Troco inicial (R$)</Label>
            <Input
              type="number" step="0.01" min="0"
              value={openingAmount}
              onChange={(e) => setOpeningAmount(e.target.value)}
              onBlur={async () => {
                if (!(isOpen && register)) return;
                const newOpening = Number(openingAmount || 0);
                const currentOpening = Number(register.opening_amount || 0);
                if (newOpening === currentOpening) return;

                let withdrawalDiff = 0;
                if (prevDayCash != null) {
                  // Saldo já justificado por retiradas existentes
                  const minAllowed = prevDayCash - totalWithdrawals;
                  if (newOpening < minAllowed - 0.009) {
                    const diff = minAllowed - newOpening;
                    const ok = confirm(
                      `O troco informado (${BRL(newOpening)}) é menor que o saldo justificado ` +
                      `(fechamento anterior ${BRL(prevDayCash)} - retiradas ${BRL(totalWithdrawals)} = ${BRL(minAllowed)}).\n\n` +
                      `Diferença não justificada: ${BRL(diff)}.\n\n` +
                      `Deseja registrar essa diferença como uma RETIRADA de caixa?\n\n` +
                      `• OK = registra a retirada e atualiza o troco\n` +
                      `• Cancelar = mantém o valor anterior (${BRL(currentOpening)})`
                    );
                    if (!ok) {
                      setOpeningAmount(String(currentOpening));
                      return;
                    }
                    withdrawalDiff = diff;
                  }
                }

                const { error } = await (supabase as any)
                  .from("cash_registers")
                  .update({ opening_amount: newOpening })
                  .eq("id", register.id);
                if (error) { toast.error(error.message); return; }

                if (withdrawalDiff > 0) {
                  const { data: { user } } = await supabase.auth.getUser();
                  const { error: wErr } = await (supabase as any).from("cash_withdrawals").insert({
                    register_id: register.id,
                    business_date: register.business_date,
                    amount: withdrawalDiff,
                    notes: `Retirada para justificar troco menor que fechamento anterior (${BRL(prevDayCash || 0)})`,
                    created_by_email: user?.email || "desconhecido",
                  });
                  if (wErr) { toast.error("Troco atualizado, mas falhou retirada: " + wErr.message); return; }
                  toast.success(`Troco atualizado. Retirada de ${BRL(withdrawalDiff)} registrada.`);
                } else {
                  toast.success("Troco inicial atualizado");
                }
                fetchData(date);
              }}
              disabled={isClosed}
            />
            {!register && (
              <p className="text-xs text-muted-foreground mt-1">
                {prevDayCash != null
                  ? `Será aberto com o fechamento do dia anterior: ${BRL(prevDayCash)}.`
                  : "Sem fechamento anterior encontrado; informe o troco inicial."}
              </p>
            )}
            {isOpen && prevDayCash != null && Number(openingAmount || 0) !== prevDayCash && (
              <div className="mt-2 flex items-center justify-between gap-2 rounded-md border border-amber-300 bg-amber-50 px-2 py-1.5 text-xs text-amber-900">
                <span>Fechamento do dia anterior: <strong>{BRL(prevDayCash)}</strong></span>
                <Button
                  size="sm" variant="outline" className="h-7"
                  onClick={async () => {
                    if (!register) return;
                    const { error } = await (supabase as any)
                      .from("cash_registers")
                      .update({ opening_amount: prevDayCash })
                      .eq("id", register.id);
                    if (error) { toast.error(error.message); return; }
                    toast.success("Troco inicial sincronizado");
                    fetchData(date);
                  }}
                >Usar este valor</Button>
              </div>
            )}
          </div>
          <div>
            <Label>Valor de fechamento (R$)</Label>
            <Input
              type="number" step="0.01" min="0"
              value={closingAmount}
              placeholder={BRL(totals.cashExpected)}
              onChange={(e) => setClosingAmount(e.target.value)}
              disabled={!isOpen}
            />
          </div>
          <div>
            <Label>Observações</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} disabled={isClosed} />
          </div>
        </CardContent>
      </Card>

      {/* Totais por forma de pagamento */}
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label="Dinheiro" value={totals.byMethod.dinheiro} highlight />
        <SummaryCard label="Cartão Crédito" value={totals.byMethod.cartao_credito} />
        <SummaryCard label="Cartão Débito" value={totals.byMethod.cartao_debito} />
        <SummaryCard label="Pix" value={totals.byMethod.pix} />
      </div>

      <div className="grid gap-3 md:grid-cols-5">
        <SummaryCard label="Troco inicial" value={Number(openingAmount || 0)} muted />
        <SummaryCard label="Total de vendas" value={totals.totalSales} muted />
        <SummaryCard label="Retiradas" value={totalWithdrawals} muted />
        <SummaryCard label="Esperado em caixa (dinheiro)" value={totals.cashExpected} highlight />
        <SummaryCard
          label="Diferença"
          value={isClosed && register?.closing_amount != null ? Number(register.closing_amount) - totals.cashExpected : 0}
          muted
        />
      </div>

      {/* Retiradas */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">Retiradas ({withdrawals.length}) — {BRL(totalWithdrawals)}</CardTitle>
          {isOpen && (
            <Button size="sm" onClick={() => setWithdrawOpen(true)} className="print:hidden">
              <Plus className="h-4 w-4 mr-2" />Nova retirada
            </Button>
          )}
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Hora</TableHead>
                <TableHead>Responsável</TableHead>
                <TableHead>Observação</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead className="w-12 print:hidden"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {withdrawals.length === 0 && (
                <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-6">Sem retiradas registradas.</TableCell></TableRow>
              )}
              {withdrawals.map((w) => (
                <TableRow key={w.id}>
                  <TableCell>{new Date(w.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</TableCell>
                  <TableCell>{w.created_by_email || "—"}</TableCell>
                  <TableCell>{w.notes || "—"}</TableCell>
                  <TableCell className="text-right font-medium text-destructive">- {BRL(w.amount)}</TableCell>
                  <TableCell className="print:hidden">
                    {isOpen && (
                      <Button size="icon" variant="ghost" onClick={() => handleDeleteWithdrawal(w.id, w.amount)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Pedidos do dia */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Pedidos do dia ({validOrders.length})</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Hora</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Origem</TableHead>
                <TableHead>Pagamento</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {validOrders.length === 0 && (
                <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-6">Sem pedidos nesta data.</TableCell></TableRow>
              )}
              {validOrders.map((o) => (
                <TableRow key={o.id}>
                  <TableCell>{new Date(o.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</TableCell>
                  <TableCell className="font-medium">{o.customer_name}</TableCell>
                  <TableCell><Badge variant="outline">{o.source || "loja"}</Badge></TableCell>
                  <TableCell>{PAYMENT_LABELS[normalizePM(o.payment_method)] || "—"}</TableCell>
                  <TableCell><Badge variant="secondary">{o.status}</Badge></TableCell>
                  <TableCell className="text-right">{BRL(o.total)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Modal de retirada */}
      <Dialog open={withdrawOpen} onOpenChange={setWithdrawOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova retirada de caixa</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Valor (R$)</Label>
              <Input
                type="number" step="0.01" min="0.01" autoFocus
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                placeholder="0,00"
              />
            </div>
            <div>
              <Label>Observação</Label>
              <Textarea
                value={withdrawNotes}
                onChange={(e) => setWithdrawNotes(e.target.value)}
                placeholder="Ex.: pagamento de fornecedor, troco para banco, etc."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setWithdrawOpen(false)}>Cancelar</Button>
            <Button onClick={handleAddWithdrawal} disabled={savingWithdraw}>
              {savingWithdraw ? "Salvando..." : "Registrar retirada"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SummaryCard({ label, value, highlight, muted }: { label: string; value: number; highlight?: boolean; muted?: boolean }) {
  return (
    <Card className={highlight ? "border-primary/50" : ""}>
      <CardContent className="p-4">
        <div className={`text-xs uppercase tracking-wide ${muted ? "text-muted-foreground" : "text-muted-foreground"}`}>{label}</div>
        <div className={`mt-1 text-2xl font-bold ${highlight ? "text-primary" : ""}`}>{BRL(value)}</div>
      </CardContent>
    </Card>
  );
}

function computeTotals(
  orders: { total: number; payment_method: string | null; status: string }[],
  opening: number,
  withdrawals: number = 0,
) {
  const byMethod: Record<string, number> = {
    dinheiro: 0, cartao_credito: 0, cartao_debito: 0, pix: 0, boleto: 0, outros: 0,
  };
  let totalSales = 0;
  for (const o of orders) {
    if (o.status === "cancelado") continue;
    const k = normalizePM(o.payment_method);
    byMethod[k] = (byMethod[k] || 0) + Number(o.total || 0);
    totalSales += Number(o.total || 0);
  }
  const cashExpected = opening + byMethod.dinheiro - withdrawals;
  return { byMethod, totalSales, cashExpected, withdrawals };
}
