import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { MobileBottomNav } from "@/components/navigation/MobileBottomNav";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Building2, Landmark, PiggyBank, TrendingUp, MoreVertical, Wallet, Pencil, Trash } from "lucide-react";
import { motion } from "framer-motion";
import { NovaContaModal } from "@/components/modals/NovaContaModal";
import { DetalhesContaModal } from "@/components/modals/DetalhesContaModal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/hooks/use-toast";

const iconMap: Record<string, any> = {
  'Building2': Building2,
  'Landmark': Landmark,
  'PiggyBank': PiggyBank,
  'TrendingUp': TrendingUp,
  'Wallet': Wallet
};

// Cores suaves para contas
const accountColors = [
  { bg: "from-blue-50 to-indigo-50", border: "border-blue-200", icon: "text-blue-600", iconBg: "bg-blue-100" },
  { bg: "from-emerald-50 to-teal-50", border: "border-emerald-200", icon: "text-emerald-600", iconBg: "bg-emerald-100" },
  { bg: "from-purple-50 to-violet-50", border: "border-purple-200", icon: "text-purple-600", iconBg: "bg-purple-100" },
  { bg: "from-amber-50 to-yellow-50", border: "border-amber-200", icon: "text-amber-600", iconBg: "bg-amber-100" },
  { bg: "from-rose-50 to-pink-50", border: "border-rose-200", icon: "text-rose-600", iconBg: "bg-rose-100" },
  { bg: "from-cyan-50 to-sky-50", border: "border-cyan-200", icon: "text-cyan-600", iconBg: "bg-cyan-100" },
];

export default function Contas() {
  const queryClient = useQueryClient();
  const [novaContaOpen, setNovaContaOpen] = useState(false);
  const [detalhesOpen, setDetalhesOpen] = useState(false);

  const { data: contas = [] } = useQuery({
    queryKey: ['accounts'],
    queryFn: async () => {
      // Get current user family_id first to ensure we fetch shared accounts
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data: profile } = await supabase
        .from('profiles')
        .select('family_id')
        .eq('id', user.id)
        .single();

      if (!profile?.family_id) return [];

      const { data, error } = await supabase
        .from('accounts')
        .select('*')
        .eq('family_id', profile.family_id)
        .order('name');

      if (error) throw error;

      return data.map(account => ({
        id: account.id,
        nome: account.name,
        tipo: account.type,
        saldo: Number(account.balance),
        icon: iconMap[account.icon_key] || Landmark,
        // cor: account.color // Removido pois usaremos o esquema de cores novo
      }));
    },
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

  const [contaParaEditar, setContaParaEditar] = useState<any>(null);
  const [contaSelecionada, setContaSelecionada] = useState<any>(null);

  const totalSaldo = contas.reduce((acc, conta) => acc + conta.saldo, 0);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const handleVerDetalhes = (conta: any) => {
    setContaSelecionada(conta);
    setDetalhesOpen(true);
  };

  const handleEditar = (conta: any) => {
    setContaParaEditar(conta);
    setNovaContaOpen(true);
  };

  const handleExcluir = (conta: any) => {
    if (confirm(`Tem certeza que deseja excluir a conta ${conta.nome}? Todo o histórico será perdido.`)) {
      deleteAccount.mutate(conta.id);
    }
  };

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
                  <h1 className="text-xl md:text-2xl font-display font-bold text-foreground">Contas</h1>
                  <p className="text-sm md:text-base text-muted-foreground">Gerencie suas contas bancárias e carteiras</p>
                </div>
                <Button
                  className="gradient-primary text-primary-foreground shadow-primary w-full sm:w-auto touch-manipulation"
                  onClick={() => {
                    setContaParaEditar(null);
                    setNovaContaOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Conta
                </Button>
              </div>

              {/* Saldo Total */}
              <Card className="bg-gradient-to-r from-emerald-50 to-teal-50 border-emerald-100 shadow-sm">
                <CardContent className="p-4 md:p-6">
                  <div className="flex items-center gap-3 md:gap-4">
                    <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                      <Landmark className="h-5 w-5 md:h-6 md:w-6 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-xs md:text-sm text-emerald-800 font-medium mb-0.5 md:mb-1">Saldo Total em Contas</p>
                      <p className="text-2xl md:text-3xl font-display font-bold text-emerald-900">
                        {formatCurrency(totalSaldo)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Lista de Contas */}
              <div className="grid gap-3 md:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                {contas.map((conta, index) => {
                  const colorScheme = accountColors[index % accountColors.length];
                  return (
                    <motion.div
                      key={conta.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <Card
                        className={`border bg-gradient-to-br ${colorScheme.bg} ${colorScheme.border} relative group shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1 active:scale-[0.98] cursor-pointer touch-manipulation`}
                        onClick={() => handleVerDetalhes(conta)}
                      >
                        <CardContent className="p-4 md:p-6">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-2.5 md:gap-3 min-w-0 flex-1">
                              <div className={`w-10 h-10 md:w-12 md:h-12 rounded-xl ${colorScheme.iconBg} flex items-center justify-center flex-shrink-0`}>
                                <conta.icon className={`h-5 w-5 md:h-6 md:w-6 ${colorScheme.icon}`} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <h3 className="font-semibold text-foreground text-sm md:text-base truncate">{conta.nome}</h3>
                                <p className="text-muted-foreground uppercase text-[9px] md:text-[10px] tracking-wider font-bold opacity-75 truncate">{conta.tipo}</p>
                              </div>
                            </div>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                                <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-white/50 flex-shrink-0 touch-manipulation">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleVerDetalhes(conta); }}>
                                  Ver detalhes
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleEditar(conta); }}>
                                  <Pencil className="mr-2 h-4 w-4" />
                                  Editar
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="text-destructive focus:text-destructive"
                                  onClick={(e) => { e.stopPropagation(); handleExcluir(conta); }}
                                >
                                  <Trash className="mr-2 h-4 w-4" />
                                  Excluir
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                          <div className="mt-4 md:mt-6">
                            <p className="text-[10px] md:text-xs text-muted-foreground font-medium mb-0.5 md:mb-1 opacity-80">Saldo atual</p>
                            <p className={`text-xl md:text-2xl font-bold ${conta.saldo < 0 ? 'text-destructive' : 'text-foreground'}`}>
                              {formatCurrency(conta.saldo)}
                            </p>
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

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />

      <NovaContaModal
        open={novaContaOpen}
        onOpenChange={(val) => {
          setNovaContaOpen(val);
          if (!val) setContaParaEditar(null);
        }}
        contaEditavel={contaParaEditar}
      />
      <DetalhesContaModal
        open={detalhesOpen}
        onOpenChange={setDetalhesOpen}
        conta={contaSelecionada ? { nome: contaSelecionada.nome, tipo: contaSelecionada.tipo, saldo: contaSelecionada.saldo } : undefined}
      />
    </SidebarProvider>
  );
}
