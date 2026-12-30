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
import { localToday } from "@/lib/financial-period";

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
  const [contaDestino, setContaDestino] = useState("");
  const [dataLancamento, setDataLancamento] = useState(localToday());

  const { data: accounts = [], isLoading: isLoadingAccounts } = useQuery({
    queryKey: ['accounts-modal'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('accounts')
        .select('id, name, is_corporate')
        .order('name');

      if (error) {
        console.error("Erro ao buscar contas:", error);
        throw error;
      }
      return data;
    },
  });

  const createTransaction = useMutation({
    mutationFn: async (payload: {
      accountId: string;
      type: "income" | "expense" | "transfer";
      amount: number;
      description: string;
      category: string;
      date: string;
      isCorporate: boolean;
      destAccountId?: string;
    }) => {
      const { error } = await supabase.rpc('rpc_create_transaction', {
        p_account_id: payload.accountId,
        p_type: payload.type,
        p_amount: payload.amount,
        p_description: payload.description,
        p_category: payload.category,
        p_date: payload.date,
        p_is_corporate: payload.isCorporate,
        p_dest_account_id: payload.destAccountId ?? null,
        p_idempotency_key: crypto.randomUUID(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['accounts-modal'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-balances'] });
      queryClient.invalidateQueries({ queryKey: ['reports-summary'] });
      queryClient.invalidateQueries({ queryKey: ['cash-flow'] });
      toast({
        title: "Sucesso",
        description: "Transação registrada e saldo atualizado!",
      });
      resetForm();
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

  const resetForm = () => {
    setDescricao("");
    setValor("");
    setCategoria("");
    setConta("");
    setContaDestino("");
    setDataLancamento(localToday());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!conta) {
      toast({ title: "Erro", description: "Selecione uma conta", variant: "destructive" });
      return;
    }

    const parsedAmount = parseFloat(valor);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      toast({ title: "Erro", description: "Informe um valor maior que zero", variant: "destructive" });
      return;
    }

    if (tipo === "transferencia" && !contaDestino) {
      toast({ title: "Erro", description: "Selecione a conta de destino", variant: "destructive" });
      return;
    }

    if (tipo === "transferencia" && conta === contaDestino) {
      toast({ title: "Erro", description: "Conta de origem e destino não podem ser iguais", variant: "destructive" });
      return;
    }

    const selectedAccount = accounts.find((a) => a.id === conta);
    const rpcType = tipo === "transferencia" ? "transfer" : tipo === "receita" ? "income" : "expense";

    createTransaction.mutate({
      accountId: conta,
      type: rpcType,
      amount: parsedAmount,
      description: descricao,
      category: tipo === "transferencia" ? "Transferência" : categoria || "Outros",
      date: dataLancamento || localToday(),
      isCorporate: Boolean(selectedAccount?.is_corporate),
      destAccountId: tipo === "transferencia" ? contaDestino : undefined,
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="valor">Valor</Label>
                <Input
                  id="valor"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0,00"
                  value={valor}
                  onChange={(e) => setValor(e.target.value)}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="dataLancamento">Data</Label>
                <Input
                  id="dataLancamento"
                  type="date"
                  value={dataLancamento}
                  onChange={(e) => setDataLancamento(e.target.value)}
                  required
                />
              </div>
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
            {tipo === "transferencia" && (
              <div className="grid gap-2">
                <Label htmlFor="contaDestino">Conta de destino</Label>
                <Select value={contaDestino} onValueChange={setContaDestino}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a conta de destino" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts.filter(acc => acc.id !== conta).map((acc) => (
                      <SelectItem key={acc.id} value={acc.id}>
                        {acc.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="gradient-primary" disabled={createTransaction.isPending}>
              {createTransaction.isPending ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
