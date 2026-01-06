import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Building2, Landmark, PiggyBank, TrendingUp, MoreVertical, Wallet } from "lucide-react";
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

export default function Contas() {
  const [novaContaOpen, setNovaContaOpen] = useState(false);
  const [detalhesOpen, setDetalhesOpen] = useState(false);

  const { data: contas = [] } = useQuery({
    queryKey: ['accounts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('accounts')
        .select('*')
        .order('name');

      if (error) throw error;

      return data.map(account => ({
        id: account.id,
        nome: account.name,
        tipo: account.type, // Make sure to handle mapping if DB types are different (Checking -> Conta Corrente)
        saldo: Number(account.balance),
        icon: iconMap[account.icon_key] || Landmark,
        cor: account.color || 'bg-gray-500'
      }));
    },
  });

  const [contaSelecionada, setContaSelecionada] = useState<any>(null);

  const totalSaldo = contas.reduce((acc, conta) => acc + conta.saldo, 0);

  const handleVerDetalhes = (conta: any) => {
    setContaSelecionada(conta);
    setDetalhesOpen(true);
  };

  const handleEditar = (conta: any) => {
    toast({
      title: "Editar conta",
      description: `Editando ${conta.nome}`,
    });
  };

  const handleExcluir = (conta: any) => {
    toast({
      title: "Conta excluída",
      description: `${conta.nome} foi removida`,
      variant: "destructive",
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
                  <h1 className="text-2xl font-display font-bold text-foreground">Contas</h1>
                  <p className="text-muted-foreground">Gerencie suas contas bancárias e carteiras</p>
                </div>
                <Button
                  className="gradient-primary text-primary-foreground shadow-primary"
                  onClick={() => setNovaContaOpen(true)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Conta
                </Button>
              </div>

              {/* Saldo Total */}
              <Card className="bg-gradient-to-r from-primary/10 to-accent/10 border-primary/20">
                <CardContent className="p-6">
                  <p className="text-sm text-muted-foreground mb-1">Saldo Total</p>
                  <p className="text-3xl font-display font-bold text-foreground">
                    R$ {totalSaldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </p>
                </CardContent>
              </Card>

              {/* Lista de Contas */}
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {contas.map((conta, index) => (
                  <motion.div
                    key={conta.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => handleVerDetalhes(conta)}>
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`w-12 h-12 rounded-xl ${conta.cor} flex items-center justify-center`}>
                              <conta.icon className="h-6 w-6 text-white" />
                            </div>
                            <div>
                              <h3 className="font-semibold text-foreground">{conta.nome}</h3>
                              <p className="text-sm text-muted-foreground">{conta.tipo}</p>
                            </div>
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                              <Button variant="ghost" size="icon">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleVerDetalhes(conta); }}>
                                Ver detalhes
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleEditar(conta); }}>
                                Editar
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={(e) => { e.stopPropagation(); handleExcluir(conta); }}
                              >
                                Excluir
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                        <div className="mt-4">
                          <p className="text-2xl font-bold text-foreground">
                            R$ {conta.saldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </div>
          </main>
        </div>
      </div>

      <NovaContaModal open={novaContaOpen} onOpenChange={setNovaContaOpen} />
      <DetalhesContaModal
        open={detalhesOpen}
        onOpenChange={setDetalhesOpen}
        conta={contaSelecionada ? { nome: contaSelecionada.nome, tipo: contaSelecionada.tipo, saldo: contaSelecionada.saldo } : undefined}
      />
    </SidebarProvider>
  );
}
