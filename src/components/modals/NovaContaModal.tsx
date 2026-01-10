import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
import { toast } from "@/hooks/use-toast";

interface NovaContaModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contaEditavel?: any;
}

const iconMap: Record<string, string> = {
  'corrente': 'Building2',
  'poupanca': 'PiggyBank',
  'investimento': 'TrendingUp',
  'carteira': 'Wallet',
};

const colorMap: Record<string, string> = {
  'corrente': 'bg-blue-500',
  'poupanca': 'bg-green-500',
  'investimento': 'bg-purple-500',
  'carteira': 'bg-amber-500',
};

export function NovaContaModal({ open, onOpenChange, contaEditavel }: NovaContaModalProps) {
  const queryClient = useQueryClient();
  const { familyId } = useFamily();
  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState("");
  const [saldoInicial, setSaldoInicial] = useState("");

  useEffect(() => {
    if (contaEditavel) {
      setNome(contaEditavel.nome);
      setTipo(contaEditavel.tipo || "");
      setSaldoInicial(contaEditavel.saldo.toString());
    } else {
      setNome("");
      setTipo("");
      setSaldoInicial("");
    }
  }, [contaEditavel, open]);

  const createAccount = useMutation({
    mutationFn: async (newAccount: any) => {
      // 1. Criar a conta e retornar o ID
      const { data: account, error } = await supabase
        .from('accounts')
        .insert(newAccount)
        .select()
        .single();

      if (error) throw error;

      // 2. Se houver saldo inicial > 0, criar transação de "Saldo Inicial"
      if (newAccount.balance && newAccount.balance > 0) {
        const { error: txError } = await supabase
          .from('transactions')
          .insert({
            description: `Saldo Inicial - ${newAccount.name}`,
            amount: newAccount.balance,
            type: 'income',
            category: 'Saldo Inicial',
            account_id: account.id,
            date: new Date().toISOString(),
            family_id: newAccount.family_id,
          });

        if (txError) {
          console.error("Erro ao criar transação de saldo inicial:", txError);
          // Não lançar erro para não impedir a criação da conta, apenas logar
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] }); // Atualizar transações também
      queryClient.invalidateQueries({ queryKey: ['dashboard-balances'] }); // Atualizar dashboard
      toast({
        title: "Conta criada!",
        description: `A conta "${nome}" foi adicionada com sucesso.`,
      });
      handleClose();
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao criar conta",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const updateAccount = useMutation({
    mutationFn: async (updatedAccount: any) => {
      const { error } = await supabase
        .from('accounts')
        .update(updatedAccount)
        .eq('id', contaEditavel.id);

      if (error) throw error;

      // Verificar alteração de saldo para gerar transação de ajuste
      const oldBalance = contaEditavel.saldo;
      const newBalance = updatedAccount.balance;
      const diff = newBalance - oldBalance;

      // Se houve alteração significativa (> 0.01)
      if (Math.abs(diff) > 0.01) {
        const isIncome = diff > 0;
        const amount = Math.abs(diff);

        const { error: txError } = await supabase
          .from('transactions')
          .insert({
            description: `Ajuste Manual - ${updatedAccount.name}`,
            amount: amount,
            type: isIncome ? 'income' : 'expense',
            category: 'Ajuste de Saldo',
            account_id: contaEditavel.id,
            date: new Date().toISOString(),
            family_id: updatedAccount.family_id,
          });

        if (txError) {
          console.error("Erro ao criar transação de ajuste:", txError);
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-balances'] });
      toast({
        title: "Conta atualizada!",
        description: `A conta "${nome}" foi atualizada com sucesso.`,
      });
      handleClose();
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao atualizar conta",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleClose = () => {
    setNome("");
    setTipo("");
    setSaldoInicial("");
    onOpenChange(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const accountData = {
      name: nome,
      type: tipo,
      balance: saldoInicial ? parseFloat(saldoInicial) : 0,
      icon_key: iconMap[tipo] || 'Landmark',
      color: colorMap[tipo] || 'bg-gray-500',
      family_id: familyId,
    };

    if (contaEditavel) {
      updateAccount.mutate(accountData);
    } else {
      createAccount.mutate(accountData);
    }
  };

  const isPending = createAccount.isPending || updateAccount.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{contaEditavel ? "Editar Conta" : "Nova Conta"}</DialogTitle>
          <DialogDescription>
            {contaEditavel ? "Edite os detalhes da sua conta." : "Adicione uma nova conta bancária ou carteira."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="nome">Nome da conta</Label>
              <Input
                id="nome"
                placeholder="Ex: Nubank, Itaú..."
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="tipo">Tipo de conta</Label>
              <Select value={tipo} onValueChange={setTipo} required>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="corrente">Conta Corrente</SelectItem>
                  <SelectItem value="poupanca">Poupança</SelectItem>
                  <SelectItem value="investimento">Investimento</SelectItem>
                  <SelectItem value="carteira">Carteira</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="saldo">Saldo atual</Label>
              <Input
                id="saldo"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={saldoInicial}
                onChange={(e) => setSaldoInicial(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">Use ponto para centavos. Ex: 4168.20</p>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancelar
            </Button>
            <Button type="submit" className="gradient-primary" disabled={isPending}>
              {isPending ? "Salvando..." : (contaEditavel ? "Salvar Alterações" : "Criar Conta")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
