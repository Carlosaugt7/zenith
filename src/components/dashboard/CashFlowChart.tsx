import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from "recharts";
import { useState } from "react";

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { startOfMonth, subMonths, format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

const chartConfig = {
  receitas: {
    label: "Receitas",
    color: "hsl(152, 69%, 40%)",
  },
  despesas: {
    label: "Despesas",
    color: "hsl(0, 84%, 60%)",
  },
};

const periods = ["7D", "1M", "3M", "6M", "1A"];

export function CashFlowChart() {
  const [activePeriod, setActivePeriod] = useState("6M");

  const { data: chartData = [] } = useQuery({
    queryKey: ['cash-flow', activePeriod],
    queryFn: async () => {
      const now = new Date();
      let startDate = subMonths(now, 6); // Default 6M

      if (activePeriod === "1A") startDate = subMonths(now, 12);
      if (activePeriod === "3M") startDate = subMonths(now, 3);
      if (activePeriod === "1M") startDate = subMonths(now, 1);

      const { data: transactions } = await supabase
        .from('transactions')
        .select('date, amount, type')
        .gte('date', startDate.toISOString())
        .order('date', { ascending: true });

      if (!transactions) return [];

      const monthlyData: Record<string, { receitas: number, despesas: number }> = {};

      // Initialize months
      let currentMonth = startDate;
      while (currentMonth <= now) {
        const monthKey = format(currentMonth, 'MMM', { locale: ptBR });
        monthlyData[monthKey] = { receitas: 0, despesas: 0 };
        currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1);
      }

      transactions.forEach(t => {
        // Safe date parsing that handles both ISO strings and potentially other formats
        if (!t.date) return;
        const date = new Date(t.date); // Supabase date is string YYYY-MM-DD
        const monthKey = format(date, 'MMM', { locale: ptBR });

        if (monthlyData[monthKey]) {
          if (t.type === 'income') {
            monthlyData[monthKey].receitas += Number(t.amount);
          } else {
            monthlyData[monthKey].despesas += Number(t.amount);
          }
        }
      });

      return Object.entries(monthlyData).map(([month, data]) => ({
        month: month.charAt(0).toUpperCase() + month.slice(1),
        receitas: data.receitas,
        despesas: data.despesas
      }));
    }
  });

  return (
    <Card className="shadow-soft">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle className="text-lg font-display">Fluxo de Caixa</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">Receitas vs Despesas</p>
        </div>
        <div className="flex gap-1 bg-muted p-1 rounded-lg">
          {periods.map((period) => (
            <Button
              key={period}
              variant="ghost"
              size="sm"
              className={`h-7 px-3 text-xs ${activePeriod === period
                  ? "bg-background shadow-sm text-foreground"
                  : "text-muted-foreground hover:text-foreground"
                }`}
              onClick={() => setActivePeriod(period)}
            >
              {period}
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        <ChartContainer config={chartConfig} className="h-[300px] w-full">
          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorReceitas" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(152, 69%, 40%)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(152, 69%, 40%)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorDespesas" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(0, 84%, 60%)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(0, 84%, 60%)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
              tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Area
              type="monotone"
              dataKey="receitas"
              stroke="hsl(152, 69%, 40%)"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorReceitas)"
            />
            <Area
              type="monotone"
              dataKey="despesas"
              stroke="hsl(0, 84%, 60%)"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorDespesas)"
            />
          </AreaChart>
        </ChartContainer>

        {/* Legend */}
        <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-border">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-success" />
            <span className="text-sm text-muted-foreground">Receitas</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-destructive" />
            <span className="text-sm text-muted-foreground">Despesas</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
