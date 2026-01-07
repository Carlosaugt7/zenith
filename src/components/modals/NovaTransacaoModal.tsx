import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useFamily } from "@/hooks/useFamily";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/hooks/use-toast";

interface NovaTransacaoModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tipo?: "receita" | "despesa" | "transferencia";
}

export function NovaTransacaoModal({ open, onOpenChange, tipo: tipoInicial = "despesa" }: NovaTransacaoModalProps) {
  const queryClient = useQueryClient();
  const { familyId } = useFamily();
  const [tipo, setTipo] = useState<string>(tipoInicial);
  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [categoria, setCategoria] = useState("");
  const [conta, setConta] = useState("");

  const { data: accounts = [], isLoading: isLoadingAccounts } = useQuery({
    queryKey: ['accounts-modal'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('accounts')
        .select('id, name')
        .order('name');

      if (error) {
        console.error("Erro ao buscar contas:", error);
        throw error;
      }
      return data;
    },
  });

  const createTransaction = useMutation({
    mutationFn: async (newTransaction: any) => {
      const { error } = await supabase
        .from('transactions')
        .insert(newTransaction);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      toast({
        title: "Sucesso",
        description: "Transação registrada com sucesso!",
      });
      setDescricao("");
      setValor("");
      setCategoria("");
      setConta("");
      onOpenChange(false);
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: `Erro ao registrar: ${error.message}`,
        variant: "destructive",
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!conta) {
      toast({ title: "Erro", description: "Selecione uma conta", variant: "destructive" });
      return;
    }

    createTransaction.mutate({
      description: descricao,
      amount: parseFloat(valor),
      category: categoria,
      type: tipo === "receita" ? "income" : "expense",
      account_id: conta,
      date: new Date().toISOString(),
      family_id: familyId,
    });
  };

  const categorias = tipo === "receita"
    ? ["Salário", "Freelance", "Investimentos", "Outros"]
    : ["Alimentação", "Transporte", "Moradia", "Saúde", "Lazer", "Educação", "Outros"];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Nova Transação</DialogTitle>
          <DialogDescription>
            Registre uma nova movimentação financeira.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <Tabs value={tipo} onValueChange={setTipo} className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="receita" className="text-success data-[state=active]:bg-success/20">
                  Receita
                </TabsTrigger>
                <TabsTrigger value="despesa" className="text-destructive data-[state=active]:bg-destructive/20">
                  Despesa
                </TabsTrigger>
                <TabsTrigger value="transferencia" className="text-primary data-[state=active]:bg-primary/20">
                  Transferência
                </TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="grid gap-2">
              <Label htmlFor="descricao">Descrição</Label>
              <Input
                id="descricao"
                placeholder="Ex: Supermercado, Salário..."
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="valor">Valor</Label>
              <Input
                id="valor"
                type="number"
                step="0.01"
                placeholder="0,00"
                value={valor}
                onChange={(e) => setValor(e.target.value)}
                required
              />
            </div>
            {tipo !== "transferencia" && (
              <div className="grid gap-2">
                <Label htmlFor="categoria">Categoria</Label>
                <Select value={categoria} onValueChange={setCategoria}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    {categorias.map((cat) => (
                      <SelectItem key={cat} value={cat.toLowerCase()}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="grid gap-2">
              <Label htmlFor="conta">{tipo === "transferencia" ? "Conta de origem" : "Conta"}</Label>
              <Select value={conta} onValueChange={setConta}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a conta" />
                </SelectTrigger>
                <SelectContent>
                  {isLoadingAccounts ? (
                    <SelectItem value="loading" disabled>Carregando contas...</SelectItem>
                  ) : accounts.length === 0 ? (
                    <SelectItem value="empty" disabled>Nenhuma conta encontrada</SelectItem>
                  ) : (
                    accounts.map((acc) => (
                      <SelectItem key={acc.id} value={acc.id}>
                        {acc.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="gradient-primary">Salvar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
