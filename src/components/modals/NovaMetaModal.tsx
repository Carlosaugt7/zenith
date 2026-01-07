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

interface NovaMetaModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NovaMetaModal({ open, onOpenChange }: NovaMetaModalProps) {
  const queryClient = useQueryClient();
  const { familyId } = useFamily();
  const [nome, setNome] = useState("");
  const [valorTotal, setValorTotal] = useState("");
  const [valorInicial, setValorInicial] = useState("");
  const [prazo, setPrazo] = useState("");
  const [icone, setIcone] = useState("");

  const createGoal = useMutation({
    mutationFn: async (newGoal: any) => {
      const { error } = await supabase
        .from('goals')
        .insert(newGoal);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      toast({
        title: "Meta criada!",
        description: `Meta "${nome}" criada com sucesso.`,
      });
      setNome("");
      setValorTotal("");
      setValorInicial("");
      setPrazo("");
      setIcone("");
      onOpenChange(false);
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: `Erro ao criar meta: ${error.message}`,
        variant: "destructive",
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Simple color mapping based on icon choice
    const colorMap: Record<string, string> = {
      'plane': 'bg-blue-100 text-blue-600',
      'car': 'bg-purple-100 text-purple-600',
      'home': 'bg-rose-100 text-rose-600',
      'graduation': 'bg-amber-100 text-amber-600',
      'phone': 'bg-gray-100 text-gray-600',
      'piggy': 'bg-green-100 text-green-600'
    };

    createGoal.mutate({
      name: nome,
      target_amount: parseFloat(valorTotal),
      current_amount: valorInicial ? parseFloat(valorInicial) : 0,
      deadline: `${prazo}-01`,
      icon_key: icone,
      color: colorMap[icone] || 'bg-gray-100 text-gray-600',
      family_id: familyId,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Nova Meta</DialogTitle>
          <DialogDescription>
            Defina uma nova meta financeira para acompanhar.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="nome">Nome da meta</Label>
              <Input
                id="nome"
                placeholder="Ex: Viagem, Carro novo..."
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="icone">Ícone</Label>
              <Select value={icone} onValueChange={setIcone}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione um ícone" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="plane">✈️ Viagem</SelectItem>
                  <SelectItem value="car">🚗 Carro</SelectItem>
                  <SelectItem value="home">🏠 Casa</SelectItem>
                  <SelectItem value="graduation">🎓 Educação</SelectItem>
                  <SelectItem value="phone">📱 Eletrônicos</SelectItem>
                  <SelectItem value="piggy">🐷 Reserva</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="valorTotal">Valor total</Label>
              <Input
                id="valorTotal"
                type="number"
                step="0.01"
                placeholder="0,00"
                value={valorTotal}
                onChange={(e) => setValorTotal(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="valorInicial">Valor já guardado (opcional)</Label>
              <Input
                id="valorInicial"
                type="number"
                step="0.01"
                placeholder="0,00"
                value={valorInicial}
                onChange={(e) => setValorInicial(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="prazo">Prazo</Label>
              <Input
                id="prazo"
                type="month"
                value={prazo}
                onChange={(e) => setPrazo(e.target.value)}
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="gradient-primary">Criar Meta</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
