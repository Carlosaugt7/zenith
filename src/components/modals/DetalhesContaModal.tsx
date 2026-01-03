import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Edit, Trash2, Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { toast } from "@/hooks/use-toast";

interface DetalhesContaModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conta?: {
    nome: string;
    tipo: string;
    saldo: number;
  };
}

export function DetalhesContaModal({ open, onOpenChange, conta }: DetalhesContaModalProps) {
  const [mostrarSaldo, setMostrarSaldo] = useState(true);

  if (!conta) return null;

  const handleEditar = () => {
    toast({ title: "Editar conta", description: "Funcionalidade de edição aberta." });
    onOpenChange(false);
  };

  const handleExcluir = () => {
    toast({ 
      title: "Conta excluída", 
      description: `A conta ${conta.nome} foi removida.`,
      variant: "destructive" 
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>{conta.nome}</DialogTitle>
          <DialogDescription>{conta.tipo}</DialogDescription>
        </DialogHeader>
        <div className="py-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Saldo atual</span>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold">
                {mostrarSaldo 
                  ? `R$ ${conta.saldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
                  : "••••••"
                }
              </span>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8"
                onClick={() => setMostrarSaldo(!mostrarSaldo)}
              >
                {mostrarSaldo ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </div>
          <Separator />
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Entradas este mês</span>
              <span className="text-success">+ R$ 5.200,00</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Saídas este mês</span>
              <span className="text-destructive">- R$ 3.100,00</span>
            </div>
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={handleExcluir} className="text-destructive">
            <Trash2 className="h-4 w-4 mr-2" />
            Excluir
          </Button>
          <Button onClick={handleEditar} className="gradient-primary">
            <Edit className="h-4 w-4 mr-2" />
            Editar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
