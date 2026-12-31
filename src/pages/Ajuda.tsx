import { useState } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { MobileBottomNav } from "@/components/navigation/MobileBottomNav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { HelpCircle, Search, MessageCircle, Book, Video, Mail } from "lucide-react";
import { motion } from "framer-motion";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { toast } from "@/hooks/use-toast";

const categorias = [
  { icon: Book, titulo: "Guia de Início", desc: "Aprenda o básico do Zenith", cor: "bg-blue-500" },
  { icon: Video, titulo: "Tutoriais em Vídeo", desc: "Assista e aprenda", cor: "bg-green-500" },
  { icon: MessageCircle, titulo: "Chat de Suporte", desc: "Fale com nossa equipe", cor: "bg-purple-500" },
  { icon: Mail, titulo: "E-mail", desc: "suporte@zenith.com.br", cor: "bg-orange-500" },
];

const faqs = [
  { pergunta: "Como adiciono uma nova conta bancária?", resposta: "Vá em Contas > Nova Conta e preencha os dados da sua conta. Você também pode conectar automaticamente via Open Banking." },
  { pergunta: "Como categorizo minhas transações?", resposta: "Ao registrar uma transação, selecione a categoria desejada. O Zenith também aprende com suas escolhas e sugere categorias automaticamente." },
  { pergunta: "Como compartilho com minha família?", resposta: "Acesse Família > Convidar Membro e envie um convite por e-mail. Você pode definir as permissões de cada membro." },
  { pergunta: "Posso exportar meus dados?", resposta: "Sim! Vá em Configurações > Seus Dados > Exportar. Você pode baixar em formato PDF, Excel ou CSV." },
  { pergunta: "Como funciona a integração bancária?", resposta: "Utilizamos o Open Banking do Banco Central para conectar suas contas de forma segura. Seus dados são criptografados e nunca armazenamos suas senhas." },
  { pergunta: "Como cancelo minha assinatura?", resposta: "Acesse Configurações > Assinatura > Cancelar. Você manterá acesso até o fim do período já pago." },
];

export default function Ajuda() {
  const [busca, setBusca] = useState("");

  const handleCategoriaClick = (categoria: typeof categorias[0]) => {
    if (categoria.titulo === "Chat de Suporte") {
      toast({
        title: "Chat iniciado",
        description: "Um agente irá atendê-lo em breve.",
      });
    } else if (categoria.titulo === "E-mail") {
      window.location.href = "mailto:suporte@zenith.com.br";
    } else if (categoria.titulo === "Tutoriais em Vídeo") {
      toast({
        title: "Tutoriais",
        description: "Abrindo biblioteca de tutoriais...",
      });
    } else if (categoria.titulo === "Guia de Início") {
      toast({
        title: "Guia de Início",
        description: "Abrindo guia para iniciantes...",
      });
    }
  };

  const handleIniciarConversa = () => {
    toast({
      title: "Chat de suporte",
      description: "Conectando com um agente de suporte...",
    });
  };

  const faqsFiltradas = faqs.filter(faq => 
    faq.pergunta.toLowerCase().includes(busca.toLowerCase()) ||
    faq.resposta.toLowerCase().includes(busca.toLowerCase())
  );

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <DashboardSidebar />
        <div className="flex-1 min-w-0 flex flex-col">
          <DashboardHeader />
          <main className="flex-1 p-4 md:p-6 overflow-auto pb-nav">
            <div className="max-w-4xl mx-auto space-y-6">
              {/* Header */}
              <div className="text-center py-8">
                <h1 className="text-3xl font-display font-bold text-foreground mb-2">Central de Ajuda</h1>
                <p className="text-muted-foreground mb-6">Como podemos ajudar você hoje?</p>
                <div className="relative max-w-xl mx-auto">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input 
                    placeholder="Buscar na central de ajuda..." 
                    className="pl-12 h-12 text-lg"
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                  />
                </div>
              </div>

              {/* Categorias */}
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {categorias.map((cat, index) => (
                  <motion.div
                    key={cat.titulo}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card 
                      className="hover:shadow-lg transition-shadow cursor-pointer h-full"
                      onClick={() => handleCategoriaClick(cat)}
                    >
                      <CardContent className="p-6 text-center">
                        <div className={`w-12 h-12 rounded-xl ${cat.cor} flex items-center justify-center mx-auto mb-4`}>
                          <cat.icon className="h-6 w-6 text-white" />
                        </div>
                        <h3 className="font-semibold text-foreground mb-1">{cat.titulo}</h3>
                        <p className="text-sm text-muted-foreground">{cat.desc}</p>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>

              {/* FAQ */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <HelpCircle className="h-5 w-5 text-primary" />
                    Perguntas Frequentes
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Accordion type="single" collapsible className="w-full">
                    {faqsFiltradas.map((faq, index) => (
                      <AccordionItem key={index} value={`item-${index}`}>
                        <AccordionTrigger className="text-left">
                          {faq.pergunta}
                        </AccordionTrigger>
                        <AccordionContent className="text-muted-foreground">
                          {faq.resposta}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </CardContent>
              </Card>

              {/* Contato */}
              <Card className="bg-gradient-to-r from-primary/10 to-accent/10 border-primary/20">
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-semibold text-foreground mb-1">Ainda precisa de ajuda?</h3>
                      <p className="text-muted-foreground">Nossa equipe de suporte está disponível 24/7</p>
                    </div>
                    <Button 
                      className="gradient-primary text-primary-foreground shadow-primary"
                      onClick={handleIniciarConversa}
                    >
                      <MessageCircle className="h-4 w-4 mr-2" />
                      Iniciar Conversa
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </main>
        </div>
      </div>
      <MobileBottomNav />
    </SidebarProvider>
  );
}
