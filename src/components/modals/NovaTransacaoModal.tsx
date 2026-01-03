import { useState } from "react";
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
  const [tipo, setTipo] = useState<string>(tipoInicial);
  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [categoria, setCategoria] = useState("");
  const [conta, setConta] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const tipoLabel = tipo === "receita" ? "Receita" : tipo === "despesa" ? "Despesa" : "Transferência";
    toast({
      title: `${tipoLabel} registrada!`,
      description: `${descricao} - R$ ${valor}`,
    });
    setDescricao("");
    setValor("");
    setCategoria("");
    setConta("");
    onOpenChange(false);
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
                  <SelectItem value="nubank">Nubank</SelectItem>
                  <SelectItem value="itau">Itaú</SelectItem>
                  <SelectItem value="bradesco">Bradesco</SelectItem>
                  <SelectItem value="santander">Santander</SelectItem>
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
