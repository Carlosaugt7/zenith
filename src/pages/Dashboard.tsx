import { useState } from "react";
import { localToday, shiftMonth, type FinanceScope } from "@/lib/financial-period";
import { Button } from "@/components/ui/button";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { BalanceCards } from "@/components/dashboard/BalanceCards";
import { CashFlowChart } from "@/components/dashboard/CashFlowChart";
import { RecentTransactions } from "@/components/dashboard/RecentTransactions";
import { UpcomingBills } from "@/components/dashboard/UpcomingBills";
import { FinancialGoals } from "@/components/dashboard/FinancialGoals";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { SidebarProvider } from "@/components/ui/sidebar";
import { MobileBottomNav } from "@/components/navigation/MobileBottomNav";

import { useGenerateMonthlyBills } from "@/hooks/useGenerateMonthlyBills";

const Dashboard = () => {
  // Ensure monthly bills are generated when visiting dashboard
  useGenerateMonthlyBills();
  const [month, setMonth] = useState(() => localToday().slice(0, 7));
  const [scope, setScope] = useState<FinanceScope>("all");
  const currentMonth = localToday().slice(0, 7);

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <DashboardSidebar />
        <main className="flex-1 min-w-0 flex flex-col">
          <DashboardHeader />
          <div className="flex-1 p-4 md:p-6 space-y-4 md:space-y-6 overflow-auto pb-nav">
            {/* Balance Overview Cards */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Mês anterior">‹</Button>
                <label className="text-sm" htmlFor="dashboard-month">Período</label>
                <input id="dashboard-month" type="month" className="min-w-0 rounded-md border bg-background p-2" value={month} max={currentMonth}
                  onChange={e => { if (/^\d{4}-\d{2}$/.test(e.target.value) && e.target.value <= currentMonth) setMonth(e.target.value); }} />
                <Button variant="outline" disabled={month >= currentMonth} onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Próximo mês">›</Button>
              </div>
              <div className="flex flex-wrap gap-1 bg-muted p-1 rounded-lg">
                {([
                  ["all", "Consolidado"],
                  ["personal", "Pessoal"],
                  ["business", "OmniCore2"],
                ] as const).map(([key, label]) => (
                  <Button
                    key={key}
                    variant="ghost"
                    size="sm"
                    className={`h-8 px-3 text-xs ${scope === key ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"}`}
                    onClick={() => setScope(key)}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            </div>
            <BalanceCards month={month} scope={scope} />

            {/* Quick Actions */}
            <QuickActions />

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
              {/* Cash Flow Chart - Takes 2 columns */}
              <div className="lg:col-span-2">
                <CashFlowChart month={month} scope={scope} />
              </div>

              {/* Financial Goals */}
              <div className="lg:col-span-1">
                <FinancialGoals />
              </div>
            </div>

            {/* Bottom Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
              {/* Recent Transactions */}
              <RecentTransactions />

              {/* Upcoming Bills */}
              <UpcomingBills />
            </div>
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />
    </SidebarProvider>
  );
};

export default Dashboard;
