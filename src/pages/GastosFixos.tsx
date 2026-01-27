import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, MoreVertical, Pencil, Trash, Calendar, Tag, DollarSign, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { NovaDespesaFixaModal } from "@/components/modals/NovaDespesaFixaModal";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/hooks/use-toast";
import { useGenerateMonthlyBills } from "@/hooks/useGenerateMonthlyBills";

export default function GastosFixos() {
    const queryClient = useQueryClient();
    const [modalOpen, setModalOpen] = useState(false);
    const [itemParaEditar, setItemParaEditar] = useState<any>(null);

    // Hook para garantir geração automática de bills
    useGenerateMonthlyBills();

    const { data: despesas = [], isLoading } = useQuery({
        queryKey: ['fixed-expenses'],
        queryFn: async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return [];

            const { data, error } = await supabase
                .from('fixed_expenses')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            return data;
        },
    });

    const toggleActiveMutation = useMutation({
        mutationFn: async ({ id, active }: { id: string, active: boolean }) => {
            const { error } = await supabase
                .from('fixed_expenses')
                .update({ active })
                .eq('id', id);
            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['fixed-expenses'] });
            queryClient.invalidateQueries({ queryKey: ['generate-monthly-bills'] });
            toast({ title: "Status atualizado", description: "O status da despesa foi alterado." });
        },
        onError: (err: any) => {
            toast({ title: "Erro", description: err.message, variant: "destructive" });
        }
    });

    const deleteMutation = useMutation({
        mutationFn: async (id: string) => {
            const { error } = await supabase.from('fixed_expenses').delete().eq('id', id);
            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['fixed-expenses'] });
            toast({ title: "Despesa excluída", description: "A despesa fixa foi removida." });
        },
    });

    const handleEditar = (item: any) => {
        setItemParaEditar(item);
        setModalOpen(true);
    };

    const handleExcluir = (item: any) => {
        if (confirm(`Tem certeza que deseja remover permanentemente "${item.title}"?`)) {
            deleteMutation.mutate(item.id);
        }
    };

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(value);
    };

    return (
        <SidebarProvider>
            <div className="min-h-screen flex w-full bg-background">
                <DashboardSidebar />
                <div className="flex-1 flex flex-col">
                    <DashboardHeader />
                    <main className="flex-1 p-6 overflow-auto">
                        <div className="max-w-7xl mx-auto space-y-6">
                            {/* Header */}
                            <div className="flex items-center justify-between">
                                <div>
                                    <h1 className="text-2xl font-display font-bold text-foreground">Despesas Fixas</h1>
                                    <p className="text-muted-foreground">Gerencie seus gastos recorrentes mensais (Aluguel, Luz, Internet...)</p>
                                </div>
                                <Button
                                    className="gradient-primary text-primary-foreground shadow-primary"
                                    onClick={() => {
                                        setItemParaEditar(null);
                                        setModalOpen(true);
                                    }}
                                >
                                    <Plus className="h-4 w-4 mr-2" />
                                    Nova Despesa Fixa
                                </Button>
                            </div>

                            {/* Resumo de Total */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                                <Card className="bg-gradient-to-br from-violet-600 to-indigo-600 border-none shadow-lg text-white relative overflow-hidden">
                                    <div className="absolute top-0 right-0 p-4 opacity-10">
                                        <DollarSign className="h-24 w-24" />
                                    </div>
                                    <CardHeader className="pb-2 relative z-10">
                                        <CardTitle className="text-white/80 text-sm font-medium uppercase tracking-wider">Custo Fixo Mensal</CardTitle>
                                    </CardHeader>
                                    <CardContent className="relative z-10">
                                        <div className="text-3xl font-bold mb-1">
                                            {formatCurrency(despesas.filter((d: any) => d.active).reduce((acc: number, curr: any) => acc + Number(curr.amount), 0))}
                                        </div>
                                        <p className="text-white/60 text-xs">
                                            Baseado em {despesas.filter((d: any) => d.active).length} despesas ativas
                                        </p>
                                    </CardContent>
                                </Card>
                            </div>

                            {/* Lista */}
                            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                                {isLoading ? (
                                    <div className="col-span-full flex justify-center py-10">
                                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                                    </div>
                                ) : despesas.length === 0 ? (
                                    <div className="col-span-full text-center py-10 text-muted-foreground bg-muted/30 rounded-lg border border-dashed border-muted-foreground/30">
                                        <p>Nenhuma despesa fixa cadastrada.</p>
                                        <Button variant="link" onClick={() => setModalOpen(true)}>Comece adicionando uma!</Button>
                                    </div>
                                ) : (
                                    despesas.map((item: any, index: number) => {
                                        // Paleta de cores suaves e distintas
                                        const colors = [
                                            "from-blue-50 to-indigo-50 border-blue-100 dark:from-blue-950/30 dark:to-indigo-950/30 dark:border-blue-800",
                                            "from-emerald-50 to-teal-50 border-emerald-100 dark:from-emerald-950/30 dark:to-teal-950/30 dark:border-emerald-800",
                                            "from-orange-50 to-amber-50 border-orange-100 dark:from-orange-950/30 dark:to-amber-950/30 dark:border-orange-800",
                                            "from-rose-50 to-pink-50 border-rose-100 dark:from-rose-950/30 dark:to-pink-950/30 dark:border-rose-800",
                                            "from-violet-50 to-purple-50 border-violet-100 dark:from-violet-950/30 dark:to-purple-950/30 dark:border-violet-800",
                                            "from-cyan-50 to-sky-50 border-cyan-100 dark:from-cyan-950/30 dark:to-sky-950/30 dark:border-cyan-800",
                                        ];
                                        const colorClass = colors[index % colors.length];

                                        return (
                                            <motion.div
                                                key={item.id}
                                                initial={{ opacity: 0, scale: 0.95 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                transition={{ delay: index * 0.05 }}
                                            >
                                                <Card className={`relative group transition-all hover:shadow-md bg-gradient-to-br ${colorClass} ${!item.active ? 'opacity-60 grayscale' : ''}`}>
                                                    <CardHeader className="flex flex-row items-start justify-between pb-2">
                                                        <div>
                                                            <CardTitle className="text-lg font-semibold text-foreground/80">{item.title}</CardTitle>
                                                            <CardDescription className="flex items-center gap-1 mt-1 text-muted-foreground/80">
                                                                <Tag className="h-3 w-3" /> {item.category}
                                                            </CardDescription>
                                                        </div>
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 -mr-2 text-muted-foreground hover:text-foreground">
                                                                    <MoreVertical className="h-4 w-4" />
                                                                </Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent align="end">
                                                                <DropdownMenuItem onClick={() => handleEditar(item)}>
                                                                    <Pencil className="mr-2 h-4 w-4" /> Editar
                                                                </DropdownMenuItem>
                                                                <DropdownMenuItem className="text-destructive" onClick={() => handleExcluir(item)}>
                                                                    <Trash className="mr-2 h-4 w-4" /> Excluir
                                                                </DropdownMenuItem>
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    </CardHeader>
                                                    <CardContent>
                                                        <div className="flex items-center justify-between mb-4">
                                                            <div className="flex items-center gap-2 text-muted-foreground">
                                                                <Calendar className="h-4 w-4" />
                                                                <span className="text-sm">Dia {item.due_day}</span>
                                                            </div>
                                                            <div className="font-display font-bold text-lg text-primary/80">
                                                                {formatCurrency(item.amount)}
                                                            </div>
                                                        </div>

                                                        <div className="flex items-center justify-between pt-4 border-t border-black/5 dark:border-white/5">
                                                            <span className="text-xs font-medium uppercase text-muted-foreground tracking-wider">
                                                                {item.active ? 'Ativo' : 'Inativo'}
                                                            </span>
                                                            <Switch
                                                                checked={item.active}
                                                                onCheckedChange={(checked) => toggleActiveMutation.mutate({ id: item.id, active: checked })}
                                                            />
                                                        </div>
                                                    </CardContent>
                                                </Card>
                                            </motion.div>
                                        )
                                    })
                                )}
                            </div>
                        </div>
                    </main>
                </div>
            </div>

            <NovaDespesaFixaModal
                open={modalOpen}
                onOpenChange={(val) => {
                    setModalOpen(val);
                    if (!val) setItemParaEditar(null);
                }}
                despesaParaEditar={itemParaEditar}
            />
        </SidebarProvider>
    );
}
