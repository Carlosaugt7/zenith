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

interface NovoInvestimentoModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NovoInvestimentoModal({ open, onOpenChange }: NovoInvestimentoModalProps) {
  const queryClient = useQueryClient();
  const { familyId } = useFamily();
  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState("");
  const [valor, setValor] = useState("");
  const [corretora, setCorretora] = useState("");

  const createInvestment = useMutation({
    mutationFn: async (newInvestment: any) => {
      const { error } = await supabase
        .from('investments')
        .insert(newInvestment);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['investments'] });
      toast({
        title: "Investimento registrado!",
        description: `"${nome}" foi adicionado à sua carteira.`,
      });
      setNome("");
      setTipo("");
      setValor("");
      setCorretora("");
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao registrar",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    createInvestment.mutate({
      name: nome,
      type: tipo,
      amount: parseFloat(valor),
      profitability: 0,
      family_id: familyId,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Novo Investimento</DialogTitle>
          <DialogDescription>
            Registre um novo investimento na sua carteira.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="nome">Nome/Ticker</Label>
              <Input
                id="nome"
                placeholder="Ex: PETR4, Tesouro Selic..."
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="tipo">Tipo</Label>
              <Select value={tipo} onValueChange={setTipo}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="acoes">Ações</SelectItem>
                  <SelectItem value="fii">FII</SelectItem>
                  <SelectItem value="etf">ETF</SelectItem>
                  <SelectItem value="renda-fixa">Renda Fixa</SelectItem>
                  <SelectItem value="tesouro">Tesouro Direto</SelectItem>
                  <SelectItem value="cripto">Criptomoedas</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="valor">Valor investido</Label>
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
            <div className="grid gap-2">
              <Label htmlFor="corretora">Corretora</Label>
              <Select value={corretora} onValueChange={setCorretora}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a corretora" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="xp">XP Investimentos</SelectItem>
                  <SelectItem value="clear">Clear</SelectItem>
                  <SelectItem value="rico">Rico</SelectItem>
                  <SelectItem value="nuinvest">Nuinvest</SelectItem>
                  <SelectItem value="btg">BTG Pactual</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="gradient-primary" disabled={createInvestment.isPending}>
              {createInvestment.isPending ? "Adicionando..." : "Adicionar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
