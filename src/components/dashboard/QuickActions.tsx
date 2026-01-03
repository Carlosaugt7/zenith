import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, ArrowDownLeft, RefreshCw, FileText, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NovaTransacaoModal } from "@/components/modals/NovaTransacaoModal";
import { useNavigate } from "react-router-dom";

const actions = [
  { label: "Nova Receita", icon: ArrowDownLeft, variant: "success" as const, tipo: "receita" },
  { label: "Nova Despesa", icon: ArrowUpRight, variant: "destructive" as const, tipo: "despesa" },
  { label: "Transferência", icon: RefreshCw, variant: "primary" as const, tipo: "transferencia" },
  { label: "Pagar Conta", icon: CreditCard, variant: "warning" as const, tipo: "pagar" },
  { label: "Relatório", icon: FileText, variant: "secondary" as const, tipo: "relatorio" },
];

const variantStyles = {
  success: "bg-success/10 text-success hover:bg-success/20 border-success/20",
  destructive: "bg-destructive/10 text-destructive hover:bg-destructive/20 border-destructive/20",
  primary: "bg-primary/10 text-primary hover:bg-primary/20 border-primary/20",
  warning: "bg-warning/10 text-warning hover:bg-warning/20 border-warning/20",
  secondary: "bg-muted text-muted-foreground hover:bg-muted/80 border-border",
};

export function QuickActions() {
  const [transacaoOpen, setTransacaoOpen] = useState(false);
  const [tipoTransacao, setTipoTransacao] = useState<"receita" | "despesa" | "transferencia">("despesa");
  const navigate = useNavigate();

  const handleAction = (tipo: string) => {
    if (tipo === "receita" || tipo === "despesa" || tipo === "transferencia") {
      setTipoTransacao(tipo);
      setTransacaoOpen(true);
    } else if (tipo === "pagar") {
      navigate("/cartoes");
    } else if (tipo === "relatorio") {
      navigate("/relatorios");
    }
  };

  return (
    <>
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
            onClick={() => handleAction(action.tipo)}
          >
            <action.icon className="h-4 w-4" />
            <span className="hidden sm:inline">{action.label}</span>
          </Button>
        ))}
      </motion.div>

      <NovaTransacaoModal open={transacaoOpen} onOpenChange={setTransacaoOpen} tipo={tipoTransacao} />
    </>
  );
}
