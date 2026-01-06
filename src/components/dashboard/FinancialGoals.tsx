import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Plane, Car, GraduationCap, Home, Smartphone, PiggyBank } from "lucide-react";

import { NovaMetaModal } from "@/components/modals/NovaMetaModal";
import { toast } from "@/hooks/use-toast";

// Icon mapping to convert string key to component
const iconMap: Record<string, any> = {
  'plane': Plane,
  'car': Car,
  'graduation': GraduationCap,
  'home': Home,
  'phone': Smartphone,
  'piggy': PiggyBank
};

export function FinancialGoals() {
  const [novaMetaOpen, setNovaMetaOpen] = useState(false);

  const { data: goals = [] } = useQuery({
    queryKey: ['goals'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('goals')
        .select('*')
        .order('deadline', { ascending: true });

      if (error) throw error;

      return data.map(g => ({
        id: g.id,
        name: g.name,
        target: Number(g.target_amount),
        current: Number(g.current_amount),
        icon: iconMap[g.icon_key] || Home, // Default icon
        iconBg: g.color || 'bg-gray-100 text-gray-600',
        deadline: new Date(g.deadline).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })
      }));
    }
  });

  const handleGoalClick = (goal: any) => {
    toast({ title: goal.name, description: `Progresso: ${Math.round((goal.current / goal.target) * 100)}% • Prazo: ${goal.deadline}` });
  };

  return (
    <>
      <Card className="shadow-soft h-full">
        <CardHeader className="flex flex-row items-center justify-between pb-4">
          <div>
            <CardTitle className="text-lg font-display">Metas Financeiras</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">Acompanhe seu progresso</p>
          </div>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => setNovaMetaOpen(true)}>
            <Plus className="h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent className="pt-0 space-y-4">
          {goals.map((goal) => {
            const percentage = Math.round((goal.current / goal.target) * 100);
            return (
              <div key={goal.id} className="p-3 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer" onClick={() => handleGoalClick(goal)}>
                <div className="flex items-center gap-3 mb-3">
                  <div className={`p-2 rounded-lg ${goal.iconBg}`}><goal.icon className="h-4 w-4" /></div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground text-sm truncate">{goal.name}</p>
                    <p className="text-xs text-muted-foreground">{goal.deadline}</p>
                  </div>
                  <span className="text-sm font-semibold text-primary">{percentage}%</span>
                </div>
                <Progress value={percentage} className="h-2" />
                <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                  <span>{goal.current.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</span>
                  <span>{goal.target.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</span>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
      <NovaMetaModal open={novaMetaOpen} onOpenChange={setNovaMetaOpen} />
    </>
  );
}
