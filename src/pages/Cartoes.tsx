import { useState, useEffect } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { MobileBottomNav } from "@/components/navigation/MobileBottomNav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, CreditCard, Calendar, TrendingUp, Trash2, Pencil, ShoppingCart, Eye, MoreVertical, Trash, Wallet } from "lucide-react";
import { motion } from "framer-motion";
import { Progress } from "@/components/ui/progress";
import { NovoCartaoModal } from "@/components/modals/NovoCartaoModal";
import { toast } from "@/hooks/use-toast";
import { useFamily } from "@/hooks/useFamily";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { localToday } from "@/lib/financial-period";

export default function Cartoes() {
  const queryClient = useQueryClient();
  const { familyId } = useFamily();
  const [novoCartaoOpen, setNovoCartaoOpen] = useState(false);
  const [cartaoParaEditar, setCartaoParaEditar] = useState<any>(null);
  const [gastoModalOpen, setGastoModalOpen] = useState(false);
  const [cartaoSelecionado, setCartaoSelecionado] = useState<any>(null);
  const [gastoDescricao, setGastoDescricao] = useState("");
  const [gastoValor, setGastoValor] = useState("");
  const [gastoData, setGastoData] = useState("");
  const [gastoParcela, setGastoParcela] = useState("1");
  const [gastoParaEditar, setGastoParaEditar] = useState<any>(null);
  const [pagarFaturaOpen, setPagarFaturaOpen] = useState(false);
  const [verFaturaOpen, setVerFaturaOpen] = useState(false);
  const [invoiceAccountId, setInvoiceAccountId] = useState("");
  const [invoiceMonth, setInvoiceMonth] = useState(localToday().slice(0, 7));
  const [invoicePayDate, setInvoicePayDate] = useState(localToday());
  const [invoicePayAmount, setInvoicePayAmount] = useState("");

  const { data: accounts = [] } = useQuery({
    queryKey: ['accounts'],
    queryFn: async () => {
      const { data, error } = await supabase.from('accounts').select('id, name').order('name');
      if (error) throw error;
      return data || [];
    },
  });

  const { data: cartoes = [] } = useQuery({
    queryKey: ['credit_cards'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('credit_cards')
        .select('*');

      if (error) {
        console.error("Erro ao buscar cartões:", error);
        return [];
      }
      return data.map(card => ({
        id: card.id,
        nome: card.name,
        numero: card.number || "**** **** **** ****",
        limite: Number(card.limit_amount),
        usado: Number(card.used_amount || 0),
        vencimento: card.due_day,
        cor: card.color || "from-slate-700 to-slate-900" // Cor padrão mais elegante
      }));
    }
  });

  // Cores suaves para cartões (para rotação visual se sem cor definida)
  const cardColorPalette = [
    { bg: "from-slate-800 to-slate-600", border: "border-slate-700", text: "text-slate-100", progress: "bg-slate-400" },
    { bg: "from-violet-600 to-purple-600", border: "border-violet-500", text: "text-violet-50", progress: "bg-violet-300" },
    { bg: "from-orange-500 to-amber-500", border: "border-orange-400", text: "text-orange-50", progress: "bg-orange-200" },
    { bg: "from-blue-600 to-blue-500", border: "border-blue-400", text: "text-blue-50", progress: "bg-blue-300" },
    { bg: "from-emerald-600 to-teal-600", border: "border-emerald-500", text: "text-emerald-50", progress: "bg-emerald-300" },
    { bg: "from-rose-600 to-pink-600", border: "border-rose-500", text: "text-rose-50", progress: "bg-rose-300" },
  ];

  // Buscar gastos do cartão selecionado
  const { data: gastosDoCartao = [] } = useQuery({
    queryKey: ['card_expenses', cartaoSelecionado?.id],
    queryFn: async () => {
      if (!cartaoSelecionado?.id) return [];

      const { data, error } = await supabase
        .from('card_expenses')
        .select('*')
        .eq('credit_card_id', cartaoSelecionado.id)
        .order('date', { ascending: false });

      if (error) {
        console.log("Erro ao buscar gastos (tabela pode não existir):", error);
        return [];
      }
      return data || [];
    },
    enabled: !!cartaoSelecionado?.id && verFaturaOpen,
    staleTime: 0 // Always fetch fresh data for expenses
  });

  // Effect to refresh card data when invoice modal opens to ensure trigger updates are reflected
  useEffect(() => {
    if (verFaturaOpen) {
      queryClient.invalidateQueries({ queryKey: ['credit_cards'] });
    }
  }, [verFaturaOpen, queryClient]);

  const deleteCard = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('credit_cards').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['credit_cards'] });
      toast({ title: "Cartão excluído", description: "O cartão foi removido com sucesso." });
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    }
  });

  const registrarGasto = useMutation({
    mutationFn: async ({ cardId, descricao, valor, data, parcelas }: { cardId: string; descricao: string; valor: number; data: string; parcelas: number }) => {
      // Inserir na tabela card_expenses (A trigger no banco atualizará o saldo do cartão)
      const { error } = await supabase
        .from('card_expenses')
        .insert({
          credit_card_id: cardId,
          description: descricao,
          amount: valor,
          date: new Date(data).toISOString(),
          installments: parcelas,
          family_id: familyId
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['credit_cards'] });
      queryClient.invalidateQueries({ queryKey: ['card_expenses'] });
      toast({ title: "Gasto registrado", description: "O gasto foi adicionado à fatura do cartão." });
      closeGastoModal();
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    }
  });

  const atualizarGasto = useMutation({
    mutationFn: async ({ gastoId, descricao, valor, data, parcelas }: {
      gastoId: string; descricao: string; valor: number; data: string; parcelas: number
    }) => {
      // Atualizar o gasto (A trigger no banco atualizará o saldo do cartão)
      const { error } = await supabase
        .from('card_expenses')
        .update({
          description: descricao,
          amount: valor,
          date: new Date(data).toISOString(),
          installments: parcelas
        })
        .eq('id', gastoId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['credit_cards'] });
      queryClient.invalidateQueries({ queryKey: ['card_expenses'] });
      toast({ title: "Gasto atualizado", description: "O gasto foi atualizado com sucesso." });
      closeGastoModal();
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    }
  });

  const excluirGasto = useMutation({
    mutationFn: async (gastoId: string) => {
      const { error } = await supabase
        .from('card_expenses')
        .delete()
        .eq('id', gastoId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['credit_cards'] });
      queryClient.invalidateQueries({ queryKey: ['card_expenses'] });
      toast({ title: "Gasto excluído", description: "O gasto foi removido da fatura." });
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    }
  });

  const pagarFatura = useMutation({
    mutationFn: async (payload: { cardId: string; referenceMonth: string; accountId: string; amount: number; paymentDate: string }) => {
      const { error } = await supabase.rpc('rpc_pay_credit_card_invoice', {
        p_credit_card_id: payload.cardId,
        p_reference_month: payload.referenceMonth,
        p_account_id: payload.accountId,
        p_amount: payload.amount,
        p_payment_date: payload.paymentDate,
        p_idempotency_key: crypto.randomUUID(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['credit_cards'] });
      queryClient.invalidateQueries({ queryKey: ['card_expenses'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-balances'] });
      queryClient.invalidateQueries({ queryKey: ['reports-summary'] });
      queryClient.invalidateQueries({ queryKey: ['cash-flow'] });
      toast({
        title: "Fatura paga!",
        description: "Pagamento lançado no caixa bancário preservando o histórico de compras.",
      });
      setVerFaturaOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Erro ao pagar fatura",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  /* handleExcluirSaldoManual removido pois a correção é automática via BD */

  const closeGastoModal = () => {
    setGastoModalOpen(false);
    setGastoDescricao("");
    setGastoValor("");
    setGastoData("");
    setGastoParcela("1");
    setGastoParaEditar(null);
  };

  const handleExcluirCartao = (id: string, nome: string) => {
    if (confirm(`Tem certeza que deseja excluir o cartão ${nome}?`)) {
      deleteCard.mutate(id);
    }
  };

  const handleEditarCartao = (cartao: any) => {
    setCartaoParaEditar(cartao);
    setNovoCartaoOpen(true);
  };

  const handleAbrirNovoGasto = (cartao: any) => {
    setCartaoSelecionado(cartao);
    setGastoParaEditar(null);
    setGastoDescricao("");
    setGastoValor("");
    setGastoParcela("1");
    setGastoData(new Date().toISOString().split('T')[0]);
    setGastoModalOpen(true);
  };

  const handleEditarGasto = (gasto: any) => {
    setGastoParaEditar(gasto);
    setGastoDescricao(gasto.description);
    setGastoValor(gasto.amount.toString());
    setGastoData(new Date(gasto.date).toISOString().split('T')[0]);
    setGastoParcela(gasto.installments ? gasto.installments.toString() : "1");
    setGastoModalOpen(true);
  };

  const handleExcluirGasto = (gasto: any) => {
    if (confirm(`Tem certeza que deseja excluir "${gasto.description}"?`)) {
      excluirGasto.mutate(gasto.id);
    }
  };

  const handleSubmitGasto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cartaoSelecionado || !gastoValor || !gastoData) return;

    if (gastoParaEditar) {
      atualizarGasto.mutate({
        gastoId: gastoParaEditar.id,
        // cardId não é mais necessário na mutation, mas mantemos o contexto se precisar
        descricao: gastoDescricao || "Gasto no cartão",
        valor: parseFloat(gastoValor),
        // valorAntigo removed
        data: gastoData,
        parcelas: parseInt(gastoParcela)
      });
    } else {
      registrarGasto.mutate({
        cardId: cartaoSelecionado.id,
        descricao: gastoDescricao || "Gasto no cartão",
        valor: parseFloat(gastoValor),
        data: gastoData,
        parcelas: parseInt(gastoParcela)
      });
    }
  };

  const handleVerFatura = (cartao: any) => {
    setCartaoSelecionado(cartao);
    setInvoiceMonth(localToday().slice(0, 7));
    setInvoicePayDate(localToday());
    setInvoicePayAmount(String(cartao.usado || 0));
    setInvoiceAccountId(accounts[0]?.id || "");
    setVerFaturaOpen(true);
  };

  const handleConfirmarPagamento = () => {
    if (!cartaoSelecionado) return;
    const amount = parseFloat(invoicePayAmount);
    if (!invoiceAccountId) {
      toast({ title: "Conta obrigatória", description: "Selecione a conta bancária para o pagamento.", variant: "destructive" });
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      toast({ title: "Valor inválido", description: "Informe um valor maior que zero.", variant: "destructive" });
      return;
    }
    pagarFatura.mutate({
      cardId: cartaoSelecionado.id,
      referenceMonth: invoiceMonth,
      accountId: invoiceAccountId,
      amount,
      paymentDate: invoicePayDate || localToday(),
    });
  };

  const proximoVencimento = cartoes.length > 0
    ? Math.min(...cartoes.map(c => c.vencimento || 99))
    : "-";

  // Calcular diferença de saldo
  const totalGastos = gastosDoCartao.reduce((acc: number, g: any) => acc + Number(g.amount), 0);
  const diferencaSaldo = Math.max(0, (cartaoSelecionado?.usado || 0) - totalGastos);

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
                  <h1 className="text-xl md:text-2xl font-display font-bold text-foreground">Cartões</h1>
                  <p className="text-sm md:text-base text-muted-foreground">Gerencie seus cartões de crédito</p>
                </div>
                <Button
                  className="gradient-primary text-primary-foreground shadow-primary w-full sm:w-auto touch-manipulation"
                  onClick={() => {
                    setCartaoParaEditar(null);
                    setNovoCartaoOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Cartão
                </Button>
              </div>

              {/* Cards */}
              {cartoes.length === 0 ? (
                <Card>
                  <CardContent className="p-6 md:p-8 text-center">
                    <CreditCard className="h-10 w-10 md:h-12 md:w-12 mx-auto mb-4 text-muted-foreground" />
                    <p className="text-muted-foreground mb-4">Nenhum cartão cadastrado</p>
                    <Button onClick={() => setNovoCartaoOpen(true)} className="touch-manipulation">
                      <Plus className="h-4 w-4 mr-2" />
                      Adicionar Cartão
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4 md:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                  {cartoes.map((cartao, index) => {
                    const colors = cardColorPalette[index % cardColorPalette.length];
                    // Usar a cor do banco se definida, senão usar a paleta rotativa baseada no índice
                    const bgGradient = cartao.cor && cartao.cor.includes('from-') ? cartao.cor : colors.bg;

                    return (
                      <motion.div
                        key={cartao.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                      >
                        {/* Visual Card */}
                        <div className={`bg-gradient-to-br ${bgGradient} rounded-2xl p-4 md:p-6 text-white mb-3 md:mb-4 shadow-lg group relative hover:shadow-xl transition-all duration-300 hover:-translate-y-1 active:scale-[0.98] touch-manipulation`}>
                          <div className="absolute top-3 md:top-4 right-3 md:right-4 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-white hover:bg-white/20 hover:text-white touch-manipulation"
                              onClick={() => handleEditarCartao(cartao)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-white hover:bg-white/20 hover:text-white touch-manipulation"
                              onClick={() => handleExcluirCartao(cartao.id, cartao.nome)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                          <div className="flex justify-between items-start mb-6 md:mb-8">
                            <div>
                              <p className="text-white/80 text-xs md:text-sm font-medium">Cartão de Crédito</p>
                              <p className="font-bold text-base md:text-lg tracking-wide">{cartao.nome}</p>
                            </div>
                            <div className="p-2 bg-white/10 rounded-lg backdrop-blur-sm hidden sm:block">
                              <CreditCard className="h-6 w-6 text-white" />
                            </div>
                          </div>
                          <p className="text-lg md:text-xl tracking-[0.15em] mb-4 md:mb-6 font-mono opacity-90">{cartao.numero}</p>
                          <div className="flex justify-between items-end gap-2">
                            <div>
                              <p className="text-white/60 text-[10px] md:text-xs uppercase tracking-wider mb-0.5 md:mb-1">Vencimento</p>
                              <p className="font-medium text-sm md:text-base">Dia {cartao.vencimento}</p>
                            </div>
                            <Button
                              size="sm"
                              variant="secondary"
                              className="bg-white/20 hover:bg-white/30 text-white border-0 backdrop-blur-sm touch-manipulation text-xs md:text-sm"
                              onClick={() => handleAbrirNovoGasto(cartao)}
                            >
                              <ShoppingCart className="h-3.5 w-3.5 md:h-4 md:w-4 mr-1" />
                              <span className="hidden xs:inline">Novo </span>Gasto
                            </Button>
                          </div>
                        </div>

                        {/* Info Card */}
                        <Card className="hover:shadow-md transition-shadow -mt-2 z-0 relative pt-2 border-t-0 rounded-t-none">
                          <CardContent className="p-5 space-y-4">
                            <div className="space-y-2">
                              <div className="flex justify-between items-center text-sm">
                                <span className="text-muted-foreground font-medium">Limite utilizado</span>
                                <span className={`font-bold ${cartao.usado > cartao.limite ? 'text-destructive' : 'text-primary'}`}>
                                  {cartao.limite > 0 ? Math.round((cartao.usado / cartao.limite) * 100) : 0}%
                                </span>
                              </div>
                              <Progress value={cartao.limite > 0 ? (cartao.usado / cartao.limite) * 100 : 0} className="h-2.5 bg-secondary/50" />
                            </div>

                            <div className="grid grid-cols-2 gap-4 text-sm pt-2">
                              <div className="p-2 rounded-lg bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/20">
                                <p className="text-xs text-red-600 dark:text-red-400 font-medium mb-1">Fatura Atual</p>
                                <p className="font-bold text-red-700 dark:text-red-300">
                                  R$ {cartao.usado.toLocaleString('pt-BR')}
                                </p>
                              </div>
                              <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-900/20 text-right">
                                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium mb-1">Disponível</p>
                                <p className="font-bold text-emerald-700 dark:text-emerald-300">
                                  R$ {(cartao.limite - cartao.usado).toLocaleString('pt-BR')}
                                </p>
                              </div>
                            </div>

                            <Button
                              className="w-full"
                              variant={cartao.usado > 0 ? "default" : "outline"}
                              onClick={() => handleVerFatura(cartao)}
                              disabled={cartao.usado === 0}
                            >
                              {cartao.usado > 0 ? "Ver Fatura & Pagar" : "Fatura Zerada"}
                            </Button>
                          </CardContent>
                        </Card>
                      </motion.div>
                    )
                  })}
                </div>
              )}

              {/* Resumo - Horizontal scrollable on mobile */}
              <div className="flex md:grid gap-3 md:gap-4 md:grid-cols-3 mt-4 md:mt-6 overflow-x-auto scrollbar-hide -mx-4 px-4 md:mx-0 md:px-0 scroll-snap-x">
                <Card className="bg-gradient-to-br from-red-50 to-pink-50 border-red-100 shadow-sm min-w-[260px] md:min-w-0 scroll-snap-item">
                  <CardContent className="p-4 md:p-6">
                    <div className="flex items-center gap-3 md:gap-4">
                      <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
                        <CreditCard className="h-5 w-5 md:h-6 md:w-6 text-red-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs md:text-sm text-red-700 font-medium truncate">Total Faturas</p>
                        <p className="text-xl md:text-2xl font-bold text-red-800">
                          R$ {cartoes.reduce((acc, c) => acc + c.usado, 0).toLocaleString('pt-BR')}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-100 shadow-sm min-w-[260px] md:min-w-0 scroll-snap-item">
                  <CardContent className="p-4 md:p-6">
                    <div className="flex items-center gap-3 md:gap-4">
                      <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                        <Wallet className="h-5 w-5 md:h-6 md:w-6 text-emerald-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs md:text-sm text-emerald-700 font-medium truncate">Limite Global</p>
                        <p className="text-xl md:text-2xl font-bold text-emerald-800">
                          R$ {cartoes.reduce((acc, c) => acc + c.limite, 0).toLocaleString('pt-BR')}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-100 shadow-sm min-w-[260px] md:min-w-0 scroll-snap-item">
                  <CardContent className="p-4 md:p-6">
                    <div className="flex items-center gap-3 md:gap-4">
                      <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
                        <Calendar className="h-5 w-5 md:h-6 md:w-6 text-blue-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs md:text-sm text-blue-700 font-medium truncate">Próximo Venc.</p>
                        <p className="text-xl md:text-2xl font-bold text-blue-800">Dia {proximoVencimento}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />

      {/* Modal Novo/Editar Cartão */}
      <NovoCartaoModal
        open={novoCartaoOpen}
        onOpenChange={(val) => {
          setNovoCartaoOpen(val);
          if (!val) setCartaoParaEditar(null);
        }}
        cartaoEditavel={cartaoParaEditar}
      />

      {/* Modal Registrar/Editar Gasto */}
      <Dialog open={gastoModalOpen} onOpenChange={(val) => { if (!val) closeGastoModal(); else setGastoModalOpen(val); }}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>{gastoParaEditar ? "Editar Gasto" : "Registrar Gasto"}</DialogTitle>
            <DialogDescription>
              {cartaoSelecionado?.nome} - Disponível: R$ {((cartaoSelecionado?.limite || 0) - (cartaoSelecionado?.usado || 0)).toLocaleString('pt-BR')}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitGasto}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="gastoData">Data da Compra</Label>
                <Input
                  id="gastoData"
                  type="date"
                  value={gastoData}
                  onChange={(e) => setGastoData(e.target.value)}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="gastoDescricao">Descrição</Label>
                <Input
                  id="gastoDescricao"
                  placeholder="Ex: Compra no supermercado"
                  value={gastoDescricao}
                  onChange={(e) => setGastoDescricao(e.target.value)}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="gastoValor">Valor (Total)</Label>
                <Input
                  id="gastoValor"
                  type="number"
                  step="0.01"
                  placeholder="0,00"
                  value={gastoValor}
                  onChange={(e) => setGastoValor(e.target.value)}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="gastoParcela">Parcelas</Label>
                <Select value={gastoParcela} onValueChange={setGastoParcela}>
                  <SelectTrigger id="gastoParcela">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">À vista (1x)</SelectItem>
                    {[...Array(11)].map((_, i) => (
                      <SelectItem key={i + 2} value={(i + 2).toString()}>
                        {i + 2}x
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeGastoModal}>
                Cancelar
              </Button>
              <Button type="submit" className="gradient-primary" disabled={registrarGasto.isPending || atualizarGasto.isPending}>
                {(registrarGasto.isPending || atualizarGasto.isPending) ? "Salvando..." : (gastoParaEditar ? "Salvar" : "Registrar")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Ver Fatura */}
      <Dialog open={verFaturaOpen} onOpenChange={setVerFaturaOpen}>
        <DialogContent className="sm:max-w-[500px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Fatura - {cartaoSelecionado?.nome}</DialogTitle>
            <DialogDescription>
              Total: R$ {(cartaoSelecionado?.usado || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {gastosDoCartao.length === 0 && diferencaSaldo < 0.01 ? (
              <div className="text-center py-8 text-muted-foreground">
                <ShoppingCart className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>Nenhum gasto registrado nesta fatura.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Diferença de Saldo (Saldo Anterior) removido pois agora é sincronizado automaticamente */}

                {/* Gastos Normais */}
                {gastosDoCartao.map((gasto: any) => (
                  <div key={gasto.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50 group">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{gasto.description}</p>
                        {gasto.installments > 1 && (
                          <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                            {gasto.installments}x
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {new Date(gasto.date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-destructive">
                        - R$ {Number(gasto.amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </p>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => { setVerFaturaOpen(false); handleEditarGasto(gasto); }}>
                            <Pencil className="mr-2 h-4 w-4" />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={() => handleExcluirGasto(gasto)}
                          >
                            <Trash className="mr-2 h-4 w-4" />
                            Excluir
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          {cartaoSelecionado?.usado > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t pt-3">
              <div className="grid gap-1.5">
                <Label htmlFor="inv-account">Conta pagadora</Label>
                <Select value={invoiceAccountId} onValueChange={setInvoiceAccountId}>
                  <SelectTrigger id="inv-account">
                    <SelectValue placeholder="Selecione a conta" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts.map((acc) => (
                      <SelectItem key={acc.id} value={acc.id}>{acc.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="inv-amount">Valor a pagar (R$)</Label>
                <Input id="inv-amount" type="number" step="0.01" min="0.01" value={invoicePayAmount} onChange={(e) => setInvoicePayAmount(e.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="inv-month">Ciclo (YYYY-MM)</Label>
                <Input id="inv-month" type="month" value={invoiceMonth} onChange={(e) => setInvoiceMonth(e.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="inv-date">Data do pagamento</Label>
                <Input id="inv-date" type="date" value={invoicePayDate} onChange={(e) => setInvoicePayDate(e.target.value)} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setVerFaturaOpen(false)}>
              Fechar
            </Button>
            <Button
              className="gradient-primary"
              onClick={handleConfirmarPagamento}
              disabled={!cartaoSelecionado?.usado || cartaoSelecionado?.usado === 0 || pagarFatura.isPending}
            >
              {pagarFatura.isPending ? "Pagando..." : "Pagar Fatura (Caixa)"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
}
