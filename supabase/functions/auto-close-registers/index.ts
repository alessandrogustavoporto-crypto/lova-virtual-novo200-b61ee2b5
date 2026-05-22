import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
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

function computeTotals(
  orders: { total: number; payment_method: string | null; status: string }[],
  opening: number,
  withdrawals = 0,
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

const todayISOInTZ = () => {
  // Brasília (UTC-3) — fecha caixa quando vira o dia no Brasil
  const now = new Date();
  const local = new Date(now.getTime() - 3 * 60 * 60 * 1000);
  return local.toISOString().slice(0, 10);
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const today = todayISOInTZ();
    const { data: openRegs, error } = await supabase
      .from("cash_registers")
      .select("*")
      .is("closed_at", null)
      .lt("business_date", today);

    if (error) throw error;

    const closed: string[] = [];
    for (const r of openRegs || []) {
      const start = `${r.business_date}T00:00:00`;
      const end = `${r.business_date}T23:59:59.999`;
      const [{ data: ords }, { data: wds }] = await Promise.all([
        supabase.from("orders").select("total, payment_method, status").gte("created_at", start).lte("created_at", end),
        supabase.from("cash_withdrawals").select("amount").eq("register_id", r.id),
      ]);
      const totalWd = (wds || []).reduce((s: number, w: any) => s + Number(w.amount || 0), 0);
      const totals = computeTotals((ords as any) || [], Number(r.opening_amount || 0), totalWd);

      await supabase
        .from("cash_registers")
        .update({
          closed_at: new Date().toISOString(),
          closing_amount: totals.cashExpected,
          auto_closed: true,
          totals,
          closed_by_email: "sistema (auto)",
        })
        .eq("id", r.id);

      // Propaga saldo para o próximo dia se existir e ainda aberto
      const dt = new Date(r.business_date + "T12:00:00");
      dt.setDate(dt.getDate() + 1);
      const nextDate = dt.toISOString().slice(0, 10);
      const { data: nextReg } = await supabase
        .from("cash_registers").select("*").eq("business_date", nextDate).maybeSingle();
      if (nextReg && !nextReg.closed_at) {
        await supabase
          .from("cash_registers")
          .update({ opening_amount: totals.cashExpected })
          .eq("id", nextReg.id);
      }
      closed.push(r.id);
    }

    return new Response(JSON.stringify({ closed_count: closed.length, ids: closed }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
