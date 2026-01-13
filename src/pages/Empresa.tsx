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

const businessModules = [
  {
    icon: FileText,
    titulo: "Notas Fiscais",
    desc: "Emitir e gerenciar NF-e",
    colors: { bg: "from-blue-50 to-indigo-50", border: "border-blue-200", icon: "text-blue-600", iconBg: "bg-blue-100" }
  },
  {
    icon: Receipt,
    titulo: "Contas a Pagar",
    desc: "0 pendentes",
    colors: { bg: "from-rose-50 to-red-50", border: "border-rose-200", icon: "text-rose-600", iconBg: "bg-rose-100" }
  },
  {
    icon: DollarSign,
    titulo: "Contas a Receber",
    desc: "0 pendentes",
    colors: { bg: "from-emerald-50 to-teal-50", border: "border-emerald-200", icon: "text-emerald-600", iconBg: "bg-emerald-100" }
  },
  {
    icon: Package,
    titulo: "Estoque",
    desc: "0 produtos",
    colors: { bg: "from-purple-50 to-violet-50", border: "border-purple-200", icon: "text-purple-600", iconBg: "bg-purple-100" }
  },
];

export default function Empresa() {
  const [novaEmpresaOpen, setNovaEmpresaOpen] = useState(false);

  const handleModuloClick = (modulo: typeof businessModules[0]) => {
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
                <Card className="bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-100 shadow-sm">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
                        <TrendingUp className="h-5 w-5 text-emerald-600" />
                      </div>
                      <div>
                        <p className="text-sm text-emerald-700 font-medium">Receita Mensal</p>
                        <p className="text-xl font-bold text-emerald-800">R$ 0,00</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-red-50 to-rose-50 border-red-100 shadow-sm">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center">
                        <TrendingDown className="h-5 w-5 text-red-600" />
                      </div>
                      <div>
                        <p className="text-sm text-red-700 font-medium">Despesas</p>
                        <p className="text-xl font-bold text-red-800">R$ 0,00</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-100 shadow-sm">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
                        <DollarSign className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <p className="text-sm text-blue-700 font-medium">Lucro Líquido</p>
                        <p className="text-xl font-bold text-blue-800">R$ 0,00</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-amber-50 to-orange-50 border-amber-100 shadow-sm">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
                        <Receipt className="h-5 w-5 text-amber-600" />
                      </div>
                      <div>
                        <p className="text-sm text-amber-700 font-medium">A Receber</p>
                        <p className="text-xl font-bold text-amber-800">R$ 0,00</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Módulos */}
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {businessModules.map((modulo, index) => (
                  <motion.div
                    key={modulo.titulo}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card
                      className={`border bg-gradient-to-br ${modulo.colors.bg} ${modulo.colors.border} hover:shadow-lg transition-all duration-300 hover:-translate-y-1 cursor-pointer`}
                      onClick={() => handleModuloClick(modulo)}
                    >
                      <CardContent className="p-6">
                        <div className={`w-12 h-12 rounded-xl ${modulo.colors.iconBg} flex items-center justify-center mb-4`}>
                          <modulo.icon className={`h-6 w-6 ${modulo.colors.icon}`} />
                        </div>
                        <h3 className="font-semibold text-foreground">{modulo.titulo}</h3>
                        <p className="text-sm text-muted-foreground opacity-80">{modulo.desc}</p>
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
                      {/* Gráfico será implementado aqui */}
                      <p className="text-center text-muted-foreground py-8">Nenhuma projeção disponível</p>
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
                        <span className="font-medium text-foreground">R$ 0,00</span>
                      </div>
                      <div className="flex justify-between py-2 border-b">
                        <span className="text-muted-foreground">(-) Deduções</span>
                        <span className="font-medium text-destructive">R$ 0,00</span>
                      </div>
                      <div className="flex justify-between py-2 border-b">
                        <span className="text-muted-foreground">Receita Líquida</span>
                        <span className="font-medium text-foreground">R$ 0,00</span>
                      </div>
                      <div className="flex justify-between py-2 border-b">
                        <span className="text-muted-foreground">(-) Custos</span>
                        <span className="font-medium text-destructive">R$ 0,00</span>
                      </div>
                      <div className="flex justify-between py-2 border-b">
                        <span className="text-muted-foreground">(-) Despesas</span>
                        <span className="font-medium text-destructive">R$ 0,00</span>
                      </div>
                      <div className="flex justify-between py-2 font-bold">
                        <span className="text-foreground">Lucro Líquido</span>
                        <span className="text-success">R$ 0,00</span>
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
