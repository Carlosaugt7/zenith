import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Check, Sparkles } from "lucide-react";

const plans = [
  {
    name: "Pessoal",
    description: "Perfeito para controle financeiro individual",
    price: "Grátis",
    period: "para sempre",
    features: [
      "Contas ilimitadas",
      "Categorização automática",
      "Orçamento mensal",
      "Metas financeiras",
      "Relatórios básicos",
      "App web responsivo",
    ],
    cta: "Começar Grátis",
    variant: "outline" as const,
    popular: false,
  },
  {
    name: "Familiar",
    description: "Compartilhe o controle com quem você ama",
    price: "R$ 29",
    period: "/mês",
    features: [
      "Tudo do plano Pessoal",
      "Até 2 membros da família",
      "Contas compartilhadas",
      "Permissões granulares",
      "Relatórios consolidados",
      "Integração bancária",
      "Assistente IA básico",
      "Suporte prioritário",
    ],
    cta: "Iniciar Teste Grátis",
    variant: "gold" as const,
    popular: true,
  },
  {
    name: "Empresarial",
    description: "Gestão financeira completa para sua empresa",
    price: "R$ 99",
    period: "/mês",
    features: [
      "Tudo do plano Familiar",
      "Plano de contas contábil",
      "Fluxo de caixa avançado",
      "DRE e Balanço Patrimonial",
      "Contas a pagar/receber",
      "Emissão de boletos e NF",
      "Mercado Pago & Asaas",
      "Assistente IA completo",
      "API para integrações",
      "Auditoria e LGPD",
    ],
    cta: "Falar com Vendas",
    variant: "default" as const,
    popular: false,
  },
];

export const PricingSection = () => {
  return (
    <section id="pricing" className="py-24 lg:py-32 bg-background relative overflow-hidden">
      {/* Background Decorations */}
      <div className="absolute top-1/2 left-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl -translate-y-1/2" />
      <div className="absolute top-1/3 right-0 w-80 h-80 bg-accent/5 rounded-full blur-3xl" />
      
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-accent/10 text-accent-foreground text-sm font-semibold mb-4">
            Preços
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold text-foreground mb-6">
            Planos que{" "}
            <span className="text-gradient-gold">crescem com você</span>
          </h2>
          <p className="text-lg text-muted-foreground">
            Do controle pessoal à gestão empresarial. Escolha o plano ideal para sua realidade.
          </p>
        </motion.div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 max-w-6xl mx-auto">
          {plans.map((plan, index) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className={`relative p-8 rounded-3xl border transition-all duration-300 hover:-translate-y-2 ${
                plan.popular
                  ? "bg-gradient-to-br from-card via-card to-accent/5 border-accent/30 shadow-gold"
                  : "bg-card border-border hover:border-primary/30 hover:shadow-elevated"
              }`}
            >
              {/* Popular Badge */}
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                  <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full gradient-gold text-accent-foreground text-sm font-semibold shadow-gold">
                    <Sparkles className="w-4 h-4" />
                    Mais Popular
                  </div>
                </div>
              )}

              {/* Plan Header */}
              <div className="mb-8">
                <h3 className="text-2xl font-display font-bold text-foreground mb-2">
                  {plan.name}
                </h3>
                <p className="text-muted-foreground">{plan.description}</p>
              </div>

              {/* Price */}
              <div className="mb-8">
                <span className="text-4xl lg:text-5xl font-display font-bold text-foreground">
                  {plan.price}
                </span>
                <span className="text-muted-foreground ml-1">{plan.period}</span>
              </div>

              {/* Features */}
              <ul className="space-y-4 mb-8">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-3">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                      plan.popular ? "gradient-gold" : "gradient-success"
                    }`}>
                      <Check className="w-3 h-3 text-primary-foreground" />
                    </div>
                    <span className="text-foreground">{feature}</span>
                  </li>
                ))}
              </ul>

              {/* CTA */}
              <Button variant={plan.variant} size="lg" className="w-full">
                {plan.cta}
              </Button>
            </motion.div>
          ))}
        </div>

        {/* Enterprise Note */}
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="text-center text-muted-foreground mt-12"
        >
          Precisa de um plano customizado?{" "}
          <a href="#contact" className="text-primary hover:underline font-medium">
            Fale com nossa equipe
          </a>
        </motion.p>
      </div>
    </section>
  );
};
