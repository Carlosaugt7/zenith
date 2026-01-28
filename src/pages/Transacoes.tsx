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
import { FiltroModal } from "@/components/modals/FiltroModal";
import { ExportarModal } from "@/components/modals/ExportarModal";
import { toast } from "@/hooks/use-toast";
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
  const [transacaoParaEditar, setTransacaoParaEditar] = useState<any>(null);

  const { data: transacoes = [] } = useQuery({
    queryKey: ['transactions'],
    queryFn: async () => {
      // Buscar transações
      const { data: txData, error: txError } = await supabase
        .from('transactions')
        .select('*')
        .order('date', { ascending: false });

      if (txError) throw txError;

      // Buscar contas para mapear nomes
      const { data: accountsData } = await supabase
        .from('accounts')
        .select('id, name');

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
        data: new Date(t.date).toLocaleDateString('pt-BR'),
        dataOriginal: t.date,
        conta: accountsMap.get(t.account_id) || 'Conta não encontrada',
        account_id: t.account_id
      }));
    },
  });

  const deleteTransaction = useMutation({
    mutationFn: async (tx: any) => {
      // 1. Deletar a transação
      const { error } = await supabase.from('transactions').delete().eq('id', tx.id);
      if (error) throw error;

      // 2. Reverter o saldo da conta
      if (tx.account_id) {
        const { data: account } = await supabase
          .from('accounts')
          .select('balance')
          .eq('id', tx.account_id)
          .single();

        if (account) {
          const currentBalance = Number(account.balance);
          let newBalance = currentBalance;

          // Reverter: se era entrada, subtrair; se era saída, adicionar
          if (tx.tipoOriginal === 'income') {
            newBalance -= tx.valor;
          } else if (tx.tipoOriginal === 'expense') {
            newBalance += tx.valor;
          }

          await supabase
            .from('accounts')
            .update({ balance: newBalance })
            .eq('id', tx.account_id);
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-balances'] });
      toast({ title: "Transação excluída", description: "A transação foi removida e o saldo atualizado." });
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    }
  });

  const handleExcluir = (transacao: any) => {
    if (confirm(`Tem certeza que deseja excluir "${transacao.descricao}"?`)) {
      deleteTransaction.mutate(transacao);
    }
  };

  const handleEditar = (transacao: any) => {
    // Por enquanto, apenas mostra um toast - implementar modal de edição seria mais complexo
    toast({
      title: "Editar Transação",
      description: `Edição de "${transacao.descricao}" - Funcionalidade em desenvolvimento.`,
    });
  };

  const transacoesFiltradas = transacoes.filter((t: any) =>
    t.descricao.toLowerCase().includes(busca.toLowerCase()) ||
    t.categoria.toLowerCase().includes(busca.toLowerCase())
  );

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <DashboardSidebar />
        <div className="flex-1 flex flex-col">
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
                    {transacoesFiltradas.length === 0 ? (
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
      <FiltroModal open={filtroOpen} onOpenChange={setFiltroOpen} tipo="transacoes" />
      <ExportarModal open={exportarOpen} onOpenChange={setExportarOpen} tipo="transações" />
    </SidebarProvider>
  );
}
