import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarIcon, ScrollText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;

type AdminLog = {
  id: string;
  user_id: string | null;
  user_email: string;
  action: string;
  entity: string;
  entity_id: string | null;
  description: string | null;
  created_at: string;
};

const actionColors: Record<string, string> = {
  create: "bg-success/20 text-success border-success/40",
  update: "bg-primary/20 text-primary border-primary/40",
  delete: "bg-destructive/20 text-destructive border-destructive/40",
  login: "bg-accent/20 text-accent-foreground border-accent/40",
  status_change: "bg-warning/20 text-warning-foreground border-warning/40",
};

export default function AdminLogs() {
  const [logs, setLogs] = useState<AdminLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined);
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  const fetchLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      let query = (supabase as any)
        .from("admin_logs")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false });

      if (dateFrom) {
        const from = new Date(dateFrom);
        from.setHours(0, 0, 0, 0);
        query = query.gte("created_at", from.toISOString());
      }
      if (dateTo) {
        const to = new Date(dateTo);
        to.setHours(23, 59, 59, 999);
        query = query.lte("created_at", to.toISOString());
      }

      const fromIdx = (currentPage - 1) * PAGE_SIZE;
      const toIdx = fromIdx + PAGE_SIZE - 1;
      query = query.range(fromIdx, toIdx);

      const { data, error, count } = await query;
      if (error) {
        console.error("[AdminLogs] erro:", error);
        setError(
          "Não foi possível carregar os logs. Verifique se a tabela 'admin_logs' existe no Supabase."
        );
        setLogs([]);
        setTotal(0);
        return;
      }
      setLogs((data ?? []) as AdminLog[]);
      setTotal(count ?? 0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, dateFrom, dateTo]);

  const clearFilters = () => {
    setDateFrom(undefined);
    setDateTo(undefined);
    setPage(1);
  };

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const maxButtons = 7;
    if (totalPages <= maxButtons) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      const start = Math.max(1, currentPage - 3);
      const end = Math.min(totalPages, start + maxButtons - 1);
      for (let i = start; i <= end; i++) pages.push(i);
    }
    return pages;
  }, [totalPages, currentPage]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <ScrollText className="h-6 w-6 text-primary" />
        <h2 className="text-2xl font-bold text-foreground">Logs de atividades</h2>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="grid gap-4 md:grid-cols-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Data inicial</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !dateFrom && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dateFrom ? format(dateFrom, "dd/MM/yyyy", { locale: ptBR }) : <span>Selecionar</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={dateFrom}
                    onSelect={(d) => { setDateFrom(d ?? undefined); setPage(1); }}
                    initialFocus
                    className={cn("p-3 pointer-events-auto")}
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Data final</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !dateTo && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dateTo ? format(dateTo, "dd/MM/yyyy", { locale: ptBR }) : <span>Selecionar</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={dateTo}
                    onSelect={(d) => { setDateTo(d ?? undefined); setPage(1); }}
                    initialFocus
                    className={cn("p-3 pointer-events-auto")}
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div className="flex items-end">
              <Button variant="outline" onClick={clearFilters} className="w-full">
                Limpar filtros
              </Button>
            </div>
            <div className="flex items-end">
              <p className="text-xs text-muted-foreground">
                {total} registro(s) — página {currentPage} de {totalPages}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[60px]">#</TableHead>
              <TableHead className="w-[180px]">Data/Hora</TableHead>
              <TableHead className="w-[220px]">Usuário</TableHead>
              <TableHead className="w-[120px]">Ação</TableHead>
              <TableHead className="w-[140px]">Entidade</TableHead>
              <TableHead>Descrição</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {error && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-destructive">
                  {error}
                </TableCell>
              </TableRow>
            )}
            {!error && loading && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  Carregando logs...
                </TableCell>
              </TableRow>
            )}
            {!error && !loading && logs.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  Nenhum log encontrado.
                </TableCell>
              </TableRow>
            )}
            {!error && !loading && logs.map((log, idx) => {
              const seq = total - ((currentPage - 1) * PAGE_SIZE + idx);
              return (
                <TableRow key={log.id}>
                  <TableCell className="font-mono text-xs text-muted-foreground">{seq}</TableCell>
                  <TableCell className="text-xs whitespace-nowrap">
                    {format(new Date(log.created_at), "dd/MM/yyyy HH:mm:ss", { locale: ptBR })}
                  </TableCell>
                  <TableCell className="text-xs">{log.user_email}</TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={cn("text-[10px]", actionColors[log.action] ?? "")}
                    >
                      {log.action}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs capitalize">{log.entity}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {log.description ?? "—"}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-1.5 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            className="h-8 px-3 text-xs"
            disabled={currentPage === 1}
            onClick={() => setPage(currentPage - 1)}
          >
            Anterior
          </Button>
          {pageNumbers[0] > 1 && (
            <>
              <Button variant="outline" size="sm" className="h-8 w-8 p-0 text-xs" onClick={() => setPage(1)}>1</Button>
              {pageNumbers[0] > 2 && <span className="px-1 text-muted-foreground">...</span>}
            </>
          )}
          {pageNumbers.map((n) => (
            <Button
              key={n}
              variant={n === currentPage ? "default" : "outline"}
              size="sm"
              className="h-8 w-8 p-0 text-xs"
              onClick={() => setPage(n)}
            >
              {n}
            </Button>
          ))}
          {pageNumbers[pageNumbers.length - 1] < totalPages && (
            <>
              {pageNumbers[pageNumbers.length - 1] < totalPages - 1 && (
                <span className="px-1 text-muted-foreground">...</span>
              )}
              <Button variant="outline" size="sm" className="h-8 w-8 p-0 text-xs" onClick={() => setPage(totalPages)}>
                {totalPages}
              </Button>
            </>
          )}
          <Button
            variant="outline"
            size="sm"
            className="h-8 px-3 text-xs"
            disabled={currentPage === totalPages}
            onClick={() => setPage(currentPage + 1)}
          >
            Próxima
          </Button>
        </div>
      )}
    </div>
  );
}
