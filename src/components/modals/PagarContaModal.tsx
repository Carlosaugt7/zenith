import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { format } from "date-fns";

const formSchema = z.object({
    accountId: z.string().min(1, "Selecione uma conta"),
    paymentDate: z.string().min(1, "Data é obrigatória"),
});

interface PagarContaModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    bill: any;
}

export function PagarContaModal({ open, onOpenChange, bill }: PagarContaModalProps) {
    const queryClient = useQueryClient();

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            accountId: "",
            paymentDate: format(new Date(), "yyyy-MM-dd"), // Default today
        },
    });

    const { data: accounts = [] } = useQuery({
        queryKey: ['accounts-simple'],
        queryFn: async () => {
            const { data } = await supabase.from('accounts').select('id, name, balance');
            return data || [];
        }
    });

    const mutation = useMutation({
        mutationFn: async (values: z.infer<typeof formSchema>) => {
            if (!bill) return;

            const { error } = await supabase.rpc('rpc_pay_bill', {
                p_bill_id: bill.id,
                p_account_id: values.accountId,
                p_payment_date: values.paymentDate,
                p_idempotency_key: crypto.randomUUID(),
            });

            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['bills'] });
            queryClient.invalidateQueries({ queryKey: ['transactions'] });
            queryClient.invalidateQueries({ queryKey: ['accounts'] });
            queryClient.invalidateQueries({ queryKey: ['cash-flow'] });
            queryClient.invalidateQueries({ queryKey: ['dashboard-balances'] });
            queryClient.invalidateQueries({ queryKey: ['reports-summary'] });

            toast({ title: "Conta Paga", description: "Pagamento registrado com sucesso!" });
            onOpenChange(false);
        },
        onError: (err: any) => {
            toast({ title: "Erro no pagamento", description: err.message, variant: "destructive" });
        }
    });

    const onSubmit = (values: z.infer<typeof formSchema>) => {
        mutation.mutate(values);
    };

    if (!bill) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[400px]">
                <DialogHeader>
                    <DialogTitle>Pagar Conta</DialogTitle>
                    <DialogDescription>
                        Confirmar pagamento de transaction <strong>{bill.description}</strong> no valor de <strong>{bill.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</strong>.
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="accountId"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Pagar com:</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Selecione a conta" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {accounts.map((acc: any) => (
                                                <SelectItem key={acc.id} value={acc.id}>
                                                    {acc.name} (R$ {Number(acc.balance).toFixed(2)})
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="paymentDate"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Data do Pagamento</FormLabel>
                                    <FormControl>
                                        <Input type="date" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <Button type="submit" className="w-full gradient-primary" disabled={mutation.isPending}>
                            {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Confirmar Pagamento
                        </Button>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
