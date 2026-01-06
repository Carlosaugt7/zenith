import { useState } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, CreditCard, Calendar, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";
import { Progress } from "@/components/ui/progress";
import { NovoCartaoModal } from "@/components/modals/NovoCartaoModal";
import { toast } from "@/hooks/use-toast";

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export default function Cartoes() {
  const [novoCartaoOpen, setNovoCartaoOpen] = useState(false);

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
        numero: card.number,
        limite: Number(card.limit_amount),
        usado: Number(card.used_amount),
        vencimento: card.due_day,
        cor: card.color || "from-gray-600 to-gray-400"
      }));
    }
  });

  const handlePagarFatura = (cartao: typeof cartoes[0]) => {
    toast({
      title: "Pagar fatura",
      description: `Pagamento da fatura do ${cartao.nome} - R$ ${cartao.usado.toLocaleString('pt-BR')}`,
    });
  };

  const handleVerFatura = (cartao: typeof cartoes[0]) => {
    toast({
      title: "Fatura detalhada",
      description: `Visualizando fatura do ${cartao.nome}`,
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
                  <h1 className="text-2xl font-display font-bold text-foreground">Cartões</h1>
                  <p className="text-muted-foreground">Gerencie seus cartões de crédito</p>
                </div>
                <Button
                  className="gradient-primary text-primary-foreground shadow-primary"
                  onClick={() => setNovoCartaoOpen(true)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Cartão
                </Button>
              </div>

              {/* Cards */}
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {cartoes.map((cartao, index) => (
                  <motion.div
                    key={cartao.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    {/* Visual Card */}
                    <div className={`bg-gradient-to-br ${cartao.cor} rounded-2xl p-6 text-white mb-4 shadow-lg`}>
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
                            onClick={() => handleVerFatura(cartao)}
                          >
                            Ver Fatura
                          </Button>
                          <Button
                            size="sm"
                            className="bg-white text-purple-600 hover:bg-white/90"
                            onClick={() => handlePagarFatura(cartao)}
                          >
                            Pagar
                          </Button>
                        </div>
                      </div>
                    </div>

                    {/* Info Card */}
                    <Card>
                      <CardContent className="p-4 space-y-4">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">Limite utilizado</span>
                          <span className="text-sm font-medium">{Math.round((cartao.usado / cartao.limite) * 100)}%</span>
                        </div>
                        <Progress value={(cartao.usado / cartao.limite) * 100} className="h-2" />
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
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>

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
                        <p className="text-xl font-bold text-foreground">Dia 10</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </main>
        </div>
      </div>

      <NovoCartaoModal open={novoCartaoOpen} onOpenChange={setNovoCartaoOpen} />
    </SidebarProvider>
  );
}
