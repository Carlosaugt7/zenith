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
import { toast } from "@/hooks/use-toast";

interface ConfiguracaoModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tipo: "2fa" | "senha" | "sessoes";
}

export function ConfiguracaoModal({ open, onOpenChange, tipo }: ConfiguracaoModalProps) {
  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (tipo === "senha") {
      if (novaSenha !== confirmarSenha) {
        toast({
          title: "Erro",
          description: "As senhas não coincidem.",
          variant: "destructive",
        });
        return;
      }
      toast({
        title: "Senha alterada!",
        description: "Sua senha foi atualizada com sucesso.",
      });
    } else if (tipo === "2fa") {
      toast({
        title: "2FA Configurado!",
        description: "A autenticação em dois fatores foi ativada.",
      });
    } else if (tipo === "sessoes") {
      toast({
        title: "Sessões encerradas!",
        description: "Todas as outras sessões foram desconectadas.",
      });
    }
    
    setSenhaAtual("");
    setNovaSenha("");
    setConfirmarSenha("");
    onOpenChange(false);
  };

  const getTitle = () => {
    switch (tipo) {
      case "2fa": return "Configurar 2FA";
      case "senha": return "Alterar Senha";
      case "sessoes": return "Gerenciar Sessões";
    }
  };

  const getDescription = () => {
    switch (tipo) {
      case "2fa": return "Configure a autenticação em dois fatores para maior segurança.";
      case "senha": return "Altere sua senha de acesso.";
      case "sessoes": return "Gerencie os dispositivos conectados à sua conta.";
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{getTitle()}</DialogTitle>
          <DialogDescription>{getDescription()}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            {tipo === "senha" && (
              <>
                <div className="grid gap-2">
                  <Label htmlFor="senhaAtual">Senha atual</Label>
                  <Input
                    id="senhaAtual"
                    type="password"
                    value={senhaAtual}
                    onChange={(e) => setSenhaAtual(e.target.value)}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="novaSenha">Nova senha</Label>
                  <Input
                    id="novaSenha"
                    type="password"
                    value={novaSenha}
                    onChange={(e) => setNovaSenha(e.target.value)}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="confirmarSenha">Confirmar nova senha</Label>
                  <Input
                    id="confirmarSenha"
                    type="password"
                    value={confirmarSenha}
                    onChange={(e) => setConfirmarSenha(e.target.value)}
                    required
                  />
                </div>
              </>
            )}
            {tipo === "2fa" && (
              <div className="text-center py-4">
                <p className="text-muted-foreground mb-4">
                  Escaneie o QR Code abaixo com seu aplicativo autenticador.
                </p>
                <div className="w-48 h-48 mx-auto bg-muted rounded-lg flex items-center justify-center">
                  <span className="text-muted-foreground text-sm">QR Code</span>
                </div>
                <div className="mt-4">
                  <Label htmlFor="codigo">Código de verificação</Label>
                  <Input
                    id="codigo"
                    placeholder="000000"
                    className="mt-2 text-center text-2xl tracking-widest"
                    maxLength={6}
                  />
                </div>
              </div>
            )}
            {tipo === "sessoes" && (
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-muted/50 flex items-center justify-between">
                  <div>
                    <p className="font-medium">Este dispositivo</p>
                    <p className="text-sm text-muted-foreground">Chrome • São Paulo, BR</p>
                  </div>
                  <span className="text-xs text-success">Ativo</span>
                </div>
                <div className="p-4 rounded-lg bg-muted/50 flex items-center justify-between">
                  <div>
                    <p className="font-medium">iPhone 14</p>
                    <p className="text-sm text-muted-foreground">Safari • Rio de Janeiro, BR</p>
                  </div>
                  <Button size="sm" variant="destructive">Encerrar</Button>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="gradient-primary">
              {tipo === "sessoes" ? "Encerrar Todas" : "Confirmar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
