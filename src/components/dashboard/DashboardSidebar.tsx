import {
  LayoutDashboard,
  Wallet,
  ArrowUpDown,
  Target,
  FileText,
  Settings,
  HelpCircle,
  CreditCard,
  PiggyBank,
  Users,
  Calendar,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { Link, useLocation } from "react-router-dom";

const mainMenuItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
  { icon: Wallet, label: "Contas", href: "/contas" },
  { icon: Calendar, label: "Despesas Fixas", href: "/gastos-fixos" },
  { icon: ArrowUpDown, label: "Transações", href: "/transacoes" },
  { icon: CreditCard, label: "Cartões", href: "/cartoes" },
  { icon: PiggyBank, label: "Investimentos", href: "/investimentos" },
  { icon: Target, label: "Metas", href: "/metas" },
  { icon: FileText, label: "Relatórios", href: "/relatorios" },
  { icon: Users, label: "Família", href: "/familia" },
];

const supportItems = [
  { icon: Settings, label: "Configurações", href: "/configuracoes" },
  { icon: HelpCircle, label: "Ajuda", href: "/ajuda" },
];

export function DashboardSidebar() {
  const location = useLocation();
  const currentPath = location.pathname;

  return (
    <Sidebar className="border-r border-border">
      <SidebarHeader className="p-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-primary">
            <span className="text-primary-foreground font-display font-bold text-lg">Z</span>
          </div>
          <div>
            <h1 className="font-display font-bold text-lg text-foreground">Zenith</h1>
            <p className="text-xs text-muted-foreground">Gestão Financeira</p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2 py-4">
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-3 mb-2">
            Principal
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainMenuItems.map((item) => (
                <SidebarMenuItem key={item.label}>
                  <SidebarMenuButton
                    asChild
                    className={`w-full justify-start gap-3 px-3 py-2.5 rounded-lg transition-all ${
                      currentPath === item.href
                        ? "bg-primary text-primary-foreground shadow-primary"
                        : "hover:bg-muted text-foreground"
                    }`}
                  >
                    <Link to={item.href}>
                      <item.icon className="h-5 w-5" />
                      <span className="font-medium">{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-2 border-t border-border">
        <SidebarMenu>
          {supportItems.map((item) => (
            <SidebarMenuItem key={item.label}>
              <SidebarMenuButton
                asChild
                className={`w-full justify-start gap-3 px-3 py-2 rounded-lg transition-all ${
                  currentPath === item.href
                    ? "bg-primary text-primary-foreground shadow-primary"
                    : "hover:bg-muted text-foreground"
                }`}
              >
                <Link to={item.href}>
                  <item.icon className="h-5 w-5" />
                  <span className="font-medium">{item.label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
