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
import { chartBuckets, summarize, localToday, type FinanceScope } from "@/lib/financial-period";
import { fetchPeriodTransactions } from "@/lib/financial-query";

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

export function CashFlowChart({ month = localToday().slice(0, 7), scope = "all" }: { month?: string; scope?: FinanceScope }) {
  const [activePeriod, setActivePeriod] = useState("6M");
  const today = localToday();
  const { data: chartData = [], isPending, isError, refetch } = useQuery({
    queryKey: ['cash-flow', month, activePeriod, today, scope],
    queryFn: async () => {
      const buckets = chartBuckets(month, activePeriod, today);
      const transactions = await fetchPeriodTransactions(
        { start: buckets[0].start, end: buckets[buckets.length - 1].end }, scope);
      return buckets.map(bucket => {
        const totals = summarize(transactions, bucket);
        return { month: bucket.label, receitas: totals.income, despesas: totals.expense };
      });
    }
  });

  if (isError) return <Card className="p-4" role="alert">
    Não foi possível carregar o fluxo de caixa. <Button variant="outline" onClick={() => refetch()}>Tentar novamente</Button>
  </Card>;
  if (isPending) return <Card className="p-4" aria-busy="true">Carregando fluxo de caixa…</Card>;
  return (
    <Card className="shadow-soft">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2">
        <div>
          <CardTitle className="text-lg font-display">Fluxo de Caixa</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">Receitas vs Despesas</p>
        </div>
        <div className="flex flex-wrap gap-1 bg-muted p-1 rounded-lg">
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
        <ChartContainer config={chartConfig} className="h-[240px] sm:h-[300px] w-full min-w-0">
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
