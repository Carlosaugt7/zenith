import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";

const formSchema = z.object({
    title: z.string().min(1, "Título é obrigatório"),
    amount: z.string().min(1, "Valor é obrigatório"),
    category: z.string().min(1, "Categoria é obrigatória"),
    due_day: z.string().refine((val) => {
        const num = parseInt(val);
        return num >= 1 && num <= 31;
    }, "Dia deve ser entre 1 e 31"),
});

interface NovaDespesaFixaModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    despesaParaEditar?: any;
}

export function NovaDespesaFixaModal({ open, onOpenChange, despesaParaEditar }: NovaDespesaFixaModalProps) {
    const queryClient = useQueryClient();

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            title: "",
            amount: "",
            category: "Casa", // Default
            due_day: "",
        },
    });

    useEffect(() => {
        if (despesaParaEditar) {
            form.reset({
                title: despesaParaEditar.title,
                amount: despesaParaEditar.amount.toString(),
                category: despesaParaEditar.category,
                due_day: despesaParaEditar.due_day.toString(),
            });
        } else {
            form.reset({
                title: "",
                amount: "",
                category: "Casa",
                due_day: "",
            });
        }
    }, [despesaParaEditar, form, open]);

    const mutation = useMutation({
        mutationFn: async (values: z.infer<typeof formSchema>) => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error("Usuário não autenticado");

            const payload = {
                user_id: user.id,
                title: values.title,
                amount: parseFloat(values.amount.replace(',', '.')), // Basic sanitize
                category: values.category,
                due_day: parseInt(values.due_day),
            };

            if (despesaParaEditar) {
                const { error } = await supabase
                    .from('fixed_expenses')
                    .update(payload)
                    .eq('id', despesaParaEditar.id);
                if (error) throw error;
            } else {
                const { error } = await supabase
                    .from('fixed_expenses')
                    .insert(payload);
                if (error) throw error;
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['fixed-expenses'] });
            // Também invalidar a geração de bills caso precise refazer
            queryClient.invalidateQueries({ queryKey: ['generate-monthly-bills'] });

            toast({
                title: despesaParaEditar ? "Despesa atualizada" : "Despesa criada",
                description: `A despesa fixa "${form.getValues().title}" foi salva com sucesso.`,
            });
            onOpenChange(false);
            form.reset();
        },
        onError: (error: any) => {
            toast({
                title: "Erro",
                description: error.message,
                variant: "destructive",
            });
        },
    });

    const onSubmit = (values: z.infer<typeof formSchema>) => {
        mutation.mutate(values);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>{despesaParaEditar ? "Editar Despesa Fixa" : "Nova Despesa Fixa"}</DialogTitle>
                    <DialogDescription>
                        {despesaParaEditar
                            ? "Edite os detalhes da despesa recorrente."
                            : "Adicione uma despesa que se repete todo mês (ex: Aluguel, Internet)."}
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="title"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Título</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Ex: Internet Claro" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="amount"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Valor (R$)</FormLabel>
                                        <FormControl>
                                            <Input type="number" step="0.01" placeholder="0.00" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="due_day"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Dia de Vencimento</FormLabel>
                                        <FormControl>
                                            <Input type="number" min="1" max="31" placeholder="Dia (1-31)" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                            control={form.control}
                            name="category"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Categoria</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Selecione uma categoria" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="Casa">Casa</SelectItem>
                                            <SelectItem value="Aluguel">Aluguel</SelectItem>
                                            <SelectItem value="Internet">Internet</SelectItem>
                                            <SelectItem value="Luz">Luz</SelectItem>
                                            <SelectItem value="Água">Água</SelectItem>
                                            <SelectItem value="Serviços">Serviços</SelectItem>
                                            <SelectItem value="Outros">Outros</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <Button type="submit" className="w-full gradient-primary" disabled={mutation.isPending}>
                            {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {despesaParaEditar ? "Salvar Alterações" : "Criar Despesa Fixa"}
                        </Button>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
