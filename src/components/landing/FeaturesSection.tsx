import { motion } from "framer-motion";
import { 
  Wallet, 
  Users, 
  Building2, 
  Bot, 
  CreditCard, 
  BarChart3,
  Shield,
  Zap,
  Globe
} from "lucide-react";

const features = [
  {
    icon: Wallet,
    title: "Gestão Pessoal",
    description: "Controle suas contas, investimentos e metas financeiras com categorização inteligente.",
    color: "primary",
  },
  {
    icon: Users,
    title: "Gestão Familiar",
    description: "Compartilhe contas com até 2 pessoas, defina orçamentos e acompanhe gastos em conjunto.",
    color: "success",
  },
  {
    icon: Building2,
    title: "Gestão Empresarial",
    description: "Fluxo de caixa, DRE, balanço patrimonial e controle contábil completo.",
    color: "accent",
  },
  {
    icon: Bot,
    title: "Assistente IA",
    description: "Planejamento financeiro inteligente com projeções e alertas automáticos.",
    color: "primary",
  },
  {
    icon: CreditCard,
    title: "Integração Bancária",
    description: "Conexão direta com bancos brasileiros via Open Banking para sincronização automática.",
    color: "success",
  },
  {
    icon: BarChart3,
    title: "Relatórios Avançados",
    description: "Gráficos interativos, exportação em PDF/Excel e dashboard personalizável.",
    color: "accent",
  },
  {
    icon: Shield,
    title: "Segurança Total",
    description: "Criptografia de ponta a ponta, 2FA e conformidade com LGPD.",
    color: "primary",
  },
  {
    icon: Zap,
    title: "Mercado Pago & Asaas",
    description: "Receba via Pix, cartão e boleto com as melhores plataformas de pagamento.",
    color: "success",
  },
  {
    icon: Globe,
    title: "100% em Português",
    description: "Interface completa em pt-BR com formatação brasileira de moeda e data.",
    color: "accent",
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5 },
  },
};

export const FeaturesSection = () => {
  return (
    <section id="features" className="py-24 lg:py-32 bg-background relative overflow-hidden">
      {/* Background Decorations */}
      <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-primary/5 to-transparent" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-accent/5 rounded-full blur-3xl" />
      
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto mb-16 lg:mb-20"
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-semibold mb-4">
            Recursos
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold text-foreground mb-6">
            Tudo que você precisa para{" "}
            <span className="text-gradient-primary">dominar suas finanças</span>
          </h2>
          <p className="text-lg text-muted-foreground">
            Uma plataforma completa que cresce com você – do controle pessoal à gestão empresarial.
          </p>
        </motion.div>

        {/* Features Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8"
        >
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              variants={itemVariants}
              className="group relative p-6 lg:p-8 rounded-2xl bg-card border border-border hover:border-primary/30 transition-all duration-300 hover:shadow-elevated hover:-translate-y-1"
            >
              {/* Icon */}
              <div className={`w-14 h-14 rounded-xl flex items-center justify-center mb-5 transition-transform group-hover:scale-110 ${
                feature.color === "success" ? "gradient-success" :
                feature.color === "accent" ? "gradient-gold" :
                "gradient-primary"
              }`}>
                <feature.icon className="w-7 h-7 text-primary-foreground" />
              </div>

              {/* Content */}
              <h3 className="text-xl font-display font-bold text-foreground mb-3">
                {feature.title}
              </h3>
              <p className="text-muted-foreground leading-relaxed">
                {feature.description}
              </p>

              {/* Hover Effect */}
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
};
