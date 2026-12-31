import { useState } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { MobileBottomNav } from "@/components/navigation/MobileBottomNav";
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

// Cores suaves para metas
const goalColors = [
  { bg: "from-emerald-50 to-teal-50", border: "border-emerald-200", icon: "text-emerald-600", iconBg: "bg-emerald-100", progress: "bg-emerald-500" },
  { bg: "from-blue-50 to-indigo-50", border: "border-blue-200", icon: "text-blue-600", iconBg: "bg-blue-100", progress: "bg-blue-500" },
  { bg: "from-purple-50 to-violet-50", border: "border-purple-200", icon: "text-purple-600", iconBg: "bg-purple-100", progress: "bg-purple-500" },
  { bg: "from-amber-50 to-yellow-50", border: "border-amber-200", icon: "text-amber-600", iconBg: "bg-amber-100", progress: "bg-amber-500" },
  { bg: "from-rose-50 to-pink-50", border: "border-rose-200", icon: "text-rose-600", iconBg: "bg-rose-100", progress: "bg-rose-500" },
  { bg: "from-cyan-50 to-sky-50", border: "border-cyan-200", icon: "text-cyan-600", iconBg: "bg-cyan-100", progress: "bg-cyan-500" },
];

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
        // cor: g.color // Removido para usar novo esquema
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
        <div className="flex-1 min-w-0 flex flex-col">
          <DashboardHeader />
          <main className="flex-1 p-4 md:p-6 overflow-auto pb-nav">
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
              <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-100 shadow-sm">
                <CardContent className="p-6">
                  <div className="grid gap-6 md:grid-cols-3">
                    <div>
                      <p className="text-sm text-blue-800 font-medium mb-1">Total das Metas</p>
                      <p className="text-3xl font-bold text-blue-900">
                        R$ {totalMetas.toLocaleString('pt-BR')}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-blue-800 font-medium mb-1">Já Acumulado</p>
                      <p className="text-3xl font-bold text-emerald-600">
                        R$ {totalAtual.toLocaleString('pt-BR')}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-blue-800 font-medium mb-1">Progresso Geral</p>
                      <div className="flex items-center gap-2 mt-2">
                        <Progress value={(totalAtual / totalMetas) * 100} className="flex-1 h-3 bg-blue-200" />
                        <span className="text-sm font-bold text-blue-900">{totalMetas > 0 ? Math.round((totalAtual / totalMetas) * 100) : 0}%</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Grid de Metas */}
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {metas.map((meta, index) => {
                  const progresso = (meta.atual / meta.valor) * 100;
                  const colorScheme = goalColors[index % goalColors.length];

                  return (
                    <motion.div
                      key={meta.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <Card className={`border bg-gradient-to-br ${colorScheme.bg} ${colorScheme.border} relative group shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1`}>
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-12 h-12 rounded-xl ${colorScheme.iconBg} flex items-center justify-center cursor-pointer`}
                                onClick={() => handleVerDetalhes(meta)}
                              >
                                <meta.icon className={`h-6 w-6 ${colorScheme.icon}`} />
                              </div>
                              <div>
                                <h3 className="font-semibold text-foreground">{meta.nome}</h3>
                                <span className="text-xs font-medium text-muted-foreground/80 bg-white/50 px-2 py-1 rounded-full border border-white/60">
                                  Meta: {meta.prazo}
                                </span>
                              </div>
                            </div>

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-white/50">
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

                          <div className="space-y-4 mt-6">
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground font-medium">
                                Acumulado
                              </span>
                              <span className="text-foreground font-bold">
                                {Math.round(progresso)}%
                              </span>
                            </div>

                            <Progress value={progresso} className={`h-2.5 bg-white/50`} />

                            <div className="flex justify-between items-end pt-1">
                              <div>
                                <p className="text-xs text-muted-foreground mb-1">Valor Atual</p>
                                <p className="font-bold text-lg text-emerald-600">R$ {meta.atual.toLocaleString('pt-BR')}</p>
                              </div>
                              <div className="text-right">
                                <p className="text-xs text-muted-foreground mb-1">Alvo</p>
                                <p className="font-semibold text-foreground">R$ {meta.valor.toLocaleString('pt-BR')}</p>
                              </div>
                            </div>

                            <Button
                              size="sm"
                              className="w-full bg-white hover:bg-white/90 text-foreground border shadow-sm mt-2"
                              onClick={() => handleDepositar(meta)}
                            >
                              <PlusCircle className={`h-4 w-4 mr-2 ${colorScheme.icon}`} />
                              Depositar
                            </Button>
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
      <MobileBottomNav />
    </SidebarProvider>
  );
}
