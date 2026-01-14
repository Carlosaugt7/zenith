import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useFamily } from "@/hooks/useFamily";
import { Switch } from "@/components/ui/switch";

interface NovaContaPagarModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    contaEditavel?: {
        id: string;
        description: string;
        amount: number;
        due_date: string;
        category: string;
        supplier: string;
        notes: string;
        recurrent: boolean;
        recurrence_type: string | null;
    } | null;
}

const categorias = [
    "Fornecedores",
    "Aluguel",
    "Água",
    "Luz",
    "Internet",
    "Telefone",
    "Impostos",
    "Salários",
    "Marketing",
    "Manutenção",
    "Outros",
];

export function NovaContaPagarModal({ open, onOpenChange, contaEditavel }: NovaContaPagarModalProps) {
    const queryClient = useQueryClient();
    const { familyId } = useFamily();

    const [description, setDescription] = useState(contaEditavel?.description || "");
    const [amount, setAmount] = useState(contaEditavel?.amount?.toString() || "");
    const [dueDate, setDueDate] = useState(contaEditavel?.due_date || "");
    const [category, setCategory] = useState(contaEditavel?.category || "");
    const [supplier, setSupplier] = useState(contaEditavel?.supplier || "");
    const [notes, setNotes] = useState(contaEditavel?.notes || "");
    const [recurrent, setRecurrent] = useState(contaEditavel?.recurrent || false);
    const [recurrenceType, setRecurrenceType] = useState(contaEditavel?.recurrence_type || "");
    const [loading, setLoading] = useState(false);

    const resetForm = () => {
        setDescription("");
        setAmount("");
        setDueDate("");
        setCategory("");
        setSupplier("");
        setNotes("");
        setRecurrent(false);
        setRecurrenceType("");
    };

    const handleClose = () => {
        resetForm();
        onOpenChange(false);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            const data = {
                description,
                amount: parseFloat(amount),
                due_date: dueDate,
                category,
                supplier,
                notes,
                recurrent,
                recurrence_type: recurrent ? recurrenceType : null,
                family_id: familyId,
                status: 'pending',
            };

            if (contaEditavel?.id) {
                const { error } = await supabase
                    .from('payables')
                    .update(data)
                    .eq('id', contaEditavel.id);
                if (error) throw error;
                toast({ title: "Conta atualizada!", description: "A conta a pagar foi atualizada com sucesso." });
            } else {
                const { error } = await supabase.from('payables').insert(data);
                if (error) throw error;
                toast({ title: "Conta criada!", description: "A conta a pagar foi cadastrada com sucesso." });
            }

            queryClient.invalidateQueries({ queryKey: ['payables'] });
            handleClose();
        } catch (error: any) {
            toast({ title: "Erro", description: error.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>{contaEditavel ? "Editar Conta a Pagar" : "Nova Conta a Pagar"}</DialogTitle>
                    <DialogDescription>
                        {contaEditavel ? "Atualize os dados da conta a pagar." : "Cadastre uma nova despesa a pagar."}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit}>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="description">Descrição *</Label>
                            <Input
                                id="description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Ex: Fatura de energia"
                                required
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="amount">Valor (R$) *</Label>
                                <Input
                                    id="amount"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    placeholder="0,00"
                                    required
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="dueDate">Vencimento *</Label>
                                <Input
                                    id="dueDate"
                                    type="date"
                                    value={dueDate}
                                    onChange={(e) => setDueDate(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="category">Categoria</Label>
                                <Select value={category} onValueChange={setCategory}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Selecione" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {categorias.map((cat) => (
                                            <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="supplier">Fornecedor</Label>
                                <Input
                                    id="supplier"
                                    value={supplier}
                                    onChange={(e) => setSupplier(e.target.value)}
                                    placeholder="Nome do fornecedor"
                                />
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="notes">Observações</Label>
                            <Textarea
                                id="notes"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Anotações adicionais..."
                                rows={2}
                            />
                        </div>

                        <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                            <div>
                                <Label htmlFor="recurrent" className="font-medium">Conta Recorrente</Label>
                                <p className="text-sm text-muted-foreground">Repetir esta conta automaticamente</p>
                            </div>
                            <Switch
                                id="recurrent"
                                checked={recurrent}
                                onCheckedChange={setRecurrent}
                            />
                        </div>

                        {recurrent && (
                            <div className="grid gap-2">
                                <Label>Frequência</Label>
                                <Select value={recurrenceType} onValueChange={setRecurrenceType}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Selecione a frequência" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="weekly">Semanal</SelectItem>
                                        <SelectItem value="monthly">Mensal</SelectItem>
                                        <SelectItem value="yearly">Anual</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={handleClose}>
                            Cancelar
                        </Button>
                        <Button type="submit" className="gradient-primary" disabled={loading}>
                            {loading ? "Salvando..." : contaEditavel ? "Atualizar" : "Cadastrar"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
