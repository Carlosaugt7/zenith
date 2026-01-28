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

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <DashboardSidebar />
        <main className="flex-1 flex flex-col">
          <DashboardHeader />
          <div className="flex-1 p-4 md:p-6 space-y-4 md:space-y-6 overflow-auto pb-nav">
            {/* Balance Overview Cards */}
            <BalanceCards />

            {/* Quick Actions */}
            <QuickActions />

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
              {/* Cash Flow Chart - Takes 2 columns */}
              <div className="lg:col-span-2">
                <CashFlowChart />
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
