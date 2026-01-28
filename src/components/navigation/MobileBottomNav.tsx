import { useLocation, useNavigate } from "react-router-dom";
import {
    LayoutDashboard,
    Wallet,
    CreditCard,
    ArrowUpDown,
    MoreHorizontal
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet";
import { useState } from "react";

const mainNavItems = [
    { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
    { icon: Wallet, label: "Contas", href: "/contas" },
    { icon: CreditCard, label: "Cartões", href: "/cartoes" },
    { icon: ArrowUpDown, label: "Transações", href: "/transacoes" },
];

const moreNavItems = [
    { label: "Despesas Fixas", href: "/gastos-fixos" },
    { label: "Investimentos", href: "/investimentos" },
    { label: "Metas", href: "/metas" },
    { label: "Relatórios", href: "/relatorios" },
    { label: "Família", href: "/familia" },
    { label: "Empresa", href: "/empresa" },
    { label: "Configurações", href: "/configuracoes" },
    { label: "Ajuda", href: "/ajuda" },
];

export function MobileBottomNav() {
    const location = useLocation();
    const navigate = useNavigate();
    const [moreOpen, setMoreOpen] = useState(false);
    const currentPath = location.pathname;

    const handleNavigate = (href: string) => {
        navigate(href);
        setMoreOpen(false);
    };

    // Verifica se está em alguma das rotas principais
    const isActiveMore = moreNavItems.some(item => currentPath === item.href);

    return (
        <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-card/95 backdrop-blur-lg border-t border-border/50 safe-area-bottom">
            <div className="flex items-center justify-around h-16 px-1">
                {mainNavItems.map((item) => {
                    const isActive = currentPath === item.href;
                    return (
                        <button
                            key={item.href}
                            onClick={() => navigate(item.href)}
                            className={cn(
                                "flex flex-col items-center justify-center gap-0.5 flex-1 h-full py-1 px-2 rounded-lg transition-all duration-200",
                                "active:scale-95 touch-manipulation",
                                isActive
                                    ? "text-primary"
                                    : "text-muted-foreground hover:text-foreground"
                            )}
                        >
                            <div className={cn(
                                "p-1.5 rounded-xl transition-all duration-200",
                                isActive && "bg-primary/10"
                            )}>
                                <item.icon className={cn(
                                    "h-5 w-5 transition-all",
                                    isActive && "scale-110"
                                )} />
                            </div>
                            <span className={cn(
                                "text-[10px] font-medium transition-all",
                                isActive && "font-semibold"
                            )}>
                                {item.label}
                            </span>
                        </button>
                    );
                })}

                {/* Botão Mais */}
                <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
                    <SheetTrigger asChild>
                        <button
                            className={cn(
                                "flex flex-col items-center justify-center gap-0.5 flex-1 h-full py-1 px-2 rounded-lg transition-all duration-200",
                                "active:scale-95 touch-manipulation",
                                isActiveMore
                                    ? "text-primary"
                                    : "text-muted-foreground hover:text-foreground"
                            )}
                        >
                            <div className={cn(
                                "p-1.5 rounded-xl transition-all duration-200",
                                isActiveMore && "bg-primary/10"
                            )}>
                                <MoreHorizontal className={cn(
                                    "h-5 w-5 transition-all",
                                    isActiveMore && "scale-110"
                                )} />
                            </div>
                            <span className={cn(
                                "text-[10px] font-medium transition-all",
                                isActiveMore && "font-semibold"
                            )}>
                                Mais
                            </span>
                        </button>
                    </SheetTrigger>
                    <SheetContent side="bottom" className="rounded-t-3xl pb-8">
                        <SheetHeader className="pb-4">
                            <SheetTitle className="text-center">Mais opções</SheetTitle>
                        </SheetHeader>
                        <div className="grid grid-cols-3 gap-3 px-2">
                            {moreNavItems.map((item) => {
                                const isActive = currentPath === item.href;
                                return (
                                    <button
                                        key={item.href}
                                        onClick={() => handleNavigate(item.href)}
                                        className={cn(
                                            "flex flex-col items-center justify-center gap-2 p-4 rounded-2xl transition-all duration-200",
                                            "active:scale-95 touch-manipulation border",
                                            isActive
                                                ? "bg-primary/10 border-primary/30 text-primary"
                                                : "bg-muted/50 border-transparent hover:bg-muted text-foreground"
                                        )}
                                    >
                                        <span className={cn(
                                            "text-xs font-medium text-center leading-tight",
                                            isActive && "font-semibold"
                                        )}>
                                            {item.label}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </SheetContent>
                </Sheet>
            </div>
        </nav>
    );
}
