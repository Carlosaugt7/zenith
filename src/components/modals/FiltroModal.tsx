import { useEffect, useState } from "react";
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

export type TransactionFilters = {
  startDate: string;
  endDate: string;
  tipo: string;
  categoria: string;
  accountId: string;
};

export const EMPTY_TRANSACTION_FILTERS: TransactionFilters = {
  startDate: "",
  endDate: "",
  tipo: "todas",
  categoria: "todas",
  accountId: "todas",
};

interface FiltroModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tipo?: "transacoes" | "relatorios";
  accounts?: Array<{ id: string; name: string }>;
  initialFilters?: TransactionFilters;
  onApply?: (filters: TransactionFilters) => void;
}

export function FiltroModal({
  open,
  onOpenChange,
  tipo = "transacoes",
  accounts = [],
  initialFilters = EMPTY_TRANSACTION_FILTERS,
  onApply,
}: FiltroModalProps) {
  const [dataInicio, setDataInicio] = useState(initialFilters.startDate);
  const [dataFim, setDataFim] = useState(initialFilters.endDate);
  const [categoria, setCategoria] = useState(initialFilters.categoria || "todas");
  const [conta, setConta] = useState(initialFilters.accountId || "todas");
  const [tipoTransacao, setTipoTransacao] = useState(initialFilters.tipo || "todas");

  useEffect(() => {
    if (open) {
      setDataInicio(initialFilters.startDate);
      setDataFim(initialFilters.endDate);
      setCategoria(initialFilters.categoria || "todas");
      setConta(initialFilters.accountId || "todas");
      setTipoTransacao(initialFilters.tipo || "todas");
    }
  }, [open, initialFilters]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (dataInicio && dataFim && dataInicio > dataFim) {
      toast({
        title: "Intervalo inválido",
        description: "A data inicial não pode ser maior que a data final.",
        variant: "destructive",
      });
      return;
    }

    onApply?.({
      startDate: dataInicio,
      endDate: dataFim,
      tipo: tipoTransacao || "todas",
      categoria: categoria || "todas",
      accountId: conta || "todas",
    });

    toast({
      title: "Filtros aplicados!",
      description: "Os resultados foram atualizados.",
    });
    onOpenChange(false);
  };

  const handleLimpar = () => {
    setDataInicio("");
    setDataFim("");
    setCategoria("todas");
    setConta("todas");
    setTipoTransacao("todas");
    onApply?.(EMPTY_TRANSACTION_FILTERS);
    toast({
      title: "Filtros limpos!",
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Filtros</DialogTitle>
          <DialogDescription>
            Refine sua busca com os filtros abaixo.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="dataInicio">Data início</Label>
                <Input
                  id="dataInicio"
                  type="date"
                  value={dataInicio}
                  onChange={(e) => setDataInicio(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="dataFim">Data fim</Label>
                <Input
                  id="dataFim"
                  type="date"
                  value={dataFim}
                  onChange={(e) => setDataFim(e.target.value)}
                />
              </div>
            </div>
            {tipo === "transacoes" && (
              <>
                <div className="grid gap-2">
                  <Label htmlFor="tipoTransacao">Tipo</Label>
                  <Select value={tipoTransacao} onValueChange={setTipoTransacao}>
                    <SelectTrigger>
                      <SelectValue placeholder="Todos" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todas">Todas</SelectItem>
                      <SelectItem value="receita">Receitas</SelectItem>
                      <SelectItem value="despesa">Despesas</SelectItem>
                      <SelectItem value="transferencia">Transferências</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="categoria">Categoria</Label>
                  <Select value={categoria} onValueChange={setCategoria}>
                    <SelectTrigger>
                      <SelectValue placeholder="Todas" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todas">Todas</SelectItem>
                      <SelectItem value="alimentação">Alimentação</SelectItem>
                      <SelectItem value="transporte">Transporte</SelectItem>
                      <SelectItem value="moradia">Moradia</SelectItem>
                      <SelectItem value="saúde">Saúde</SelectItem>
                      <SelectItem value="lazer">Lazer</SelectItem>
                      <SelectItem value="salário">Salário</SelectItem>
                      <SelectItem value="outros">Outros</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="conta">Conta</Label>
                  <Select value={conta} onValueChange={setConta}>
                    <SelectTrigger>
                      <SelectValue placeholder="Todas" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todas">Todas</SelectItem>
                      {accounts.map((acc) => (
                        <SelectItem key={acc.id} value={acc.id}>
                          {acc.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={handleLimpar}>
              Limpar
            </Button>
            <Button type="submit" className="gradient-primary">Aplicar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
