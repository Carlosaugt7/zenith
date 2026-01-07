import { useState } from "react";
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

export function NovaContaModal({ open, onOpenChange }: NovaContaModalProps) {
  const queryClient = useQueryClient();
  const { familyId } = useFamily();
  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState("");
  const [saldoInicial, setSaldoInicial] = useState("");

  const createAccount = useMutation({
    mutationFn: async (newAccount: any) => {
      const { error } = await supabase
        .from('accounts')
        .insert(newAccount);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      toast({
        title: "Conta criada!",
        description: `A conta "${nome}" foi adicionada com sucesso.`,
      });
      setNome("");
      setTipo("");
      setSaldoInicial("");
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao criar conta",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    createAccount.mutate({
      name: nome,
      type: tipo,
      balance: saldoInicial ? parseFloat(saldoInicial) : 0,
      icon_key: iconMap[tipo] || 'Landmark',
      color: colorMap[tipo] || 'bg-gray-500',
      family_id: familyId,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Nova Conta</DialogTitle>
          <DialogDescription>
            Adicione uma nova conta bancária ou carteira.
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
              <Label htmlFor="saldo">Saldo inicial</Label>
              <Input
                id="saldo"
                type="number"
                step="0.01"
                placeholder="0,00"
                value={saldoInicial}
                onChange={(e) => setSaldoInicial(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="gradient-primary" disabled={createAccount.isPending}>
              {createAccount.isPending ? "Criando..." : "Criar Conta"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
