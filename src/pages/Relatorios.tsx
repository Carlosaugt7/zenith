import { useState } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { MobileBottomNav } from "@/components/navigation/MobileBottomNav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { fetchPeriodTransactions } from "@/lib/financial-query";
import { localToday, monthRange, shiftMonth, summarize } from "@/lib/financial-period";
import type { FinanceScope } from "@/lib/financial-period";

const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export default function Relatorios() {
  const current = localToday().slice(0, 7);
  const [month, setMonth] = useState(current);
  const [scope, setScope] = useState<FinanceScope>('personal');
  const { data: summary, isPending, isError, refetch } = useQuery({
    queryKey: ['reports-summary', month, scope],
    queryFn: async () => {
      const range = monthRange(month);
      return summarize(await fetchPeriodTransactions(range, scope), range);
    }
  });
  function downloadCsv() {
    if (!summary) return;
    const decimal = (n: number) => n.toFixed(2).replace('.', ',');
    const body = ['Período;Escopo;Receitas;Despesas;Resultado', [month, scope, decimal(summary.income), decimal(summary.expense), decimal(summary.balance)].join(';')].join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff' + body], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `zenith-resumo-${month}-${scope}.csv`;
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <SidebarProvider>
    <div className="min-h-screen flex w-full bg-background">
      <DashboardSidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <DashboardHeader />
        <main className="flex-1 p-4 md:p-6 overflow-auto pb-nav">
          <div className="max-w-7xl mx-auto space-y-4">
            <h1 className="text-2xl font-display font-bold">Relatórios</h1>
            <div className="flex flex-wrap items-end gap-2">
              <Button variant="outline" aria-label="Mês anterior" onClick={() => setMonth(shiftMonth(month, -1))}>‹</Button>
              <label className="flex flex-col text-sm gap-1">Período
                <input type="month" className="rounded-md border bg-background p-2 min-w-0" value={month} max={current}
                  onChange={e => { if (/^\d{4}-\d{2}$/.test(e.target.value) && e.target.value <= current) setMonth(e.target.value); }} />
              </label>
              <Button variant="outline" aria-label="Próximo mês" disabled={month >= current} onClick={() => setMonth(shiftMonth(month, 1))}>›</Button>
              <label className="flex flex-col text-sm gap-1">Visão
                <select value={scope} onChange={e => setScope(e.target.value as FinanceScope)} className="rounded-md border bg-background p-2">
                  <option value="personal">Pessoal / familiar</option><option value="business">Empresarial</option><option value="all">Consolidada</option>
                </select>
              </label>
              <Button onClick={downloadCsv} disabled={!summary || isPending || isError}>Exportar resumo CSV</Button>
            </div>
            <Card>
              <CardHeader><CardTitle>Resultado de caixa do período</CardTitle></CardHeader>
              <CardContent>
                {isPending ? <p aria-busy="true">Carregando…</p> : isError ? <div role="alert">Não foi possível carregar o relatório. <Button variant="outline" onClick={() => refetch()}>Tentar novamente</Button></div> : summary && <>
                  <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
                    {[['Receitas',brl(summary.income)], ['Despesas',brl(summary.expense)], ['Resultado',brl(summary.balance)], ['Economia',summary.savingsRate+'%']].map(([label,value]) =>
                      <div key={label} className="p-4 min-w-0 rounded-lg bg-muted"><p className="text-sm text-muted-foreground">{label}</p><p className="font-bold text-xl break-words tabular-nums">{value}</p></div>)}
                  </div>
                  <p className="text-sm text-muted-foreground mt-4">Movimentações registradas no intervalo, sem transferências internas nem saldos de abertura. Resultado não é o saldo bancário acumulado.</p>
                </>}
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
    <MobileBottomNav />
  </SidebarProvider>;
}
