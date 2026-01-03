import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Building2, CreditCard, Landmark, PiggyBank, TrendingUp, MoreVertical } from "lucide-react";
import { motion } from "framer-motion";

const contas = [
  { id: 1, nome: "Nubank", tipo: "Conta Corrente", saldo: 12450.00, icon: Building2, cor: "bg-purple-500" },
  { id: 2, nome: "Itaú", tipo: "Conta Corrente", saldo: 8320.50, icon: Landmark, cor: "bg-orange-500" },
  { id: 3, nome: "Bradesco", tipo: "Poupança", saldo: 25000.00, icon: PiggyBank, cor: "bg-red-500" },
  { id: 4, nome: "XP Investimentos", tipo: "Investimentos", saldo: 45780.00, icon: TrendingUp, cor: "bg-blue-500" },
  { id: 5, nome: "Santander", tipo: "Conta Corrente", saldo: 3200.00, icon: Landmark, cor: "bg-red-600" },
];

export default function Contas() {
  const totalSaldo = contas.reduce((acc, conta) => acc + conta.saldo, 0);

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
                <Button className="gradient-primary text-primary-foreground shadow-primary">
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
                    <Card className="hover:shadow-lg transition-shadow">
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
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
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
    </SidebarProvider>
  );
}
