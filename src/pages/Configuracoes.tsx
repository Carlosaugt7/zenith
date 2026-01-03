import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { User, Bell, Shield, Palette, CreditCard, Globe, Download, Trash2 } from "lucide-react";
import { Separator } from "@/components/ui/separator";

export default function Configuracoes() {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <DashboardSidebar />
        <div className="flex-1 flex flex-col">
          <DashboardHeader />
          <main className="flex-1 p-6 overflow-auto">
            <div className="max-w-4xl mx-auto space-y-6">
              {/* Header */}
              <div>
                <h1 className="text-2xl font-display font-bold text-foreground">Configurações</h1>
                <p className="text-muted-foreground">Gerencie suas preferências e conta</p>
              </div>

              {/* Perfil */}
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <User className="h-5 w-5 text-primary" />
                    <CardTitle>Perfil</CardTitle>
                  </div>
                  <CardDescription>Suas informações pessoais</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="nome">Nome completo</Label>
                      <Input id="nome" defaultValue="João Silva" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">E-mail</Label>
                      <Input id="email" type="email" defaultValue="joao@email.com" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="telefone">Telefone</Label>
                      <Input id="telefone" defaultValue="(11) 99999-9999" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="cpf">CPF</Label>
                      <Input id="cpf" defaultValue="***.***.***-00" disabled />
                    </div>
                  </div>
                  <Button>Salvar Alterações</Button>
                </CardContent>
              </Card>

              {/* Notificações */}
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Bell className="h-5 w-5 text-primary" />
                    <CardTitle>Notificações</CardTitle>
                  </div>
                  <CardDescription>Configure como deseja ser notificado</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {[
                    { id: "vencimentos", label: "Alertas de vencimento", desc: "Receba lembretes de contas a vencer" },
                    { id: "transacoes", label: "Novas transações", desc: "Seja notificado sobre movimentações" },
                    { id: "metas", label: "Progresso de metas", desc: "Atualizações sobre suas metas" },
                    { id: "relatorios", label: "Relatórios semanais", desc: "Resumo semanal por e-mail" },
                  ].map((item) => (
                    <div key={item.id} className="flex items-center justify-between py-2">
                      <div>
                        <p className="font-medium text-foreground">{item.label}</p>
                        <p className="text-sm text-muted-foreground">{item.desc}</p>
                      </div>
                      <Switch defaultChecked />
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Segurança */}
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Shield className="h-5 w-5 text-primary" />
                    <CardTitle>Segurança</CardTitle>
                  </div>
                  <CardDescription>Proteja sua conta</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium text-foreground">Autenticação em dois fatores</p>
                      <p className="text-sm text-muted-foreground">Adicione uma camada extra de segurança</p>
                    </div>
                    <Button variant="outline">Configurar</Button>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium text-foreground">Alterar senha</p>
                      <p className="text-sm text-muted-foreground">Última alteração há 30 dias</p>
                    </div>
                    <Button variant="outline">Alterar</Button>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium text-foreground">Sessões ativas</p>
                      <p className="text-sm text-muted-foreground">2 dispositivos conectados</p>
                    </div>
                    <Button variant="outline">Gerenciar</Button>
                  </div>
                </CardContent>
              </Card>

              {/* Aparência */}
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Palette className="h-5 w-5 text-primary" />
                    <CardTitle>Aparência</CardTitle>
                  </div>
                  <CardDescription>Personalize a interface</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium text-foreground">Tema escuro</p>
                      <p className="text-sm text-muted-foreground">Alternar entre tema claro e escuro</p>
                    </div>
                    <Switch />
                  </div>
                </CardContent>
              </Card>

              {/* Dados */}
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Download className="h-5 w-5 text-primary" />
                    <CardTitle>Seus Dados</CardTitle>
                  </div>
                  <CardDescription>Exporte ou exclua seus dados</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium text-foreground">Exportar dados</p>
                      <p className="text-sm text-muted-foreground">Baixe uma cópia de todos os seus dados</p>
                    </div>
                    <Button variant="outline">
                      <Download className="h-4 w-4 mr-2" />
                      Exportar
                    </Button>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium text-destructive">Excluir conta</p>
                      <p className="text-sm text-muted-foreground">Exclua permanentemente sua conta e dados</p>
                    </div>
                    <Button variant="destructive">
                      <Trash2 className="h-4 w-4 mr-2" />
                      Excluir
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
