import { useState } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Users, UserPlus, Settings, Crown, Eye, Trash2, Wallet, MoreVertical, Pencil, Trash } from "lucide-react";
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

export default function Familia() {
  const queryClient = useQueryClient();
  const [convidarOpen, setConvidarOpen] = useState(false);
  const [novaContaOpen, setNovaContaOpen] = useState(false);
  const [contaParaEditar, setContaParaEditar] = useState<any>(null);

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

  const handleVerMembro = (membro: typeof membros[0]) => {
    toast({
      title: membro.nome,
      description: `${membro.email} - Gastos: R$ ${membro.gastos.toLocaleString('pt-BR')}`,
    });
  };

  const handleExcluirMembro = (membro: typeof membros[0]) => {
    if (confirm(`Tem certeza que deseja remover ${membro.nome} da família?`)) {
      deleteMember.mutate(membro.id);
    }
  };

  const handleConfigMembro = (membro: typeof membros[0]) => {
    toast({
      title: "Configurações",
      description: `Configurando ${membro.nome}`,
    });
  };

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
                  <h1 className="text-2xl font-display font-bold text-foreground">Gestão Familiar</h1>
                  <p className="text-muted-foreground">Gerencie as finanças da sua família</p>
                </div>
                <Button
                  className="gradient-primary text-primary-foreground shadow-primary"
                  onClick={() => {
                    setContaParaEditar(null);
                    setNovaContaOpen(true);
                  }}
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Adicionar Membro
                </Button>
              </div>

              {/* Resumo Familiar */}
              <div className="grid gap-4 md:grid-cols-3">
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
                        <Users className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Membros</p>
                        <p className="text-2xl font-bold text-foreground">{membros.length}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-success/20 flex items-center justify-center">
                        <Wallet className="h-6 w-6 text-success" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Orçamento Familiar</p>
                        <p className="text-2xl font-bold text-foreground">R$ 0,00</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center">
                        <Wallet className="h-6 w-6 text-accent" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Gastos do Mês</p>
                        <p className="text-2xl font-bold text-foreground">R$ 0,00</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Membros */}
              <Card>
                <CardHeader>
                  <CardTitle>Membros da Família</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {membros.length > 0 ? membros.map((membro, index) => (
                      <motion.div
                        key={membro.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="flex items-center justify-between p-4 rounded-lg bg-muted/50"
                      >
                        <div className="flex items-center gap-4">
                          <Avatar className="h-12 w-12">
                            <AvatarFallback className="bg-primary text-primary-foreground">
                              {membro.nome.split(' ').map((n: string) => n[0]).join('')}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-foreground capitalize">{membro.nome}</p>
                              {membro.role === 'admin' && (
                                <Badge variant="secondary" className="gap-1">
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
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="text-sm text-muted-foreground">Gastos do mês</p>
                            <p className="font-semibold text-foreground">
                              R$ {membro.gastos.toLocaleString('pt-BR')}
                            </p>
                          </div>
                          <div className="flex gap-1">
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => handleVerMembro(membro)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="text-destructive hover:text-destructive"
                              onClick={() => handleExcluirMembro(membro)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => handleConfigMembro(membro)}
                            >
                              <Settings className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    )) : (
                      <div className="text-center py-8 text-muted-foreground">
                        Nenhum membro na família além de você.
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Contas Compartilhadas */}
              <Card>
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
                      {accounts.map((acc: any) => (
                        <div key={acc.id} className="p-4 rounded-lg border bg-card relative group">
                          <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8">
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
                            <span className="font-medium">{acc.name}</span>
                            <Badge variant="secondary" className="capitalize">{acc.type}</Badge>
                          </div>
                          <p className={`text-2xl font-bold mb-1 ${acc.balance < 0 ? 'text-destructive' : 'text-foreground'}`}>
                            {Number(acc.balance).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                          </p>
                          <p className="text-sm text-muted-foreground">Saldo atual</p>
                        </div>
                      ))}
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
    </SidebarProvider>
  );
}
