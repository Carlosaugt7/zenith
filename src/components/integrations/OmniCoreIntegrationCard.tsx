import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useFamily } from "@/hooks/useFamily";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RefreshCw, Link2, Unlink, AlertCircle, CheckCircle2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";

export function OmniCoreIntegrationCard() {
  const queryClient = useQueryClient();
  const { familyId } = useFamily();
  const [connectionId, setConnectionId] = useState("");
  const [apiBaseUrl, setApiBaseUrl] = useState("https://backend.rsconsultoria.pro");
  const [targetAccountId, setTargetAccountId] = useState("");
  const [defaultCategory, setDefaultCategory] = useState("OmniCore2");

  const { data: accounts = [] } = useQuery({
    queryKey: ["accounts"],
    queryFn: async () => {
      const { data, error } = await supabase.from("accounts").select("id, name, is_corporate").order("name");
      if (error) throw error;
      return data || [];
    },
  });

  const { data: source, isPending: isLoadingSource } = useQuery({
    queryKey: ["integration_sources", "omnicore2", familyId],
    enabled: Boolean(familyId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("integration_sources" as any)
        .select("*")
        .eq("source_system", "omnicore2")
        .eq("family_id", familyId)
        .maybeSingle();
      if (error) throw error;
      return data as any;
    },
  });

  useEffect(() => {
    if (source) {
      setConnectionId(source.connection_id || "");
      setApiBaseUrl(source.api_base_url || "");
      setTargetAccountId(source.target_account_id || "");
      setDefaultCategory(source.default_category || "OmniCore2");
    }
  }, [source]);

  const saveConnection = useMutation({
    mutationFn: async () => {
      if (!familyId) throw new Error("Família não identificada.");
      if (!connectionId.trim() || !apiBaseUrl.trim() || !targetAccountId) {
        throw new Error("Preencha Connection ID, URL da API OmniCore2 e Conta Corporativa destino.");
      }
      const payload = {
        family_id: familyId,
        source_system: "omnicore2",
        connection_id: connectionId.trim(),
        api_base_url: apiBaseUrl.trim().replace(/\/+$/, ""),
        target_account_id: targetAccountId,
        default_category: defaultCategory.trim() || "OmniCore2",
        status: "active",
      };
      // Garante que a conta destino seja marcada como corporativa para refletir na aba OmniCore2 do Dashboard
      await supabase.from("accounts").update({ is_corporate: true }).eq("id", targetAccountId);

      const { error } = source
        ? await supabase.from("integration_sources" as any).update(payload).eq("id", source.id)
        : await supabase.from("integration_sources" as any).insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["integration_sources"] });
      toast({ title: "Integração salva", description: "Conexão com OmniCore2 configurada para a visão empresarial." });
    },
    onError: (err: Error) => {
      toast({ title: "Erro ao salvar", description: err.message, variant: "destructive" });
    },
  });

  const disconnect = useMutation({
    mutationFn: async () => {
      if (!source) return;
      const { error } = await supabase
        .from("integration_sources" as any)
        .update({ status: "disabled" })
        .eq("id", source.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["integration_sources"] });
      toast({ title: "Integração desativada" });
    },
    onError: (err: Error) => {
      toast({ title: "Erro ao desativar", description: err.message, variant: "destructive" });
    },
  });

  const syncNow = useMutation({
    mutationFn: async () => {
      const base = (source?.api_base_url || apiBaseUrl || "").trim().replace(/\/+$/, "");
      if (base) {
        const resp = await fetch(`${base}/api/v1/integrations/zenith/trigger`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        });
        const body = await resp.json().catch(() => ({}));
        if (!resp.ok) {
          throw new Error(body?.error || `Falha ao acionar sincronização no backend (HTTP ${resp.status}).`);
        }
        return body;
      }

      const { data, error } = await supabase.functions.invoke("sync-omnicore");
      if (error) throw new Error(error.message || "Worker de sincronização não configurado.");
      if (data?.status === "not_configured") {
        throw new Error(data.message || "Worker sync-omnicore não configurado no servidor.");
      }
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["integration_sources"] });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-balances"] });
      queryClient.invalidateQueries({ queryKey: ["cash-flow"] });
      queryClient.invalidateQueries({ queryKey: ["reports-summary"] });
      toast({
        title: "Sincronização executada!",
        description: "Os lançamentos confirmados do OmniCore2 foram atualizados no Zenith.",
      });
    },
    onError: (err: Error) => {
      toast({ title: "Sincronização pendente de configuração", description: err.message, variant: "destructive" });
    },
  });

  const isActive = source?.status === "active";

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Link2 className="h-5 w-5 text-primary" />
            <CardTitle>Integração OmniCore2 (Empresa)</CardTitle>
          </div>
          {isLoadingSource ? (
            <Badge variant="outline">Verificando…</Badge>
          ) : !source || source.status === "disabled" ? (
            <Badge variant="secondary">Não configurado</Badge>
          ) : source.last_sync_status === "error" ? (
            <Badge variant="destructive" className="gap-1">
              <AlertCircle className="h-3 w-3" /> Erro
            </Badge>
          ) : (
            <Badge className="bg-emerald-600 text-white gap-1">
              <CheckCircle2 className="h-3 w-3" /> Ativo
            </Badge>
          )}
        </div>
        <CardDescription>
          Importação unidirecional de caixa efetivado do OmniCore2 para a visão empresarial do Zenith.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="omni-conn-id">Connection ID (UUID do OmniCore2)</Label>
            <Input
              id="omni-conn-id"
              placeholder="00000000-0000-0000-0000-000000000000"
              value={connectionId}
              onChange={(e) => setConnectionId(e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="omni-api-url">URL do Backend OmniCore2</Label>
            <Input
              id="omni-api-url"
              placeholder="https://api.seu-omnicore.com"
              value={apiBaseUrl}
              onChange={(e) => setApiBaseUrl(e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="omni-account">Conta empresarial destino</Label>
            <Select value={targetAccountId} onValueChange={setTargetAccountId}>
              <SelectTrigger id="omni-account">
                <SelectValue placeholder="Selecione a conta" />
              </SelectTrigger>
              <SelectContent>
                {accounts.map((acc) => (
                  <SelectItem key={acc.id} value={acc.id}>
                    {acc.name}{acc.is_corporate ? " (Empresa)" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="omni-cat">Categoria padrão</Label>
            <Input
              id="omni-cat"
              value={defaultCategory}
              onChange={(e) => setDefaultCategory(e.target.value)}
            />
          </div>
        </div>

        {source && (
          <div className="rounded-md border bg-muted/40 p-3 text-xs space-y-1">
            <p>
              <strong>Última sincronização:</strong>{" "}
              {source.last_sync_at ? new Date(source.last_sync_at).toLocaleString("pt-BR") : "Nunca executada"}
            </p>
            <p>
              <strong>Eventos processados:</strong> {source.processed_count ?? 0}
            </p>
            {source.last_error && (
              <p className="text-destructive">
                <strong>Último erro:</strong> {source.last_error}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button onClick={() => saveConnection.mutate()} disabled={saveConnection.isPending}>
            {saveConnection.isPending ? "Salvando…" : isActive ? "Atualizar Conexão" : "Conectar OmniCore2"}
          </Button>
          {isActive && (
            <>
              <Button variant="outline" onClick={() => syncNow.mutate()} disabled={syncNow.isPending}>
                <RefreshCw className={`h-4 w-4 mr-2 ${syncNow.isPending ? "animate-spin" : ""}`} />
                {syncNow.isPending ? "Sincronizando…" : "Sincronizar agora"}
              </Button>
              <Button
                variant="ghost"
                className="text-destructive hover:text-destructive"
                onClick={() => {
                  if (confirm("Deseja desativar a sincronização com o OmniCore2?")) disconnect.mutate();
                }}
                disabled={disconnect.isPending}
              >
                <Unlink className="h-4 w-4 mr-2" />
                Desconectar
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
