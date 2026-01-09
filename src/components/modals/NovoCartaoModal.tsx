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

interface NovoCartaoModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cartaoEditavel?: any;
}

const colorMap: Record<string, string> = {
  'visa': 'bg-blue-600',
  'mastercard': 'bg-red-500',
  'elo': 'bg-yellow-500',
  'amex': 'bg-blue-400',
};

export function NovoCartaoModal({ open, onOpenChange, cartaoEditavel }: NovoCartaoModalProps) {
  const queryClient = useQueryClient();
  const { familyId } = useFamily();
  const [nome, setNome] = useState("");
  const [limite, setLimite] = useState("");
  const [vencimento, setVencimento] = useState("");
  const [bandeira, setBandeira] = useState("");

  useEffect(() => {
    if (cartaoEditavel) {
      setNome(cartaoEditavel.nome);
      setLimite(cartaoEditavel.limite.toString());
      setVencimento(cartaoEditavel.vencimento.toString());
      // Tentar inferir bandeira pela cor ou deixar em branco se não aplicável
      setBandeira("");
    } else {
      setNome("");
      setLimite("");
      setVencimento("");
      setBandeira("");
    }
  }, [cartaoEditavel, open]);

  const createCard = useMutation({
    mutationFn: async (newCard: any) => {
      const { error } = await supabase
        .from('credit_cards')
        .insert(newCard);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['credit_cards'] });
      toast({
        title: "Cartão adicionado!",
        description: `O cartão "${nome}" foi cadastrado com sucesso.`,
      });
      handleClose();
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao adicionar cartão",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const updateCard = useMutation({
    mutationFn: async (updatedCard: any) => {
      const { error } = await supabase
        .from('credit_cards')
        .update(updatedCard)
        .eq('id', cartaoEditavel.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['credit_cards'] });
      toast({
        title: "Cartão atualizado!",
        description: `O cartão "${nome}" foi atualizado com sucesso.`,
      });
      handleClose();
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao atualizar cartão",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleClose = () => {
    setNome("");
    setLimite("");
    setVencimento("");
    setBandeira("");
    onOpenChange(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const cardData = {
      name: nome,
      limit_amount: parseFloat(limite),
      due_day: parseInt(vencimento),
      color: bandeira ? (colorMap[bandeira] || 'bg-gray-500') : (cartaoEditavel?.cor || 'bg-gray-500'),
      family_id: familyId,
    };

    if (cartaoEditavel) {
      updateCard.mutate(cardData);
    } else {
      createCard.mutate(cardData);
    }
  };

  const isPending = createCard.isPending || updateCard.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{cartaoEditavel ? "Editar Cartão" : "Novo Cartão"}</DialogTitle>
          <DialogDescription>
            {cartaoEditavel ? "Edite os detalhes do cartão." : "Adicione um novo cartão de crédito."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="nome">Nome do cartão</Label>
              <Input
                id="nome"
                placeholder="Ex: Nubank, Itaú Platinum..."
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="bandeira">Bandeira</Label>
              <Select value={bandeira} onValueChange={setBandeira}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a bandeira" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="visa">Visa</SelectItem>
                  <SelectItem value="mastercard">Mastercard</SelectItem>
                  <SelectItem value="elo">Elo</SelectItem>
                  <SelectItem value="amex">American Express</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="limite">Limite</Label>
              <Input
                id="limite"
                type="number"
                step="0.01"
                placeholder="0,00"
                value={limite}
                onChange={(e) => setLimite(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="vencimento">Dia do vencimento</Label>
              <Select value={vencimento} onValueChange={setVencimento}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o dia" />
                </SelectTrigger>
                <SelectContent>
                  {[1, 5, 10, 15, 20, 25].map((dia) => (
                    <SelectItem key={dia} value={dia.toString()}>Dia {dia}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancelar
            </Button>
            <Button type="submit" className="gradient-primary" disabled={isPending}>
              {isPending ? "Salvando..." : (cartaoEditavel ? "Salvar" : "Adicionar")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
