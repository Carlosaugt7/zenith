import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { MobileBottomNav } from "@/components/navigation/MobileBottomNav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Building2, TrendingUp, TrendingDown, DollarSign, FileText, Package, Receipt,
  Plus, MoreVertical, Pencil, Trash, CheckCircle2, Clock, AlertTriangle, X,
  ArrowUpRight, ArrowDownLeft
} from "lucide-react";
import { motion } from "framer-motion";
import { NovaEmpresaModal } from "@/components/modals/NovaEmpresaModal";
import { NovaContaPagarModal } from "@/components/modals/NovaContaPagarModal";
import { NovaContaReceberModal } from "@/components/modals/NovaContaReceberModal";
import { NovoProdutoModal } from "@/components/modals/NovoProdutoModal";
import { toast } from "@/hooks/use-toast";
import { localToday } from "@/lib/financial-period";
import { Input } from "@/components/ui/input";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function Empresa() {
  const queryClient = useQueryClient();
  const [novaEmpresaOpen, setNovaEmpresaOpen] = useState(false);
  const [novaContaPagarOpen, setNovaContaPagarOpen] = useState(false);
  const [novaContaReceberOpen, setNovaContaReceberOpen] = useState(false);
  const [novoProdutoOpen, setNovoProdutoOpen] = useState(false);
  const [contaPagarEditavel, setContaPagarEditavel] = useState<any>(null);
  const [contaReceberEditavel, setContaReceberEditavel] = useState<any>(null);
  const [produtoEditavel, setProdutoEditavel] = useState<any>(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [settleTarget, setSettleTarget] = useState<{ kind: "payable" | "receivable"; id: string; description: string; amount: number } | null>(null);
  const [settleAccountId, setSettleAccountId] = useState("");
  const [settleDate, setSettleDate] = useState(localToday());

  const { data: accounts = [] } = useQuery({
    queryKey: ['accounts'],
    queryFn: async () => {
      const { data, error } = await supabase.from('accounts').select('id, name, is_corporate').order('name');
      if (error) throw error;
      return data || [];
    },
  });

  // ==================== QUERIES ====================

  // Buscar transações para DRE
  const { data: transactions = [] } = useQuery({
    queryKey: ['transactions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('is_corporate', true) // Filtra apenas dados empresariais
        .order('date', { ascending: false });
      if (error) throw error;
      return data;
    }
  });

  // Buscar contas a pagar
  const { data: payables = [], isLoading: loadingPayables } = useQuery({
    queryKey: ['payables'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payables')
        .select('*')
        .eq('is_corporate', true)
        .order('due_date', { ascending: true });
      if (error) throw error;
      return data;
    }
  });

  // Buscar contas a receber
  const { data: receivables = [], isLoading: loadingReceivables } = useQuery({
    queryKey: ['receivables'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('receivables')
        .select('*')
        .eq('is_corporate', true)
        .order('due_date', { ascending: true });
      if (error) throw error;
      return data;
    }
  });

  // Buscar produtos
  const { data: products = [], isLoading: loadingProducts } = useQuery({
    queryKey: ['products'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('active', true)
        .order('name');
      if (error) throw error;
      return data;
    }
  });

  // ==================== MUTATIONS ====================

  const deletePayable = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('payables').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payables'] });
      toast({ title: "Conta excluída", description: "A conta a pagar foi removida." });
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    }
  });

  const settleCorporateItem = useMutation({
    mutationFn: async (payload: { kind: "payable" | "receivable"; id: string; accountId: string; date: string }) => {
      const { error } = await supabase.rpc('rpc_settle_corporate_item', {
        p_kind: payload.kind,
        p_item_id: payload.id,
        p_account_id: payload.accountId,
        p_settlement_date: payload.date,
        p_idempotency_key: crypto.randomUUID(),
      });
      if (error) throw error;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['payables'] });
      queryClient.invalidateQueries({ queryKey: ['receivables'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-balances'] });
      queryClient.invalidateQueries({ queryKey: ['reports-summary'] });
      queryClient.invalidateQueries({ queryKey: ['cash-flow'] });
      setSettleTarget(null);
      toast({
        title: variables.kind === "payable" ? "Conta paga!" : "Conta recebida!",
        description: "Baixa registrada no título e movimento lançado no caixa.",
      });
    },
    onError: (error: Error) => {
      toast({ title: "Erro na baixa", description: error.message, variant: "destructive" });
    },
  });

  const openSettleDialog = (kind: "payable" | "receivable", item: any) => {
    const corpAccount = accounts.find((a) => a.is_corporate) || accounts[0];
    setSettleAccountId(corpAccount?.id || "");
    setSettleDate(localToday());
    setSettleTarget({
      kind,
      id: item.id,
      description: item.description,
      amount: Number(item.amount),
    });
  };

  const deleteReceivable = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('receivables').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['receivables'] });
      toast({ title: "Conta excluída", description: "A conta a receber foi removida." });
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    }
  });

  // Baixa de recebíveis unificada via settleCorporateItem acima

  const deleteProduct = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('products').update({ active: false }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast({ title: "Produto removido", description: "O produto foi desativado." });
    }
  });

  // ==================== CÁLCULOS ====================

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  // DRE - Receitas do mês (transações de entrada)
  const receitaBruta = transactions
    .filter((t: any) => t.type === 'income' && new Date(t.date) >= startOfMonth && new Date(t.date) <= endOfMonth)
    .reduce((acc: number, t: any) => acc + Number(t.amount || 0), 0);

  // DRE - Despesas do mês (transações de saída)
  const despesas = transactions
    .filter((t: any) => t.type === 'expense' && new Date(t.date) >= startOfMonth && new Date(t.date) <= endOfMonth)
    .reduce((acc: number, t: any) => acc + Number(t.amount || 0), 0);

  // Deduções (impostos, taxas - categorias específicas)
  const deducoes = transactions
    .filter((t: any) =>
      t.type === 'expense' &&
      new Date(t.date) >= startOfMonth &&
      new Date(t.date) <= endOfMonth &&
      ['Impostos', 'Taxas', 'Deduções'].includes(t.category)
    )
    .reduce((acc: number, t: any) => acc + Number(t.amount || 0), 0);

  // Custos (CMV - Custo de Mercadorias Vendidas)
  const custos = transactions
    .filter((t: any) =>
      t.type === 'expense' &&
      new Date(t.date) >= startOfMonth &&
      new Date(t.date) <= endOfMonth &&
      ['Custos', 'CMV', 'Mercadorias', 'Insumos'].includes(t.category)
    )
    .reduce((acc: number, t: any) => acc + Number(t.amount || 0), 0);

  const despesasOperacionais = despesas - deducoes - custos;
  const receitaLiquida = receitaBruta - deducoes;
  const lucroLiquido = receitaLiquida - custos - despesasOperacionais;

  // Contas a pagar/receber pendentes
  const payablesPending = payables.filter((p: any) => p.status === 'pending' || p.status === 'overdue');
  const receivablesPending = receivables.filter((r: any) => r.status === 'pending' || r.status === 'overdue');

  const totalPayablesPending = payablesPending.reduce((acc: number, p: any) => acc + Number(p.amount || 0), 0);
  const totalReceivablesPending = receivablesPending.reduce((acc: number, r: any) => acc + Number(r.amount || 0), 0);

  // Produtos com estoque baixo
  const lowStockProducts = products.filter((p: any) => Number(p.quantity) <= Number(p.min_quantity));

  // ==================== HELPERS ====================

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200"><Clock className="w-3 h-3 mr-1" />Pendente</Badge>;
      case 'paid':
      case 'received':
        return <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200"><CheckCircle2 className="w-3 h-3 mr-1" />Pago</Badge>;
      case 'overdue':
        return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200"><AlertTriangle className="w-3 h-3 mr-1" />Vencido</Badge>;
      case 'cancelled':
        return <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200"><X className="w-3 h-3 mr-1" />Cancelado</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatCurrency = (value: number) => {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  // ==================== FLUXO DE CAIXA PROJETADO ====================

  // Próximos 30 dias
  const next30Days: { date: Date; payables: number; receivables: number; balance: number }[] = [];
  let runningBalance = 0;

  for (let i = 0; i < 30; i++) {
    const date = new Date();
    date.setDate(date.getDate() + i);
    const dateStr = date.toISOString().split('T')[0];

    const dayPayables = payablesPending
      .filter((p: any) => p.due_date === dateStr)
      .reduce((acc: number, p: any) => acc + Number(p.amount || 0), 0);

    const dayReceivables = receivablesPending
      .filter((r: any) => r.due_date === dateStr)
      .reduce((acc: number, r: any) => acc + Number(r.amount || 0), 0);

    runningBalance += dayReceivables - dayPayables;

    if (dayPayables > 0 || dayReceivables > 0) {
      next30Days.push({
        date,
        payables: dayPayables,
        receivables: dayReceivables,
        balance: runningBalance
      });
    }
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <DashboardSidebar />
        <div className="flex-1 min-w-0 flex flex-col">
          <DashboardHeader />
          <main className="flex-1 p-4 md:p-6 overflow-auto pb-nav">
            <div className="max-w-7xl mx-auto space-y-6">
              {/* Header */}
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-display font-bold text-foreground">Gestão Empresarial</h1>
                  <p className="text-muted-foreground">Controle financeiro completo para sua empresa</p>
                </div>
                <Button
                  className="gradient-primary text-primary-foreground shadow-primary"
                  onClick={() => setNovaEmpresaOpen(true)}
                >
                  <Building2 className="h-4 w-4 mr-2" />
                  Nova Empresa
                </Button>
              </div>

              {/* Indicadores Principais */}
              <div className="grid gap-4 md:grid-cols-4">
                <Card className="bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-100 shadow-sm hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
                        <TrendingUp className="h-6 w-6 text-emerald-600" />
                      </div>
                      <div>
                        <p className="text-sm text-emerald-700 font-medium">Receita Mensal</p>
                        <p className="text-2xl font-bold text-emerald-800">{formatCurrency(receitaBruta)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-red-50 to-rose-50 border-red-100 shadow-sm hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-red-100 flex items-center justify-center">
                        <TrendingDown className="h-6 w-6 text-red-600" />
                      </div>
                      <div>
                        <p className="text-sm text-red-700 font-medium">Despesas</p>
                        <p className="text-2xl font-bold text-red-800">{formatCurrency(despesas)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className={`bg-gradient-to-br ${lucroLiquido >= 0 ? 'from-blue-50 to-indigo-50 border-blue-100' : 'from-orange-50 to-red-50 border-orange-100'} shadow-sm hover:shadow-md transition-shadow`}>
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-xl ${lucroLiquido >= 0 ? 'bg-blue-100' : 'bg-orange-100'} flex items-center justify-center`}>
                        <DollarSign className={`h-6 w-6 ${lucroLiquido >= 0 ? 'text-blue-600' : 'text-orange-600'}`} />
                      </div>
                      <div>
                        <p className={`text-sm ${lucroLiquido >= 0 ? 'text-blue-700' : 'text-orange-700'} font-medium`}>
                          {lucroLiquido >= 0 ? 'Lucro Líquido' : 'Prejuízo'}
                        </p>
                        <p className={`text-2xl font-bold ${lucroLiquido >= 0 ? 'text-blue-800' : 'text-orange-800'}`}>
                          {formatCurrency(Math.abs(lucroLiquido))}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-amber-50 to-orange-50 border-amber-100 shadow-sm hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center">
                        <Receipt className="h-6 w-6 text-amber-600" />
                      </div>
                      <div>
                        <p className="text-sm text-amber-700 font-medium">A Receber</p>
                        <p className="text-2xl font-bold text-amber-800">{formatCurrency(totalReceivablesPending)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Tabs de Módulos */}
              <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
                <TabsList className="grid grid-cols-5 w-full max-w-2xl">
                  <TabsTrigger value="overview">Visão Geral</TabsTrigger>
                  <TabsTrigger value="payables">A Pagar</TabsTrigger>
                  <TabsTrigger value="receivables">A Receber</TabsTrigger>
                  <TabsTrigger value="products">Estoque</TabsTrigger>
                  <TabsTrigger value="dre">DRE</TabsTrigger>
                </TabsList>

                {/* ==================== TAB VISÃO GERAL ==================== */}
                <TabsContent value="overview" className="space-y-6">
                  <div className="grid gap-6 lg:grid-cols-2">
                    {/* Fluxo de Caixa Projetado */}
                    <Card>
                      <CardHeader>
                        <CardTitle>Fluxo de Caixa - Próximos 30 dias</CardTitle>
                      </CardHeader>
                      <CardContent>
                        {next30Days.length === 0 ? (
                          <p className="text-center text-muted-foreground py-8">Nenhuma movimentação prevista</p>
                        ) : (
                          <div className="space-y-3 max-h-[300px] overflow-y-auto">
                            {next30Days.slice(0, 10).map((day, index) => (
                              <motion.div
                                key={index}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.05 }}
                                className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                              >
                                <div>
                                  <p className="font-medium text-sm">{formatDate(day.date.toISOString())}</p>
                                  <div className="flex gap-3 text-xs mt-1">
                                    {day.receivables > 0 && (
                                      <span className="text-emerald-600 flex items-center gap-1">
                                        <ArrowDownLeft className="w-3 h-3" />
                                        +{formatCurrency(day.receivables)}
                                      </span>
                                    )}
                                    {day.payables > 0 && (
                                      <span className="text-red-600 flex items-center gap-1">
                                        <ArrowUpRight className="w-3 h-3" />
                                        -{formatCurrency(day.payables)}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <p className={`font-semibold ${day.balance >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                                  {formatCurrency(day.balance)}
                                </p>
                              </motion.div>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* Alertas */}
                    <Card>
                      <CardHeader>
                        <CardTitle>Alertas</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          {/* Contas vencidas */}
                          {payables.filter((p: any) => p.status === 'overdue').length > 0 && (
                            <div className="p-3 rounded-lg bg-red-50 border border-red-200">
                              <p className="text-sm font-medium text-red-700 flex items-center gap-2">
                                <AlertTriangle className="w-4 h-4" />
                                {payables.filter((p: any) => p.status === 'overdue').length} conta(s) a pagar vencida(s)
                              </p>
                            </div>
                          )}

                          {/* Estoque baixo */}
                          {lowStockProducts.length > 0 && (
                            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
                              <p className="text-sm font-medium text-amber-700 flex items-center gap-2">
                                <Package className="w-4 h-4" />
                                {lowStockProducts.length} produto(s) com estoque baixo
                              </p>
                            </div>
                          )}

                          {/* Contas a receber vencidas */}
                          {receivables.filter((r: any) => r.status === 'overdue').length > 0 && (
                            <div className="p-3 rounded-lg bg-orange-50 border border-orange-200">
                              <p className="text-sm font-medium text-orange-700 flex items-center gap-2">
                                <Clock className="w-4 h-4" />
                                {receivables.filter((r: any) => r.status === 'overdue').length} conta(s) a receber vencida(s)
                              </p>
                            </div>
                          )}

                          {payables.filter((p: any) => p.status === 'overdue').length === 0 &&
                            lowStockProducts.length === 0 &&
                            receivables.filter((r: any) => r.status === 'overdue').length === 0 && (
                              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                                <p className="text-sm font-medium text-emerald-700 flex items-center gap-2">
                                  <CheckCircle2 className="w-4 h-4" />
                                  Tudo em ordem! Nenhum alerta no momento.
                                </p>
                              </div>
                            )}
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Resumo Rápido */}
                  <div className="grid gap-4 md:grid-cols-4">
                    <motion.div
                      whileHover={{ scale: 1.02 }}
                      className="cursor-pointer"
                      onClick={() => setActiveTab("payables")}
                    >
                      <Card className="border bg-gradient-to-br from-rose-50 to-red-50 border-rose-200 hover:shadow-lg transition-all">
                        <CardContent className="p-6">
                          <div className="w-12 h-12 rounded-xl bg-rose-100 flex items-center justify-center mb-4">
                            <Receipt className="h-6 w-6 text-rose-600" />
                          </div>
                          <h3 className="font-semibold text-foreground">Contas a Pagar</h3>
                          <p className="text-sm text-muted-foreground">{payablesPending.length} pendente(s)</p>
                          <p className="text-lg font-bold text-rose-600 mt-2">{formatCurrency(totalPayablesPending)}</p>
                        </CardContent>
                      </Card>
                    </motion.div>

                    <motion.div
                      whileHover={{ scale: 1.02 }}
                      className="cursor-pointer"
                      onClick={() => setActiveTab("receivables")}
                    >
                      <Card className="border bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200 hover:shadow-lg transition-all">
                        <CardContent className="p-6">
                          <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center mb-4">
                            <DollarSign className="h-6 w-6 text-emerald-600" />
                          </div>
                          <h3 className="font-semibold text-foreground">Contas a Receber</h3>
                          <p className="text-sm text-muted-foreground">{receivablesPending.length} pendente(s)</p>
                          <p className="text-lg font-bold text-emerald-600 mt-2">{formatCurrency(totalReceivablesPending)}</p>
                        </CardContent>
                      </Card>
                    </motion.div>

                    <motion.div
                      whileHover={{ scale: 1.02 }}
                      className="cursor-pointer"
                      onClick={() => setActiveTab("products")}
                    >
                      <Card className="border bg-gradient-to-br from-purple-50 to-violet-50 border-purple-200 hover:shadow-lg transition-all">
                        <CardContent className="p-6">
                          <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center mb-4">
                            <Package className="h-6 w-6 text-purple-600" />
                          </div>
                          <h3 className="font-semibold text-foreground">Estoque</h3>
                          <p className="text-sm text-muted-foreground">{products.length} produto(s)</p>
                          {lowStockProducts.length > 0 && (
                            <p className="text-sm text-amber-600 mt-2">{lowStockProducts.length} com estoque baixo</p>
                          )}
                        </CardContent>
                      </Card>
                    </motion.div>

                    <motion.div
                      whileHover={{ scale: 1.02 }}
                      className="cursor-pointer"
                      onClick={() => toast({ title: "Notas Fiscais", description: "Módulo de NF-e em desenvolvimento." })}
                    >
                      <Card className="border bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200 hover:shadow-lg transition-all">
                        <CardContent className="p-6">
                          <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center mb-4">
                            <FileText className="h-6 w-6 text-blue-600" />
                          </div>
                          <h3 className="font-semibold text-foreground">Notas Fiscais</h3>
                          <p className="text-sm text-muted-foreground">Emitir e gerenciar NF-e</p>
                          <Badge variant="secondary" className="mt-2">Em breve</Badge>
                        </CardContent>
                      </Card>
                    </motion.div>
                  </div>
                </TabsContent>

                {/* ==================== TAB CONTAS A PAGAR ==================== */}
                <TabsContent value="payables" className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h2 className="text-lg font-semibold">Contas a Pagar</h2>
                    <Button onClick={() => { setContaPagarEditavel(null); setNovaContaPagarOpen(true); }}>
                      <Plus className="h-4 w-4 mr-2" />
                      Nova Conta a Pagar
                    </Button>
                  </div>

                  <Card>
                    <CardContent className="p-0">
                      {loadingPayables ? (
                        <div className="p-8 text-center text-muted-foreground">Carregando...</div>
                      ) : payables.length === 0 ? (
                        <div className="p-8 text-center text-muted-foreground">
                          <Receipt className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
                          <p>Nenhuma conta a pagar cadastrada</p>
                          <Button variant="link" onClick={() => setNovaContaPagarOpen(true)}>
                            Cadastrar primeira conta
                          </Button>
                        </div>
                      ) : (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Descrição</TableHead>
                              <TableHead>Fornecedor</TableHead>
                              <TableHead>Categoria</TableHead>
                              <TableHead>Vencimento</TableHead>
                              <TableHead>Valor</TableHead>
                              <TableHead>Status</TableHead>
                              <TableHead className="text-right">Ações</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {payables.map((payable: any) => (
                              <TableRow key={payable.id}>
                                <TableCell className="font-medium">{payable.description}</TableCell>
                                <TableCell>{payable.supplier || '-'}</TableCell>
                                <TableCell>{payable.category || '-'}</TableCell>
                                <TableCell>{formatDate(payable.due_date)}</TableCell>
                                <TableCell className="font-semibold text-red-600">
                                  {formatCurrency(Number(payable.amount))}
                                </TableCell>
                                <TableCell>{getStatusBadge(payable.status)}</TableCell>
                                <TableCell className="text-right">
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button variant="ghost" size="icon" className="h-8 w-8">
                                        <MoreVertical className="h-4 w-4" />
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                      {payable.status !== 'paid' && (
                                        <DropdownMenuItem onClick={() => openSettleDialog("payable", payable)}>
                                          <CheckCircle2 className="mr-2 h-4 w-4 text-emerald-600" />
                                          Marcar como Pago
                                        </DropdownMenuItem>
                                      )}
                                      <DropdownMenuItem onClick={() => {
                                        setContaPagarEditavel(payable);
                                        setNovaContaPagarOpen(true);
                                      }}>
                                        <Pencil className="mr-2 h-4 w-4" />
                                        Editar
                                      </DropdownMenuItem>
                                      <DropdownMenuItem
                                        className="text-destructive"
                                        onClick={() => {
                                          if (confirm('Excluir esta conta a pagar?')) {
                                            deletePayable.mutate(payable.id);
                                          }
                                        }}
                                      >
                                        <Trash className="mr-2 h-4 w-4" />
                                        Excluir
                                      </DropdownMenuItem>
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* ==================== TAB CONTAS A RECEBER ==================== */}
                <TabsContent value="receivables" className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h2 className="text-lg font-semibold">Contas a Receber</h2>
                    <Button onClick={() => { setContaReceberEditavel(null); setNovaContaReceberOpen(true); }}>
                      <Plus className="h-4 w-4 mr-2" />
                      Nova Conta a Receber
                    </Button>
                  </div>

                  <Card>
                    <CardContent className="p-0">
                      {loadingReceivables ? (
                        <div className="p-8 text-center text-muted-foreground">Carregando...</div>
                      ) : receivables.length === 0 ? (
                        <div className="p-8 text-center text-muted-foreground">
                          <DollarSign className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
                          <p>Nenhuma conta a receber cadastrada</p>
                          <Button variant="link" onClick={() => setNovaContaReceberOpen(true)}>
                            Cadastrar primeira conta
                          </Button>
                        </div>
                      ) : (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Descrição</TableHead>
                              <TableHead>Cliente</TableHead>
                              <TableHead>Categoria</TableHead>
                              <TableHead>Vencimento</TableHead>
                              <TableHead>Valor</TableHead>
                              <TableHead>Status</TableHead>
                              <TableHead className="text-right">Ações</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {receivables.map((receivable: any) => (
                              <TableRow key={receivable.id}>
                                <TableCell className="font-medium">{receivable.description}</TableCell>
                                <TableCell>{receivable.customer || '-'}</TableCell>
                                <TableCell>{receivable.category || '-'}</TableCell>
                                <TableCell>{formatDate(receivable.due_date)}</TableCell>
                                <TableCell className="font-semibold text-emerald-600">
                                  {formatCurrency(Number(receivable.amount))}
                                </TableCell>
                                <TableCell>{getStatusBadge(receivable.status)}</TableCell>
                                <TableCell className="text-right">
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button variant="ghost" size="icon" className="h-8 w-8">
                                        <MoreVertical className="h-4 w-4" />
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                      {receivable.status !== 'received' && (
                                        <DropdownMenuItem onClick={() => openSettleDialog("receivable", receivable)}>
                                          <CheckCircle2 className="mr-2 h-4 w-4 text-emerald-600" />
                                          Marcar como Recebido
                                        </DropdownMenuItem>
                                      )}
                                      <DropdownMenuItem onClick={() => {
                                        setContaReceberEditavel(receivable);
                                        setNovaContaReceberOpen(true);
                                      }}>
                                        <Pencil className="mr-2 h-4 w-4" />
                                        Editar
                                      </DropdownMenuItem>
                                      <DropdownMenuItem
                                        className="text-destructive"
                                        onClick={() => {
                                          if (confirm('Excluir esta conta a receber?')) {
                                            deleteReceivable.mutate(receivable.id);
                                          }
                                        }}
                                      >
                                        <Trash className="mr-2 h-4 w-4" />
                                        Excluir
                                      </DropdownMenuItem>
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* ==================== TAB ESTOQUE ==================== */}
                <TabsContent value="products" className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h2 className="text-lg font-semibold">Produtos / Estoque</h2>
                    <Button onClick={() => { setProdutoEditavel(null); setNovoProdutoOpen(true); }}>
                      <Plus className="h-4 w-4 mr-2" />
                      Novo Produto
                    </Button>
                  </div>

                  <Card>
                    <CardContent className="p-0">
                      {loadingProducts ? (
                        <div className="p-8 text-center text-muted-foreground">Carregando...</div>
                      ) : products.length === 0 ? (
                        <div className="p-8 text-center text-muted-foreground">
                          <Package className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
                          <p>Nenhum produto cadastrado</p>
                          <Button variant="link" onClick={() => setNovoProdutoOpen(true)}>
                            Cadastrar primeiro produto
                          </Button>
                        </div>
                      ) : (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Produto</TableHead>
                              <TableHead>SKU</TableHead>
                              <TableHead>Categoria</TableHead>
                              <TableHead className="text-right">Quantidade</TableHead>
                              <TableHead className="text-right">Custo</TableHead>
                              <TableHead className="text-right">Venda</TableHead>
                              <TableHead>Status</TableHead>
                              <TableHead className="text-right">Ações</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {products.map((product: any) => {
                              const isLowStock = Number(product.quantity) <= Number(product.min_quantity);
                              return (
                                <TableRow key={product.id} className={isLowStock ? 'bg-amber-50/50' : ''}>
                                  <TableCell className="font-medium">{product.name}</TableCell>
                                  <TableCell className="text-muted-foreground">{product.sku || '-'}</TableCell>
                                  <TableCell>{product.category || '-'}</TableCell>
                                  <TableCell className="text-right">
                                    {Number(product.quantity).toLocaleString('pt-BR')} {product.unit}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    {formatCurrency(Number(product.cost_price))}
                                  </TableCell>
                                  <TableCell className="text-right font-semibold">
                                    {formatCurrency(Number(product.sale_price))}
                                  </TableCell>
                                  <TableCell>
                                    {isLowStock ? (
                                      <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                                        <AlertTriangle className="w-3 h-3 mr-1" />
                                        Estoque Baixo
                                      </Badge>
                                    ) : (
                                      <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">
                                        <CheckCircle2 className="w-3 h-3 mr-1" />
                                        OK
                                      </Badge>
                                    )}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8">
                                          <MoreVertical className="h-4 w-4" />
                                        </Button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent align="end">
                                        <DropdownMenuItem onClick={() => {
                                          setProdutoEditavel(product);
                                          setNovoProdutoOpen(true);
                                        }}>
                                          <Pencil className="mr-2 h-4 w-4" />
                                          Editar
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                          className="text-destructive"
                                          onClick={() => {
                                            if (confirm('Desativar este produto?')) {
                                              deleteProduct.mutate(product.id);
                                            }
                                          }}
                                        >
                                          <Trash className="mr-2 h-4 w-4" />
                                          Remover
                                        </DropdownMenuItem>
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* ==================== TAB DRE ==================== */}
                <TabsContent value="dre" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>DRE - Demonstração do Resultado do Exercício</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        Mês atual: {now.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
                      </p>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="flex justify-between py-3 border-b">
                          <span className="font-medium text-foreground">Receita Bruta</span>
                          <span className="font-semibold text-emerald-600">{formatCurrency(receitaBruta)}</span>
                        </div>
                        <div className="flex justify-between py-3 border-b pl-4">
                          <span className="text-muted-foreground">(-) Deduções (Impostos, Taxas)</span>
                          <span className="font-medium text-red-600">-{formatCurrency(deducoes)}</span>
                        </div>
                        <div className="flex justify-between py-3 border-b bg-muted/30 px-4 rounded">
                          <span className="font-medium text-foreground">= Receita Líquida</span>
                          <span className="font-semibold text-foreground">{formatCurrency(receitaLiquida)}</span>
                        </div>
                        <div className="flex justify-between py-3 border-b pl-4">
                          <span className="text-muted-foreground">(-) Custos (CMV, Insumos)</span>
                          <span className="font-medium text-red-600">-{formatCurrency(custos)}</span>
                        </div>
                        <div className="flex justify-between py-3 border-b bg-muted/30 px-4 rounded">
                          <span className="font-medium text-foreground">= Lucro Bruto</span>
                          <span className="font-semibold text-foreground">{formatCurrency(receitaLiquida - custos)}</span>
                        </div>
                        <div className="flex justify-between py-3 border-b pl-4">
                          <span className="text-muted-foreground">(-) Despesas Operacionais</span>
                          <span className="font-medium text-red-600">-{formatCurrency(despesasOperacionais)}</span>
                        </div>
                        <div className={`flex justify-between py-4 px-4 rounded-lg ${lucroLiquido >= 0 ? 'bg-emerald-50 border border-emerald-200' : 'bg-red-50 border border-red-200'}`}>
                          <span className="font-bold text-lg text-foreground">
                            = {lucroLiquido >= 0 ? 'Lucro Líquido' : 'Prejuízo Líquido'}
                          </span>
                          <span className={`font-bold text-xl ${lucroLiquido >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                            {formatCurrency(Math.abs(lucroLiquido))}
                          </span>
                        </div>

                        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                          <p className="text-sm text-blue-700">
                            <strong>Dica:</strong> Para um DRE mais preciso, categorize suas transações usando as categorias
                            "Impostos", "Taxas", "Deduções", "Custos", "CMV", "Mercadorias" ou "Insumos" para
                            separar corretamente os valores de deduções e custos.
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>
          </main>
        </div>
      </div>

      {/* Modais */}
      <NovaEmpresaModal open={novaEmpresaOpen} onOpenChange={setNovaEmpresaOpen} />
      <NovaContaPagarModal
        open={novaContaPagarOpen}
        onOpenChange={setNovaContaPagarOpen}
        contaEditavel={contaPagarEditavel}
      />
      <NovaContaReceberModal
        open={novaContaReceberOpen}
        onOpenChange={setNovaContaReceberOpen}
        contaEditavel={contaReceberEditavel}
      />
      <NovoProdutoModal
        open={novoProdutoOpen}
        onOpenChange={setNovoProdutoOpen}
        produtoEditavel={produtoEditavel}
      />

      <Dialog open={Boolean(settleTarget)} onOpenChange={(v) => { if (!v) setSettleTarget(null); }}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{settleTarget?.kind === "payable" ? "Confirmar Pagamento" : "Confirmar Recebimento"}</DialogTitle>
            <DialogDescription>
              {settleTarget?.description} — R$ {(settleTarget?.amount || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid gap-2">
              <Label htmlFor="settle-account">Conta bancária</Label>
              <Select value={settleAccountId} onValueChange={setSettleAccountId}>
                <SelectTrigger id="settle-account">
                  <SelectValue placeholder="Selecione a conta" />
                </SelectTrigger>
                <SelectContent>
                  {accounts.map((acc) => (
                    <SelectItem key={acc.id} value={acc.id}>
                      {acc.name}{acc.is_corporate ? " (Empresa)" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="settle-date">Data da liquidação</Label>
              <Input id="settle-date" type="date" value={settleDate} onChange={(e) => setSettleDate(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSettleTarget(null)}>Cancelar</Button>
            <Button
              className="gradient-primary"
              disabled={!settleAccountId || settleCorporateItem.isPending}
              onClick={() => {
                if (!settleTarget || !settleAccountId) return;
                settleCorporateItem.mutate({
                  kind: settleTarget.kind,
                  id: settleTarget.id,
                  accountId: settleAccountId,
                  date: settleDate || localToday(),
                });
              }}
            >
              {settleCorporateItem.isPending ? "Processando..." : "Confirmar Baixa"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <MobileBottomNav />
    </SidebarProvider>
  );
}
