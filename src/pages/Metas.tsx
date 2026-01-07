import { useState } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Target, Car, Home, Plane, GraduationCap, Smartphone, TrendingUp, PlusCircle, MoreVertical, Pencil, Trash } from "lucide-react";
import { motion } from "framer-motion";
import { Progress } from "@/components/ui/progress";
import { NovaMetaModal } from "@/components/modals/NovaMetaModal";
import { NovaTransacaoModal } from "@/components/modals/NovaTransacaoModal";
import { toast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const iconMap: Record<string, any> = {
  'plane': Plane,
  'car': Car,
  'graduation': GraduationCap,
  'home': Home,
  'phone': Smartphone,
  'target': Target,
  'piggy': TrendingUp // Fallback or mapping
};

export default function Metas() {
  const queryClient = useQueryClient();
  const [novaMetaOpen, setNovaMetaOpen] = useState(false);
  const [depositarOpen, setDepositarOpen] = useState(false);

  const { data: metas = [] } = useQuery({
    queryKey: ['goals-page'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('goals')
        .select('*')
        .order('deadline', { ascending: true });

      if (error) throw error;

      return data.map(g => ({
        id: g.id,
        nome: g.name,
        icon: iconMap[g.icon_key] || Target,
        valor: Number(g.target_amount),
        atual: Number(g.current_amount),
        prazo: new Date(g.deadline).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }),
        cor: g.color || "bg-blue-500"
      }));
    }
  });

  const deleteGoal = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('goals').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals-page'] });
      toast({ title: "Meta excluída", description: "A meta foi removida com sucesso." });
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: `Erro ao excluir meta: ${error.message}`, variant: "destructive" });
    }
  });

  const [metaSelecionada, setMetaSelecionada] = useState<any>(null);

  const totalMetas = metas.reduce((acc: number, m: any) => acc + m.valor, 0);
  const totalAtual = metas.reduce((acc: number, m: any) => acc + m.atual, 0);

  const handleDepositar = (meta: any) => {
    setMetaSelecionada(meta);
    setDepositarOpen(true);
  };

  const handleVerDetalhes = (meta: any) => {
    toast({
      title: meta.nome,
      description: `Progresso: R$ ${meta.atual.toLocaleString('pt-BR')} de R$ ${meta.valor.toLocaleString('pt-BR')} | Prazo: ${meta.prazo}`,
    });
  };

  const handleEditar = (meta: any) => {
    toast({
      title: "Editar Meta",
      description: `Funcionalidade de edição para ${meta.nome} em breve!`,
    });
  };

  const handleExcluir = (id: string) => {
    if (confirm("Tem certeza que deseja excluir esta meta?")) {
      deleteGoal.mutate(id);
    }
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
                  <h1 className="text-2xl font-display font-bold text-foreground">Metas Financeiras</h1>
                  <p className="text-muted-foreground">Acompanhe seus objetivos e conquistas</p>
                </div>
                <Button
                  className="gradient-primary text-primary-foreground shadow-primary"
                  onClick={() => setNovaMetaOpen(true)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Meta
                </Button>
              </div>

              {/* Resumo Geral */}
              <Card className="bg-gradient-to-r from-primary/10 via-accent/10 to-success/10 border-primary/20">
                <CardContent className="p-6">
                  <div className="grid gap-6 md:grid-cols-3">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Total das Metas</p>
                      <p className="text-2xl font-bold text-foreground">
                        R$ {totalMetas.toLocaleString('pt-BR')}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Já Acumulado</p>
                      <p className="text-2xl font-bold text-success">
                        R$ {totalAtual.toLocaleString('pt-BR')}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Progresso Geral</p>
                      <div className="flex items-center gap-2">
                        <Progress value={(totalAtual / totalMetas) * 100} className="flex-1 h-3" />
                        <span className="text-sm font-medium">{Math.round((totalAtual / totalMetas) * 100)}%</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Grid de Metas */}
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {metas.map((meta, index) => {
                  const progresso = (meta.atual / meta.valor) * 100;
                  return (
                    <motion.div
                      key={meta.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <Card className="hover:shadow-lg transition-shadow h-full">
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-12 h-12 rounded-xl ${meta.cor} flex items-center justify-center cursor-pointer`}
                                onClick={() => handleVerDetalhes(meta)}
                              >
                                <meta.icon className="h-6 w-6 text-white" />
                              </div>
                              <div>
                                <h3 className="font-semibold text-foreground">{meta.nome}</h3>
                                <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded-full">
                                  {meta.prazo}
                                </span>
                              </div>
                            </div>

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleEditar(meta)}>
                                  <Pencil className="mr-2 h-4 w-4" />
                                  Editar
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="text-destructive focus:text-destructive"
                                  onClick={() => handleExcluir(meta.id)}
                                >
                                  <Trash className="mr-2 h-4 w-4" />
                                  Excluir
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>

                          <div className="space-y-3 mt-4">
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">
                                R$ {meta.atual.toLocaleString('pt-BR')}
                              </span>
                              <span className="text-foreground font-medium">
                                R$ {meta.valor.toLocaleString('pt-BR')}
                              </span>
                            </div>
                            <Progress value={progresso} className="h-2" />
                            <div className="flex justify-between items-center">
                              <span className={`text-sm font-medium ${progresso >= 80 ? 'text-success' : 'text-muted-foreground'}`}>
                                {Math.round(progresso)}% concluído
                              </span>
                              <Button
                                size="sm"
                                variant="outline"
                                className="gap-1"
                                onClick={() => handleDepositar(meta)}
                              >
                                <PlusCircle className="h-3 w-3" />
                                Depositar
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </main>
        </div>
      </div>

      <NovaMetaModal open={novaMetaOpen} onOpenChange={setNovaMetaOpen} />
      <NovaTransacaoModal
        open={depositarOpen}
        onOpenChange={setDepositarOpen}
        tipo="receita"
      />
    </SidebarProvider>
  );
}
