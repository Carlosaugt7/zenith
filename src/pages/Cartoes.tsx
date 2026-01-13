import { useState } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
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
    enabled: !!cartaoSelecionado?.id && verFaturaOpen
  });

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
      // 1. Buscar o usado atual
      const { data: card, error: fetchError } = await supabase
        .from('credit_cards')
        .select('used_amount')
        .eq('id', cardId)
        .single();

      if (fetchError) throw fetchError;

      const novoUsado = Number(card.used_amount || 0) + valor;

      // 2. Atualizar o usado do cartão
      const { error: updateError } = await supabase
        .from('credit_cards')
        .update({ used_amount: novoUsado })
        .eq('id', cardId);

      if (updateError) throw updateError;

      // 3. Tentar inserir na tabela card_expenses (se existir)
      try {
        await supabase
          .from('card_expenses')
          .insert({
            credit_card_id: cardId,
            description: descricao,
            amount: valor,
            date: new Date(data).toISOString(),
            installments: parcelas,
            family_id: familyId
          });
      } catch (e) {
        console.log("card_expenses table issue or column missing");
      }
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
    mutationFn: async ({ gastoId, cardId, descricao, valor, valorAntigo, data, parcelas }: {
      gastoId: string; cardId: string; descricao: string; valor: number; valorAntigo: number; data: string; parcelas: number
    }) => {
      // 1. Atualizar o gasto
      const { error: updateExpenseError } = await supabase
        .from('card_expenses')
        .update({
          description: descricao,
          amount: valor,
          date: new Date(data).toISOString(),
          installments: parcelas
        })
        .eq('id', gastoId);

      if (updateExpenseError) throw updateExpenseError;

      // 2. Atualizar o usado do cartão (diferença)
      const { data: card } = await supabase
        .from('credit_cards')
        .select('used_amount')
        .eq('id', cardId)
        .single();

      const diferenca = valor - valorAntigo;
      const novoUsado = Number(card?.used_amount || 0) + diferenca;

      await supabase
        .from('credit_cards')
        .update({ used_amount: novoUsado })
        .eq('id', cardId);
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
    mutationFn: async ({ gastoId, cardId, valor }: { gastoId: string; cardId: string; valor: number }) => {
      const { error: deleteError } = await supabase
        .from('card_expenses')
        .delete()
        .eq('id', gastoId);

      if (deleteError) throw deleteError;

      const { data: card } = await supabase
        .from('credit_cards')
        .select('used_amount')
        .eq('id', cardId)
        .single();

      const novoUsado = Math.max(0, Number(card?.used_amount || 0) - valor);

      await supabase
        .from('credit_cards')
        .update({ used_amount: novoUsado })
        .eq('id', cardId);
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
    mutationFn: async (cardId: string) => {
      const { error } = await supabase
        .from('credit_cards')
        .update({ used_amount: 0 })
        .eq('id', cardId);

      if (error) throw error;

      try {
        await supabase
          .from('card_expenses')
          .delete()
          .eq('credit_card_id', cardId);
      } catch (e) {
        console.log("card_expenses table issue");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['credit_cards'] });
      queryClient.invalidateQueries({ queryKey: ['card_expenses'] });
      toast({ title: "Fatura paga!", description: "A fatura foi quitada com sucesso." });
      setVerFaturaOpen(false);
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    }
  });

  const corrigirSaldo = useMutation({
    mutationFn: async ({ cardId, valor }: { cardId: string; valor: number }) => {
      const { data: card } = await supabase
        .from('credit_cards')
        .select('used_amount')
        .eq('id', cardId)
        .single();

      const novoUsado = Math.max(0, Number(card?.used_amount || 0) - valor);

      const { error } = await supabase
        .from('credit_cards')
        .update({ used_amount: novoUsado })
        .eq('id', cardId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['credit_cards'] });
      toast({ title: "Saldo corrigido", description: "O valor foi removido da fatura." });
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    }
  });

  const handleExcluirSaldoManual = (valor: number) => {
    if (confirm(`Deseja remover este saldo anterior de R$ ${valor.toLocaleString('pt-BR')}?`)) {
      corrigirSaldo.mutate({
        cardId: cartaoSelecionado.id,
        valor: valor
      });
    }
  };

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
      excluirGasto.mutate({
        gastoId: gasto.id,
        cardId: cartaoSelecionado.id,
        valor: Number(gasto.amount)
      });
    }
  };

  const handleSubmitGasto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cartaoSelecionado || !gastoValor || !gastoData) return;

    if (gastoParaEditar) {
      atualizarGasto.mutate({
        gastoId: gastoParaEditar.id,
        cardId: cartaoSelecionado.id,
        descricao: gastoDescricao || "Gasto no cartão",
        valor: parseFloat(gastoValor),
        valorAntigo: Number(gastoParaEditar.amount),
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
    setVerFaturaOpen(true);
  };

  const handleConfirmarPagamento = () => {
    if (!cartaoSelecionado) return;
    if (confirm(`Deseja confirmar o pagamento da fatura de R$ ${cartaoSelecionado.usado.toLocaleString('pt-BR')}?`)) {
      pagarFatura.mutate(cartaoSelecionado.id);
    }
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
          <main className="flex-1 p-6 overflow-auto">
            <div className="max-w-7xl mx-auto space-y-6">
              {/* Header */}
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-display font-bold text-foreground">Cartões</h1>
                  <p className="text-muted-foreground">Gerencie seus cartões de crédito</p>
                </div>
                <Button
                  className="gradient-primary text-primary-foreground shadow-primary"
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
                  <CardContent className="p-8 text-center">
                    <CreditCard className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                    <p className="text-muted-foreground mb-4">Nenhum cartão cadastrado</p>
                    <Button onClick={() => setNovoCartaoOpen(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Adicionar Cartão
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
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
                        <div className={`bg-gradient-to-br ${bgGradient} rounded-2xl p-6 text-white mb-4 shadow-lg group relative hover:shadow-xl transition-all duration-300 hover:-translate-y-1`}>
                          <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-white hover:bg-white/20 hover:text-white"
                              onClick={() => handleEditarCartao(cartao)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-white hover:bg-white/20 hover:text-white"
                              onClick={() => handleExcluirCartao(cartao.id, cartao.nome)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                          <div className="flex justify-between items-start mb-8">
                            <div>
                              <p className="text-white/80 text-sm font-medium">Cartão de Crédito</p>
                              <p className="font-bold text-lg tracking-wide">{cartao.nome}</p>
                            </div>
                            <div className="p-2 bg-white/10 rounded-lg backdrop-blur-sm">
                              <CreditCard className="h-6 w-6 text-white" />
                            </div>
                          </div>
                          <p className="text-xl tracking-[0.15em] mb-6 font-mono opacity-90">{cartao.numero}</p>
                          <div className="flex justify-between items-end">
                            <div>
                              <p className="text-white/60 text-xs uppercase tracking-wider mb-1">Vencimento</p>
                              <p className="font-medium">Dia {cartao.vencimento}</p>
                            </div>
                            <Button
                              size="sm"
                              variant="secondary"
                              className="bg-white/20 hover:bg-white/30 text-white border-0 backdrop-blur-sm"
                              onClick={() => handleAbrirNovoGasto(cartao)}
                            >
                              <ShoppingCart className="h-4 w-4 mr-1" />
                              Novo Gasto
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

              {/* Resumo */}
              <div className="grid gap-4 md:grid-cols-3 mt-6">
                <Card className="bg-gradient-to-br from-red-50 to-pink-50 border-red-100 shadow-sm">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-red-100 flex items-center justify-center">
                        <CreditCard className="h-6 w-6 text-red-600" />
                      </div>
                      <div>
                        <p className="text-sm text-red-700 font-medium">Total de Faturas</p>
                        <p className="text-2xl font-bold text-red-800">
                          R$ {cartoes.reduce((acc, c) => acc + c.usado, 0).toLocaleString('pt-BR')}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-100 shadow-sm">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
                        <Wallet className="h-6 w-6 text-emerald-600" />
                      </div>
                      <div>
                        <p className="text-sm text-emerald-700 font-medium">Limite Total</p>
                        <p className="text-2xl font-bold text-emerald-800">
                          R$ {cartoes.reduce((acc, c) => acc + c.limite, 0).toLocaleString('pt-BR')}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-100 shadow-sm">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                        <Calendar className="h-6 w-6 text-blue-600" />
                      </div>
                      <div>
                        <p className="text-sm text-blue-700 font-medium">Próximo Vencimento</p>
                        <p className="text-2xl font-bold text-blue-800">Dia {proximoVencimento}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </main>
        </div>
      </div>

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
                {/* Diferença de Saldo (Saldo Anterior) */}
                {diferencaSaldo > 0.01 && (
                  <div className="flex items-center justify-between p-3 rounded-lg bg-orange-500/10 border border-orange-500/20 group">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-orange-600 dark:text-orange-400">Saldo Anterior / Ajuste</p>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Sem registro detalhado
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-destructive">
                        - R$ {diferencaSaldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </p>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => handleExcluirSaldoManual(diferencaSaldo)}
                      >
                        <Trash className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}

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
          <DialogFooter>
            <Button variant="outline" onClick={() => setVerFaturaOpen(false)}>
              Fechar
            </Button>
            <Button
              className="gradient-primary"
              onClick={handleConfirmarPagamento}
              disabled={!cartaoSelecionado?.usado || cartaoSelecionado?.usado === 0}
            >
              Confirmar Pagamento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
}
