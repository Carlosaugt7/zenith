import { formatDay, localToday, monthRange, shiftMonth } from "@/lib/financial-period";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { MobileBottomNav } from "@/components/navigation/MobileBottomNav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, Filter, ArrowUpRight, ArrowDownLeft, Download, MoreVertical, Pencil, Trash } from "lucide-react";
import { motion } from "framer-motion";
import { NovaTransacaoModal } from "@/components/modals/NovaTransacaoModal";
import { FiltroModal, EMPTY_TRANSACTION_FILTERS, type TransactionFilters } from "@/components/modals/FiltroModal";
import { ExportarModal } from "@/components/modals/ExportarModal";
import { toast } from "@/hooks/use-toast";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function Transacoes() {
  const queryClient = useQueryClient();
  const [novaTransacaoOpen, setNovaTransacaoOpen] = useState(false);
  const [filtroOpen, setFiltroOpen] = useState(false);
  const [exportarOpen, setExportarOpen] = useState(false);
  const [busca, setBusca] = useState("");
  const currentMonth = localToday().slice(0, 7);
  const [month, setMonth] = useState(currentMonth);
  const [filters, setFilters] = useState<TransactionFilters>(EMPTY_TRANSACTION_FILTERS);
  const [transacaoParaEditar, setTransacaoParaEditar] = useState<any>(null);
  const [editDescricao, setEditDescricao] = useState("");
  const [editCategoria, setEditCategoria] = useState("");
  const [editData, setEditData] = useState("");
  const [editValor, setEditValor] = useState("");

  const { data: accountsList = [] } = useQuery({
    queryKey: ['accounts'],
    queryFn: async () => {
      const { data, error } = await supabase.from('accounts').select('id, name').order('name');
      if (error) throw error;
      return data || [];
    },
  });

  const { data: transacoes = [], isPending, isError, refetch } = useQuery({
    queryKey: ['transactions', month],
    queryFn: async () => {
      // Página por data e UUID para não truncar o histórico no limite padrão do PostgREST.
      const range = monthRange(month);
      const txData = [];
      for (let offset = 0; ; offset += 500) {
        const { data, error } = await supabase.from('transactions').select('*')
          .gte('date', range.start).lt('date', range.end)
          .order('date', { ascending: false }).order('id').range(offset, offset + 499);
        if (error) throw error;
        txData.push(...(data || []));
        if (!data || data.length < 500) break;
      }
      const { data: accountsData, error: accountError } = await supabase
        .from('accounts').select('id, name');
      if (accountError) throw accountError;

      const accountsMap = new Map(
        (accountsData || []).map(acc => [acc.id, acc.name])
      );

      return (txData || []).map(t => ({
        id: t.id,
        descricao: t.description || 'Sem descrição',
        categoria: t.category || 'Outros',
        valor: Number(t.amount),
        tipo: t.type === 'income' ? 'entrada' : 'saida',
        tipoOriginal: t.type,
        data: formatDay(t.date),
        dataOriginal: t.date,
        conta: accountsMap.get(t.account_id) || 'Conta não encontrada',
        account_id: t.account_id,
        is_corporate: Boolean(t.is_corporate),
        is_reversed: Boolean((t as any).is_reversed),
        reversal_of_id: (t as any).reversal_of_id ?? null,
        transfer_group_id: (t as any).transfer_group_id ?? null,
      }));
    },
  });

  const deleteTransaction = useMutation({
    mutationFn: async (tx: { id: string }) => {
      const { error } = await supabase.rpc('rpc_reverse_transaction', {
        p_transaction_id: tx.id,
        p_reason: 'Estorno solicitado no histórico de transações',
        p_idempotency_key: crypto.randomUUID(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-balances'] });
      queryClient.invalidateQueries({ queryKey: ['reports-summary'] });
      queryClient.invalidateQueries({ queryKey: ['cash-flow'] });
      toast({ title: "Transação estornada", description: "Um lançamento de estorno foi registrado e o saldo atualizado." });
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    }
  });

  const updateTransaction = useMutation({
    mutationFn: async (payload: {
      id: string;
      description: string;
      category: string;
      date: string;
      amount: number;
      isCorporate: boolean;
    }) => {
      const { error } = await supabase.rpc('rpc_update_transaction', {
        p_transaction_id: payload.id,
        p_description: payload.description,
        p_category: payload.category,
        p_date: payload.date,
        p_amount: payload.amount,
        p_is_corporate: payload.isCorporate,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-balances'] });
      queryClient.invalidateQueries({ queryKey: ['reports-summary'] });
      queryClient.invalidateQueries({ queryKey: ['cash-flow'] });
      setTransacaoParaEditar(null);
      toast({ title: "Transação atualizada", description: "Alteração registrada com auditoria e saldo ajustado." });
    },
    onError: (error: Error) => {
      toast({ title: "Erro ao editar", description: error.message, variant: "destructive" });
    },
  });

  const handleExcluir = (transacao: any) => {
    if (transacao.is_reversed || transacao.reversal_of_id) {
      toast({ title: "Ação indisponível", description: "Esta movimentação já foi estornada.", variant: "destructive" });
      return;
    }
    if (confirm(`Deseja estornar "${transacao.descricao}"? Um lançamento de estorno será criado.`)) {
      deleteTransaction.mutate(transacao);
    }
  };

  const handleEditar = (transacao: any) => {
    if (transacao.is_reversed || transacao.reversal_of_id || transacao.transfer_group_id) {
      toast({
        title: "Edição bloqueada",
        description: "Transferências vinculadas ou lançamentos estornados devem ser estornados e lançados novamente.",
        variant: "destructive",
      });
      return;
    }
    setTransacaoParaEditar(transacao);
    setEditDescricao(transacao.descricao);
    setEditCategoria(transacao.categoria);
    setEditData(transacao.dataOriginal);
    setEditValor(String(transacao.valor));
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transacaoParaEditar) return;
    const parsedAmount = parseFloat(editValor);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      toast({ title: "Valor inválido", description: "Informe um valor maior que zero.", variant: "destructive" });
      return;
    }
    updateTransaction.mutate({
      id: transacaoParaEditar.id,
      description: editDescricao,
      category: editCategoria,
      date: editData,
      amount: parsedAmount,
      isCorporate: Boolean(transacaoParaEditar.is_corporate),
    });
  };

  const transacoesFiltradas = transacoes.filter((t: any) => {
    const matchesSearch =
      t.descricao.toLowerCase().includes(busca.toLowerCase()) ||
      t.categoria.toLowerCase().includes(busca.toLowerCase());
    if (!matchesSearch) return false;
    if (filters.startDate && t.dataOriginal < filters.startDate) return false;
    if (filters.endDate && t.dataOriginal > filters.endDate) return false;
    if (filters.accountId && filters.accountId !== "todas" && t.account_id !== filters.accountId) return false;
    if (filters.categoria && filters.categoria !== "todas" && t.categoria.toLowerCase() !== filters.categoria.toLowerCase()) return false;
    if (filters.tipo && filters.tipo !== "todas") {
      const isTransfer = t.categoria.toLowerCase() === "transferência" || t.tipoOriginal === "transfer";
      if (filters.tipo === "transferencia" && !isTransfer) return false;
      if (filters.tipo === "receita" && (t.tipoOriginal !== "income" || isTransfer)) return false;
      if (filters.tipo === "despesa" && (t.tipoOriginal !== "expense" || isTransfer)) return false;
    }
    return true;
  });

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <DashboardSidebar />
        <div className="flex-1 min-w-0 flex flex-col">
          <DashboardHeader />
          <main className="flex-1 p-4 md:p-6 overflow-auto pb-nav">
            <div className="max-w-7xl mx-auto space-y-4 md:space-y-6">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl md:text-2xl font-display font-bold text-foreground">Transações</h1>
                  <p className="text-sm md:text-base text-muted-foreground">Visualize e gerencie suas movimentações</p>
                </div>
                <Button
                  className="gradient-primary text-primary-foreground shadow-primary w-full sm:w-auto touch-manipulation"
                  onClick={() => setNovaTransacaoOpen(true)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Transação
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Mês anterior">‹</Button>
                <label className="text-sm" htmlFor="transaction-month">Período</label>
                <input id="transaction-month" type="month" className="rounded-md border bg-background p-2 min-w-0" value={month} max={currentMonth}
                  onChange={e => { if (/^\d{4}-\d{2}$/.test(e.target.value) && e.target.value <= currentMonth) setMonth(e.target.value); }} />
                <Button variant="outline" disabled={month >= currentMonth} onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Próximo mês">›</Button>
              </div>
              {/* Filtros */}
              <Card>
                <CardContent className="p-3 md:p-4">
                  <div className="flex flex-col sm:flex-row gap-2 md:gap-4">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Buscar transações..."
                        className="pl-10"
                        value={busca}
                        onChange={(e) => setBusca(e.target.value)}
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" onClick={() => setFiltroOpen(true)} className="flex-1 sm:flex-none touch-manipulation">
                        <Filter className="h-4 w-4 sm:mr-2" />
                        <span className="hidden sm:inline">Filtros</span>
                      </Button>
                      <Button variant="outline" onClick={() => setExportarOpen(true)} className="flex-1 sm:flex-none touch-manipulation">
                        <Download className="h-4 w-4 sm:mr-2" />
                        <span className="hidden sm:inline">Exportar</span>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Lista de Transações */}
              <Card>
                <CardHeader>
                  <CardTitle>Histórico de Transações</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {isPending ? <p aria-busy="true">Carregando transações…</p> : isError ? <div role="alert">Não foi possível carregar o histórico. <Button variant="outline" onClick={() => refetch()}>Tentar novamente</Button></div> : transacoesFiltradas.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        Nenhuma transação encontrada.
                      </div>
                    ) : (
                      transacoesFiltradas.map((transacao, index) => (
                        <motion.div
                          key={transacao.id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.05 }}
                          className="flex items-center justify-between p-3 md:p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors group active:scale-[0.99] touch-manipulation"
                        >
                          <div className="flex items-center gap-3 md:gap-4 min-w-0 flex-1">
                            <div className={`w-9 h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center flex-shrink-0 ${transacao.tipo === 'entrada' ? 'bg-success/20 text-success' : 'bg-destructive/20 text-destructive'
                              }`}>
                              {transacao.tipo === 'entrada' ? (
                                <ArrowDownLeft className="h-4 w-4 md:h-5 md:w-5" />
                              ) : (
                                <ArrowUpRight className="h-4 w-4 md:h-5 md:w-5" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="font-medium text-foreground text-sm md:text-base truncate">{transacao.descricao}</p>
                              <p className="text-xs md:text-sm text-muted-foreground truncate">{transacao.categoria} • {transacao.conta}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 md:gap-4 flex-shrink-0">
                            <div className="text-right">
                              <p className={`font-semibold text-sm md:text-base ${transacao.tipo === 'entrada' ? 'text-success' : 'text-destructive'
                                }`}>
                                {transacao.tipo === 'entrada' ? '+' : '-'} R$ {transacao.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                              </p>
                              <p className="text-xs md:text-sm text-muted-foreground">{transacao.data}</p>
                            </div>
                            <div className="opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 touch-manipulation">
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem onClick={() => handleEditar(transacao)}>
                                    <Pencil className="mr-2 h-4 w-4" />
                                    Editar
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    className="text-destructive focus:text-destructive"
                                    onClick={() => handleExcluir(transacao)}
                                  >
                                    <Trash className="mr-2 h-4 w-4" />
                                    Excluir
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </div>
                        </motion.div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />

      <NovaTransacaoModal open={novaTransacaoOpen} onOpenChange={setNovaTransacaoOpen} />
      <FiltroModal
        open={filtroOpen}
        onOpenChange={setFiltroOpen}
        tipo="transacoes"
        accounts={accountsList}
        initialFilters={filters}
        onApply={setFilters}
      />
      <ExportarModal open={exportarOpen} onOpenChange={setExportarOpen} tipo="transações" />

      <Dialog open={Boolean(transacaoParaEditar)} onOpenChange={(v) => { if (!v) setTransacaoParaEditar(null); }}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Editar Transação</DialogTitle>
            <DialogDescription>
              A alteração ajusta o saldo da conta atomicamente e registra trilha de auditoria.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-desc">Descrição</Label>
              <Input id="edit-desc" value={editDescricao} onChange={(e) => setEditDescricao(e.target.value)} required />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="edit-valor">Valor</Label>
                <Input id="edit-valor" type="number" step="0.01" min="0.01" value={editValor} onChange={(e) => setEditValor(e.target.value)} required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-data">Data</Label>
                <Input id="edit-data" type="date" value={editData} onChange={(e) => setEditData(e.target.value)} required />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-cat">Categoria</Label>
              <Input id="edit-cat" value={editCategoria} onChange={(e) => setEditCategoria(e.target.value)} required />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTransacaoParaEditar(null)}>Cancelar</Button>
              <Button type="submit" className="gradient-primary" disabled={updateTransaction.isPending}>
                {updateTransaction.isPending ? "Salvando..." : "Salvar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
}
