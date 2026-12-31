import { useState } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { MobileBottomNav } from "@/components/navigation/MobileBottomNav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Users, UserPlus, Crown, Eye, Trash2, Wallet, MoreVertical, Pencil, Trash, TrendingDown } from "lucide-react";
import { motion } from "framer-motion";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ConvidarMembroModal } from "@/components/modals/ConvidarMembroModal";
import { NovaContaModal } from "@/components/modals/NovaContaModal";
import { toast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

// Cores suaves para membros
const memberColors = [
  { bg: "bg-blue-50", border: "border-blue-200", avatar: "bg-blue-500" },
  { bg: "bg-emerald-50", border: "border-emerald-200", avatar: "bg-emerald-500" },
  { bg: "bg-purple-50", border: "border-purple-200", avatar: "bg-purple-500" },
  { bg: "bg-amber-50", border: "border-amber-200", avatar: "bg-amber-500" },
  { bg: "bg-rose-50", border: "border-rose-200", avatar: "bg-rose-500" },
  { bg: "bg-cyan-50", border: "border-cyan-200", avatar: "bg-cyan-500" },
];

// Cores suaves para contas
const accountColors = [
  { bg: "from-blue-50 to-indigo-50", border: "border-blue-200", icon: "text-blue-600" },
  { bg: "from-emerald-50 to-teal-50", border: "border-emerald-200", icon: "text-emerald-600" },
  { bg: "from-purple-50 to-violet-50", border: "border-purple-200", icon: "text-purple-600" },
  { bg: "from-amber-50 to-yellow-50", border: "border-amber-200", icon: "text-amber-600" },
  { bg: "from-rose-50 to-pink-50", border: "border-rose-200", icon: "text-rose-600" },
  { bg: "from-cyan-50 to-sky-50", border: "border-cyan-200", icon: "text-cyan-600" },
];

export default function Familia() {
  const queryClient = useQueryClient();
  const [convidarOpen, setConvidarOpen] = useState(false);
  const [novaContaOpen, setNovaContaOpen] = useState(false);
  const [contaParaEditar, setContaParaEditar] = useState<any>(null);

  // Buscar transações para calcular gastos
  const { data: transactions = [] } = useQuery({
    queryKey: ['transactions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('transactions')
        .select('*');
      if (error) throw error;
      return data;
    }
  });

  // Buscar todos os membros da mesma família (tabela profiles)
  const { data: membros = [] } = useQuery({
    queryKey: ['family-members'],
    queryFn: async () => {
      // Primeiro, pegar o family_id do usuário logado
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data: profile } = await supabase
        .from('profiles')
        .select('family_id')
        .eq('id', user.id)
        .single();

      if (!profile?.family_id) return [];

      // Buscar todos os membros da mesma família
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('family_id', profile.family_id);

      if (error) throw error;

      return data.map(m => ({
        id: m.id,
        nome: m.full_name || m.email.split('@')[0],
        email: m.email,
        role: m.role || 'membro',
        gastos: 0,
        saldo: 0,
        status: 'active'
      }));
    }
  });

  // Buscar contas da família
  const { data: accounts = [], isLoading: isLoadingAccounts } = useQuery({
    queryKey: ['accounts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('accounts')
        .select('*')
        .order('name');
      if (error) throw error;
      return data;
    }
  });

  // Calcular saldo total (Orçamento Familiar)
  const saldoTotal = accounts.reduce((acc, conta) => acc + Number(conta.balance || 0), 0);

  // Calcular gastos do mês
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const gastosMes = transactions
    .filter((t: any) => t.type === 'expense' && new Date(t.date) >= startOfMonth)
    .reduce((acc: number, t: any) => acc + Number(t.amount || 0), 0);

  // Função para verificar se o nome da conta contém o nome do membro
  const contaPertenceAoMembro = (nomeConta: string, nomeMembro: string) => {
    const nomeContaLower = nomeConta.toLowerCase();
    const nomeMembroLower = nomeMembro.toLowerCase();
    // Pegar apenas o primeiro nome do membro para comparação
    const primeiroNome = nomeMembroLower.split(' ')[0];
    return nomeContaLower.includes(primeiroNome);
  };

  // Calcular saldo por membro baseado no nome das contas
  const calcularSaldoPorMembro = (nomeMembro: string) => {
    return accounts
      .filter((conta: any) => contaPertenceAoMembro(conta.name, nomeMembro))
      .reduce((acc: number, conta: any) => acc + Number(conta.balance || 0), 0);
  };

  // Calcular gastos por membro baseado nas transações das contas do membro
  const calcularGastosPorMembro = (nomeMembro: string) => {
    // Encontrar IDs das contas do membro
    const contasDoMembro = accounts.filter((conta: any) =>
      contaPertenceAoMembro(conta.name, nomeMembro)
    );
    const idsContasDoMembro = contasDoMembro.map((c: any) => c.id);

    // Somar despesas do mês nas contas do membro
    return transactions
      .filter((t: any) =>
        t.type === 'expense' &&
        new Date(t.date) >= startOfMonth &&
        idsContasDoMembro.includes(t.account_id)
      )
      .reduce((acc: number, t: any) => acc + Number(t.amount || 0), 0);
  };

  // Adicionar gastos e saldo aos membros (baseado no nome das contas)
  const membrosComDados = membros.map(m => ({
    ...m,
    gastos: calcularGastosPorMembro(m.nome),
    saldo: calcularSaldoPorMembro(m.nome)
  }));

  const deleteMember = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('family_members').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['family-members'] });
      toast({ title: "Membro removido", description: "O membro foi removido da família." });
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: `Erro ao remover: ${error.message}`, variant: "destructive" });
    }
  });

  const deleteAccount = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('accounts').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      toast({ title: "Conta excluída", description: "A conta foi removida com sucesso." });
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    }
  });

  const handleExcluirConta = (conta: any) => {
    if (confirm(`Tem certeza que deseja excluir a conta ${conta.name}? Todo o histórico será perdido.`)) {
      deleteAccount.mutate(conta.id);
    }
  };

  const handleEditarConta = (conta: any) => {
    setContaParaEditar({
      id: conta.id,
      nome: conta.name,
      tipo: conta.type,
      saldo: Number(conta.balance)
    });
    setNovaContaOpen(true);
  };

  const handleVerMembro = (membro: typeof membrosComDados[0]) => {
    toast({
      title: membro.nome,
      description: `${membro.email} - Gastos: R$ ${membro.gastos.toLocaleString('pt-BR')}`,
    });
  };

  const handleExcluirMembro = (membro: typeof membrosComDados[0]) => {
    if (confirm(`Tem certeza que deseja remover ${membro.nome} da família?`)) {
      deleteMember.mutate(membro.id);
    }
  };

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
                  <h1 className="text-2xl font-display font-bold text-foreground">Gestão Familiar</h1>
                  <p className="text-muted-foreground">Gerencie as finanças da sua família</p>
                </div>
                <Button
                  className="gradient-primary text-primary-foreground shadow-primary"
                  onClick={() => setConvidarOpen(true)}
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Adicionar Membro
                </Button>
              </div>

              {/* Resumo Familiar - Cards com valores reais */}
              <div className="grid gap-4 md:grid-cols-3">
                <Card className="shadow-sm hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
                        <Users className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Membros</p>
                        <p className="text-2xl font-bold text-foreground">{membrosComDados.length}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card className="shadow-sm hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
                        <Wallet className="h-6 w-6 text-emerald-600" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Saldo Total</p>
                        <p className={`text-2xl font-bold ${saldoTotal >= 0 ? 'text-emerald-600' : 'text-destructive'}`}>
                          {saldoTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card className="shadow-sm hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-rose-100 flex items-center justify-center">
                        <TrendingDown className="h-6 w-6 text-rose-600" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Gastos do Mês</p>
                        <p className="text-2xl font-bold text-rose-600">
                          {gastosMes.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Membros da Família - Com cores suaves e dados reais */}
              <Card className="shadow-sm">
                <CardHeader>
                  <CardTitle>Membros da Família</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {membrosComDados.length > 0 ? membrosComDados.map((membro, index) => {
                      const colorScheme = memberColors[index % memberColors.length];
                      return (
                        <motion.div
                          key={membro.id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.1 }}
                          className={`flex items-center justify-between p-4 rounded-xl border ${colorScheme.bg} ${colorScheme.border} shadow-sm hover:shadow-md transition-all`}
                        >
                          <div className="flex items-center gap-4">
                            <Avatar className="h-12 w-12 shadow-sm">
                              <AvatarFallback className={`${colorScheme.avatar} text-white font-semibold`}>
                                {membro.nome.split(' ').map((n: string) => n[0]).join('').substring(0, 2)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-medium text-foreground capitalize">{membro.nome}</p>
                                {membro.role === 'admin' && (
                                  <Badge variant="secondary" className="gap-1 bg-amber-100 text-amber-700 border-amber-200">
                                    <Crown className="h-3 w-3" />
                                    Admin
                                  </Badge>
                                )}
                                {membro.status === 'pending' && (
                                  <Badge variant="outline" className="text-muted-foreground">Pendente</Badge>
                                )}
                              </div>
                              <p className="text-sm text-muted-foreground">{membro.email}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-6">
                            <div className="text-right">
                              <p className="text-xs text-muted-foreground">Saldo</p>
                              <p className="font-semibold text-emerald-600">
                                {membro.saldo.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-xs text-muted-foreground">Gastos do mês</p>
                              <p className="font-semibold text-rose-600">
                                {membro.gastos.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                              </p>
                            </div>
                            <div className="flex gap-1">
                              <Button
                                size="icon"
                                variant="ghost"
                                className="hover:bg-white/50"
                                onClick={() => handleVerMembro(membro)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="text-destructive hover:text-destructive hover:bg-rose-50"
                                onClick={() => handleExcluirMembro(membro)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </motion.div>
                      );
                    }) : (
                      <div className="text-center py-8 text-muted-foreground">
                        Nenhum membro na família além de você.
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Contas Compartilhadas - Com cores distintas e efeitos */}
              <Card className="shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Contas Compartilhadas</CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setContaParaEditar(null);
                      setNovaContaOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Adicionar
                  </Button>
                </CardHeader>
                <CardContent>
                  {isLoadingAccounts ? (
                    <div className="p-4 text-center text-muted-foreground">Carregando contas...</div>
                  ) : accounts.length === 0 ? (
                    <div className="p-8 text-center border rounded-lg border-dashed">
                      <p className="text-muted-foreground">Nenhuma conta cadastrada</p>
                      <Button variant="link" onClick={() => setNovaContaOpen(true)}>
                        Criar primeira conta
                      </Button>
                    </div>
                  ) : (
                    <div className="grid gap-4 md:grid-cols-2">
                      {accounts.map((acc: any, index: number) => {
                        const colorScheme = accountColors[index % accountColors.length];
                        return (
                          <motion.div
                            key={acc.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className={`p-5 rounded-xl border bg-gradient-to-br ${colorScheme.bg} ${colorScheme.border} relative group shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1`}
                          >
                            <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-white/50">
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem onClick={() => handleEditarConta(acc)}>
                                    <Pencil className="mr-2 h-4 w-4" />
                                    Editar
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    className="text-destructive focus:text-destructive"
                                    onClick={() => handleExcluirConta(acc)}
                                  >
                                    <Trash className="mr-2 h-4 w-4" />
                                    Excluir
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-2">
                                <Wallet className={`h-5 w-5 ${colorScheme.icon}`} />
                                <span className="font-semibold text-foreground">{acc.name}</span>
                              </div>
                              <Badge variant="secondary" className="capitalize bg-white/60">{acc.type}</Badge>
                            </div>
                            <p className={`text-2xl font-bold mb-1 ${Number(acc.balance) < 0 ? 'text-destructive' : 'text-foreground'}`}>
                              {Number(acc.balance).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                            </p>
                            <p className="text-sm text-muted-foreground">Saldo atual</p>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </main>
        </div>
      </div>

      <ConvidarMembroModal open={convidarOpen} onOpenChange={setConvidarOpen} />
      <NovaContaModal
        open={novaContaOpen}
        onOpenChange={(val) => {
          setNovaContaOpen(val);
          if (!val) setContaParaEditar(null);
        }}
        contaEditavel={contaParaEditar}
      />
      <MobileBottomNav />
    </SidebarProvider>
  );
}
