import { useState } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Building2, TrendingUp, TrendingDown, DollarSign, FileText, Package, Receipt } from "lucide-react";
import { motion } from "framer-motion";
import { NovaEmpresaModal } from "@/components/modals/NovaEmpresaModal";
import { toast } from "@/hooks/use-toast";

const modulos = [
  { icon: FileText, titulo: "Notas Fiscais", desc: "Emitir e gerenciar NF-e", cor: "bg-blue-500" },
  { icon: Receipt, titulo: "Contas a Pagar", desc: "12 pendentes", cor: "bg-red-500" },
  { icon: DollarSign, titulo: "Contas a Receber", desc: "8 pendentes", cor: "bg-green-500" },
  { icon: Package, titulo: "Estoque", desc: "324 produtos", cor: "bg-purple-500" },
];

export default function Empresa() {
  const [novaEmpresaOpen, setNovaEmpresaOpen] = useState(false);

  const handleModuloClick = (modulo: typeof modulos[0]) => {
    toast({
      title: modulo.titulo,
      description: `Abrindo módulo de ${modulo.titulo.toLowerCase()}`,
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
                  <h1 className="text-2xl font-display font-bold text-foreground">Gestão Empresarial</h1>
                  <p className="text-muted-foreground">Controle financeiro completo para sua empresa</p>
                </div>
                <Button 
                  className="gradient-primary text-primary-foreground shadow-primary"
                  onClick={() => setNovaEmpresaOpen(true)}
                >
                  <Building2 className="h-4 w-4 mr-2" />
                  Nova Empresa
                </Button>
              </div>

              {/* Indicadores */}
              <div className="grid gap-4 md:grid-cols-4">
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-success/20 flex items-center justify-center">
                        <TrendingUp className="h-5 w-5 text-success" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Receita Mensal</p>
                        <p className="text-xl font-bold text-foreground">R$ 85.000</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-destructive/20 flex items-center justify-center">
                        <TrendingDown className="h-5 w-5 text-destructive" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Despesas</p>
                        <p className="text-xl font-bold text-foreground">R$ 52.000</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                        <DollarSign className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Lucro Líquido</p>
                        <p className="text-xl font-bold text-success">R$ 33.000</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-accent/20 flex items-center justify-center">
                        <Receipt className="h-5 w-5 text-accent" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">A Receber</p>
                        <p className="text-xl font-bold text-foreground">R$ 28.500</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Módulos */}
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {modulos.map((modulo, index) => (
                  <motion.div
                    key={modulo.titulo}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card 
                      className="hover:shadow-lg transition-shadow cursor-pointer"
                      onClick={() => handleModuloClick(modulo)}
                    >
                      <CardContent className="p-6">
                        <div className={`w-12 h-12 rounded-xl ${modulo.cor} flex items-center justify-center mb-4`}>
                          <modulo.icon className="h-6 w-6 text-white" />
                        </div>
                        <h3 className="font-semibold text-foreground">{modulo.titulo}</h3>
                        <p className="text-sm text-muted-foreground">{modulo.desc}</p>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>

              {/* Fluxo de Caixa e DRE */}
              <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Fluxo de Caixa - Projeção</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {['Jan', 'Fev', 'Mar', 'Abr'].map((mes, i) => (
                        <div key={mes} className="flex items-center justify-between">
                          <span className="text-muted-foreground">{mes}/2026</span>
                          <div className="flex-1 mx-4 h-3 bg-muted rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-gradient-to-r from-primary to-success rounded-full"
                              style={{ width: `${60 + i * 10}%` }}
                            />
                          </div>
                          <span className="font-medium text-foreground">R$ {(30000 + i * 5000).toLocaleString('pt-BR')}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>DRE Simplificado</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex justify-between py-2 border-b">
                        <span className="text-muted-foreground">Receita Bruta</span>
                        <span className="font-medium text-foreground">R$ 85.000</span>
                      </div>
                      <div className="flex justify-between py-2 border-b">
                        <span className="text-muted-foreground">(-) Deduções</span>
                        <span className="font-medium text-destructive">R$ 8.500</span>
                      </div>
                      <div className="flex justify-between py-2 border-b">
                        <span className="text-muted-foreground">Receita Líquida</span>
                        <span className="font-medium text-foreground">R$ 76.500</span>
                      </div>
                      <div className="flex justify-between py-2 border-b">
                        <span className="text-muted-foreground">(-) Custos</span>
                        <span className="font-medium text-destructive">R$ 32.000</span>
                      </div>
                      <div className="flex justify-between py-2 border-b">
                        <span className="text-muted-foreground">(-) Despesas</span>
                        <span className="font-medium text-destructive">R$ 11.500</span>
                      </div>
                      <div className="flex justify-between py-2 font-bold">
                        <span className="text-foreground">Lucro Líquido</span>
                        <span className="text-success">R$ 33.000</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </main>
        </div>
      </div>

      <NovaEmpresaModal open={novaEmpresaOpen} onOpenChange={setNovaEmpresaOpen} />
    </SidebarProvider>
  );
}
