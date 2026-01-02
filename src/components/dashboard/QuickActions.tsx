import { motion } from "framer-motion";
import { Plus, ArrowUpRight, ArrowDownLeft, RefreshCw, FileText, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";

const actions = [
  {
    label: "Nova Receita",
    icon: ArrowDownLeft,
    variant: "success" as const,
  },
  {
    label: "Nova Despesa",
    icon: ArrowUpRight,
    variant: "destructive" as const,
  },
  {
    label: "Transferência",
    icon: RefreshCw,
    variant: "primary" as const,
  },
  {
    label: "Pagar Conta",
    icon: CreditCard,
    variant: "warning" as const,
  },
  {
    label: "Relatório",
    icon: FileText,
    variant: "secondary" as const,
  },
];

const variantStyles = {
  success: "bg-success/10 text-success hover:bg-success/20 border-success/20",
  destructive: "bg-destructive/10 text-destructive hover:bg-destructive/20 border-destructive/20",
  primary: "bg-primary/10 text-primary hover:bg-primary/20 border-primary/20",
  warning: "bg-warning/10 text-warning hover:bg-warning/20 border-warning/20",
  secondary: "bg-muted text-muted-foreground hover:bg-muted/80 border-border",
};

export function QuickActions() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3, duration: 0.5 }}
      className="flex flex-wrap gap-2"
    >
      {actions.map((action) => (
        <Button
          key={action.label}
          variant="outline"
          size="sm"
          className={`gap-2 rounded-full border ${variantStyles[action.variant]}`}
        >
          <action.icon className="h-4 w-4" />
          <span className="hidden sm:inline">{action.label}</span>
        </Button>
      ))}
    </motion.div>
  );
}
