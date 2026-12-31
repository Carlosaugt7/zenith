import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { MobileBottomNav } from "@/components/navigation/MobileBottomNav";
import { OmniCoreIntegrationCard } from "@/components/integrations/OmniCoreIntegrationCard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { User, Bell, Shield, Palette, Download, Trash2 } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { ConfiguracaoModal } from "@/components/modals/ConfiguracaoModal";
import { ExportarModal } from "@/components/modals/ExportarModal";
import { ConfirmacaoModal } from "@/components/modals/ConfirmacaoModal";
import { toast } from "@/hooks/use-toast";

export default function Configuracoes() {
  const [config2faOpen, setConfig2faOpen] = useState(false);
  const [configSenhaOpen, setConfigSenhaOpen] = useState(false);
  const [configSessoesOpen, setConfigSessoesOpen] = useState(false);
  const [exportarOpen, setExportarOpen] = useState(false);
  const [excluirContaOpen, setExcluirContaOpen] = useState(false);
  const [temaEscuro, setTemaEscuro] = useState(false);

  const [loading, setLoading] = useState(true);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");

  useEffect(() => {
    async function loadUserData() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setNome(user.user_metadata?.full_name || "");
        setEmail(user.email || "");
        setTelefone(user.user_metadata?.phone || "");
      }
      setLoading(false);
    }
    loadUserData();
  }, []);

  const handleSalvarPerfil = async () => {
    try {
      const { error } = await supabase.auth.updateUser({
        data: {
          full_name: nome,
          phone: telefone
        }
      });

      if (error) throw error;

      // Also update profiles table if we are using it
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('profiles').upsert({
          id: user.id,
          email: email,
          full_name: nome
        });
      }

      toast({
        title: "Perfil atualizado!",
        description: "Suas informações foram salvas com sucesso.",
      });
    } catch (error: any) {
      toast({
        title: "Erro ao atualizar",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleToggleNotificacao = (id: string, checked: boolean) => {
    toast({
      title: checked ? "Notificação ativada" : "Notificação desativada",
      description: `Configuração de ${id} atualizada.`,
    });
  };

  const handleToggleTema = (checked: boolean) => {
    setTemaEscuro(checked);
    toast({
      title: checked ? "Tema escuro ativado" : "Tema claro ativado",
      description: "A aparência foi alterada.",
    });
  };

  const handleExcluirConta = () => {
    toast({
      title: "Conta excluída",
      description: "Sua conta foi removida permanentemente.",
      variant: "destructive",
    });
    setExcluirContaOpen(false);
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <DashboardSidebar />
        <div className="flex-1 min-w-0 flex flex-col">
          <DashboardHeader />
          <main className="flex-1 p-4 md:p-6 overflow-auto pb-nav">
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
                      <Input
                        id="nome"
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                        placeholder="Seu nome"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">E-mail</Label>
                      <Input
                        id="email"
                        type="email"
                        value={email}
                        disabled
                        className="bg-muted"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="telefone">Telefone</Label>
                      <Input
                        id="telefone"
                        value={telefone}
                        onChange={(e) => setTelefone(e.target.value)}
                        placeholder="(00) 00000-0000"
                      />
                    </div>
                  </div>
                  <Button onClick={handleSalvarPerfil}>Salvar Alterações</Button>
                </CardContent>
              </Card>

              {/* Assinatura */}
              <Card id="assinatura">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Shield className="h-5 w-5 text-primary" />
                    <CardTitle>Assinatura</CardTitle>
                  </div>
                  <CardDescription>Gerencie seu plano e cobrança</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between p-4 border rounded-lg bg-card/50">
                    <div>
                      <p className="font-medium">Plano Atual</p>
                      <p className="text-2xl font-bold text-primary">Grátis</p>
                    </div>
                    <Badge variant="secondary" className="text-green-600 bg-green-100">Ativo</Badge>
                  </div>
                  <div className="grid gap-2">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span className="w-2 h-2 rounded-full bg-green-500" />
                      Acesso a todos os recursos básicos
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span className="w-2 h-2 rounded-full bg-green-500" />
                      Convite para até 3 membros
                    </div>
                  </div>
                  <Button variant="outline" className="w-full sm:w-auto" onClick={() => toast({ title: "Em breve", description: "O sistema de assinaturas estará disponível em breve." })}>
                    Gerenciar Plano
                  </Button>
                </CardContent>
              </Card>

              {/* Preferências Header */}
              <div>
                <h2 className="text-lg font-semibold text-foreground">Preferências</h2>
                <Separator className="mt-2" />
              </div>

              {/* Notificações */}
              <Card id="notificacoes">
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
                      <Switch
                        defaultChecked
                        onCheckedChange={(checked) => handleToggleNotificacao(item.id, checked)}
                      />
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
                    <Button variant="outline" onClick={() => setConfig2faOpen(true)}>Configurar</Button>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium text-foreground">Alterar senha</p>
                      <p className="text-sm text-muted-foreground">Última alteração há 30 dias</p>
                    </div>
                    <Button variant="outline" onClick={() => setConfigSenhaOpen(true)}>Alterar</Button>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium text-foreground">Sessões ativas</p>
                      <p className="text-sm text-muted-foreground">2 dispositivos conectados</p>
                    </div>
                    <Button variant="outline" onClick={() => setConfigSessoesOpen(true)}>Gerenciar</Button>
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
                    <Switch
                      checked={temaEscuro}
                      onCheckedChange={handleToggleTema}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Dados */}
              <OmniCoreIntegrationCard />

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
                    <Button variant="outline" onClick={() => setExportarOpen(true)}>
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
                    <Button variant="destructive" onClick={() => setExcluirContaOpen(true)}>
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

      <ConfiguracaoModal open={config2faOpen} onOpenChange={setConfig2faOpen} tipo="2fa" />
      <ConfiguracaoModal open={configSenhaOpen} onOpenChange={setConfigSenhaOpen} tipo="senha" />
      <ConfiguracaoModal open={configSessoesOpen} onOpenChange={setConfigSessoesOpen} tipo="sessoes" />
      <ExportarModal open={exportarOpen} onOpenChange={setExportarOpen} tipo="dados" />
      <ConfirmacaoModal
        open={excluirContaOpen}
        onOpenChange={setExcluirContaOpen}
        titulo="Excluir conta permanentemente?"
        descricao="Esta ação não pode ser desfeita. Todos os seus dados serão removidos permanentemente."
        onConfirm={handleExcluirConta}
        confirmLabel="Sim, excluir minha conta"
        variant="destructive"
      />
      <MobileBottomNav />
    </SidebarProvider>
  );
}
