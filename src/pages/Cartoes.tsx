import { useState } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, CreditCard, Calendar, TrendingUp, Trash2, Pencil, ShoppingCart, Eye, MoreVertical, Trash } from "lucide-react";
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
        cor: card.color || "from-gray-600 to-gray-400"
      }));
    }
  });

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
                  {cartoes.map((cartao, index) => (
                    <motion.div
                      key={cartao.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      {/* Visual Card */}
                      <div className={`bg-gradient-to-br ${cartao.cor} rounded-2xl p-6 text-white mb-4 shadow-lg group relative`}>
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
                            <p className="text-white/80 text-sm">Cartão de Crédito</p>
                            <p className="font-bold text-lg">{cartao.nome}</p>
                          </div>
                          <CreditCard className="h-8 w-8 text-white/80" />
                        </div>
                        <p className="text-xl tracking-widest mb-4">{cartao.numero}</p>
                        <div className="flex justify-between items-end">
                          <div>
                            <p className="text-white/60 text-xs">Vencimento</p>
                            <p className="font-medium">Dia {cartao.vencimento}</p>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="secondary"
                              className="bg-white/20 hover:bg-white/30 text-white border-0"
                              onClick={() => handleAbrirNovoGasto(cartao)}
                            >
                              <ShoppingCart className="h-4 w-4 mr-1" />
                              Gasto
                            </Button>
                          </div>
                        </div>
                      </div>

                      {/* Info Card */}
                      <Card>
                        <CardContent className="p-4 space-y-4">
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Limite utilizado</span>
                            <span className="text-sm font-medium">
                              {cartao.limite > 0 ? Math.round((cartao.usado / cartao.limite) * 100) : 0}%
                            </span>
                          </div>
                          <Progress value={cartao.limite > 0 ? (cartao.usado / cartao.limite) * 100 : 0} className="h-2" />
                          <div className="flex justify-between text-sm">
                            <div>
                              <p className="text-muted-foreground">Usado</p>
                              <p className="font-semibold text-foreground">R$ {cartao.usado.toLocaleString('pt-BR')}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-muted-foreground">Disponível</p>
                              <p className="font-semibold text-success">R$ {(cartao.limite - cartao.usado).toLocaleString('pt-BR')}</p>
                            </div>
                          </div>
                          <Button
                            className="w-full"
                            variant="outline"
                            onClick={() => handleVerFatura(cartao)}
                            disabled={cartao.usado === 0}
                          >
                            Pagar Fatura
                          </Button>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              )}

              {/* Resumo */}
              <div className="grid gap-4 md:grid-cols-3">
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                        <CreditCard className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Total de Faturas</p>
                        <p className="text-xl font-bold text-foreground">
                          R$ {cartoes.reduce((acc, c) => acc + c.usado, 0).toLocaleString('pt-BR')}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-success/20 flex items-center justify-center">
                        <TrendingUp className="h-5 w-5 text-success" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Limite Total</p>
                        <p className="text-xl font-bold text-foreground">
                          R$ {cartoes.reduce((acc, c) => acc + c.limite, 0).toLocaleString('pt-BR')}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-accent/20 flex items-center justify-center">
                        <Calendar className="h-5 w-5 text-accent" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Próximo Vencimento</p>
                        <p className="text-xl font-bold text-foreground">Dia {proximoVencimento}</p>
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
