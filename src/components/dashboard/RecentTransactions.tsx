import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, ShoppingCart, Coffee, Car, Smartphone, Briefcase, Home } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "@/hooks/use-toast";

import { formatDay } from "@/lib/financial-period";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function RecentTransactions() {
  const navigate = useNavigate();

  const { data: transactions = [] } = useQuery({
    queryKey: ['recent-transactions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .order('date', { ascending: false })
        .limit(5);

      if (error) throw error;

      return data.map(t => ({
        id: t.id,
        description: t.description,
        category: t.category,
        amount: t.type === 'expense' ? -Number(t.amount) : Number(t.amount),
        date: formatDay(t.date),
        icon: ShoppingCart, // Idealmente mapearia categoria para icone
        iconBg: t.type === 'income' ? "bg-success/10 text-success" : "bg-orange-100 text-orange-600"
      }));
    }
  });

  const handleTransactionClick = (transaction: any) => {
    toast({
      title: transaction.description,
      description: `${transaction.category} • ${transaction.date}`,
    });
  };

  return (
    <Card className="shadow-soft">
      <CardHeader className="flex flex-row items-center justify-between pb-4">
        <div>
          <CardTitle className="text-lg font-display">Transações Recentes</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">Últimas movimentações</p>
        </div>
        <Button variant="ghost" size="sm" className="text-primary gap-1" onClick={() => navigate("/transacoes")}>
          Ver todas
          <ArrowRight className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-3">
          {transactions.map((transaction) => (
            <div
              key={transaction.id}
              className="flex items-center gap-4 p-3 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
              onClick={() => handleTransactionClick(transaction)}
            >
              <div className={`p-2.5 rounded-xl ${transaction.iconBg}`}>
                <transaction.icon className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-foreground truncate">{transaction.description}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <Badge variant="secondary" className="text-xs font-normal">{transaction.category}</Badge>
                  <span className="text-xs text-muted-foreground">{transaction.date}</span>
                </div>
              </div>
              <p className={`font-semibold tabular-nums ${transaction.amount > 0 ? "text-success" : "text-foreground"}`}>
                {transaction.amount > 0 ? "+" : ""}
                {transaction.amount.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
