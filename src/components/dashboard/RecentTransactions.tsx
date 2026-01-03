import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, ShoppingCart, Coffee, Car, Smartphone, Briefcase, Home } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "@/hooks/use-toast";

const transactions = [
  { id: 1, description: "Supermercado Extra", category: "Alimentação", amount: -342.50, date: "Hoje, 14:32", icon: ShoppingCart, iconBg: "bg-orange-100 text-orange-600" },
  { id: 2, description: "Salário - Empresa XYZ", category: "Receita", amount: 8500.00, date: "Ontem, 08:00", icon: Briefcase, iconBg: "bg-success/10 text-success" },
  { id: 3, description: "Café Starbucks", category: "Lazer", amount: -28.90, date: "Ontem, 15:45", icon: Coffee, iconBg: "bg-amber-100 text-amber-600" },
  { id: 4, description: "Uber - Trabalho", category: "Transporte", amount: -45.00, date: "22/12/2025", icon: Car, iconBg: "bg-blue-100 text-blue-600" },
  { id: 5, description: "Recarga Celular", category: "Comunicação", amount: -50.00, date: "21/12/2025", icon: Smartphone, iconBg: "bg-purple-100 text-purple-600" },
  { id: 6, description: "Aluguel", category: "Moradia", amount: -2500.00, date: "20/12/2025", icon: Home, iconBg: "bg-rose-100 text-rose-600" },
];

export function RecentTransactions() {
  const navigate = useNavigate();

  const handleTransactionClick = (transaction: typeof transactions[0]) => {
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
