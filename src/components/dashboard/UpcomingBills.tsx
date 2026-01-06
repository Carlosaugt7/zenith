import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, AlertCircle, Clock, CheckCircle2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "@/hooks/use-toast";

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { parseISO, differenceInDays, format } from "date-fns";
import { ptBR } from "date-fns/locale";

const getStatusConfig = (status: string, daysLeft: number) => {
  if (status === "paid") return { icon: CheckCircle2, badge: "Pago", badgeClass: "bg-success/10 text-success border-success/20", iconClass: "text-success" };
  if (daysLeft <= 3) return { icon: AlertCircle, badge: `${daysLeft} dias`, badgeClass: "bg-destructive/10 text-destructive border-destructive/20", iconClass: "text-destructive" };
  return { icon: Clock, badge: `${daysLeft} dias`, badgeClass: "bg-warning/10 text-warning border-warning/20", iconClass: "text-warning" };
};

export function UpcomingBills() {
  const navigate = useNavigate();

  const { data: bills = [] } = useQuery({
    queryKey: ['bills'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bills')
        .select('*')
        .eq('status', 'pending')
        .order('due_date', { ascending: true })
        .limit(5);

      if (error) throw error;

      return data.map(bill => {
        const dueDate = new Date(bill.due_date);
        const today = new Date();
        const daysLeft = differenceInDays(dueDate, today);

        return {
          id: bill.id,
          description: bill.description,
          dueDate: format(dueDate, "dd/MM/yyyy"),
          amount: Number(bill.amount),
          status: bill.status,
          daysLeft: daysLeft
        };
      });
    }
  });

  const handlePayBill = (bill: any) => {
    toast({ title: "Pagar conta", description: `Pagando ${bill.description} - R$ ${bill.amount.toLocaleString('pt-BR')}` });
  };

  return (
    <Card className="shadow-soft">
      <CardHeader className="flex flex-row items-center justify-between pb-4">
        <div>
          <CardTitle className="text-lg font-display">Contas a Pagar</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">Próximos vencimentos</p>
        </div>
        <Button variant="ghost" size="sm" className="text-primary gap-1" onClick={() => navigate("/transacoes")}>
          Ver todas
          <ArrowRight className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-3">
          {bills.map((bill) => {
            const config = getStatusConfig(bill.status, bill.daysLeft);
            const StatusIcon = config.icon;
            return (
              <div key={bill.id} className="flex items-center gap-4 p-3 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer" onClick={() => handlePayBill(bill)}>
                <div className="p-2 rounded-lg bg-muted"><StatusIcon className={`h-5 w-5 ${config.iconClass}`} /></div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground truncate">{bill.description}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Vence em {bill.dueDate}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-foreground tabular-nums">{bill.amount.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</p>
                  <Badge variant="outline" className={`text-xs mt-1 ${config.badgeClass}`}>{config.badge}</Badge>
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-4 pt-4 border-t border-border flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Total pendente</span>
          <span className="font-display font-bold text-lg text-foreground">
            {bills.filter((b) => b.status !== "paid").reduce((acc, b) => acc + b.amount, 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
