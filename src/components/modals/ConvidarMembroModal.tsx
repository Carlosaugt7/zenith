import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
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
import { supabase } from "@/integrations/supabase/client";
import { useFamily } from "@/hooks/useFamily";
import { Check, Copy, UserPlus } from "lucide-react";

interface ConvidarMembroModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ConvidarMembroModal({ open, onOpenChange }: ConvidarMembroModalProps) {
  const queryClient = useQueryClient();
  const { familyId } = useFamily();
  const [email, setEmail] = useState("");
  const [permissao, setPermissao] = useState("");
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [lastInvitedEmail, setLastInvitedEmail] = useState("");

  const handleClose = () => {
    setShowSuccess(false);
    setEmail("");
    setPermissao("");
    onOpenChange(false);
  };

  const handleCopyInvite = () => {
    const inviteText = `Olá! Estou te convidando para participar da família no Zenith. \n\nAcesse ${window.location.origin} e crie sua conta usando o email: ${lastInvitedEmail}`;
    navigator.clipboard.writeText(inviteText);
    toast({
      title: "Convite copiado!",
      description: "Cole a mensagem no WhatsApp ou E-mail da pessoa.",
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        throw new Error("Você precisa estar logado para convidar.");
      }

      // Adicionar à tabela de membros/convites
      const { error } = await supabase
        .from('family_members')
        .insert({
          email,
          role: permissao,
          invited_by: user.id,
          status: 'pending',
          family_id: familyId,
        });

      if (error) throw error;

      queryClient.invalidateQueries({ queryKey: ['family-members'] });
      setLastInvitedEmail(email);
      setShowSuccess(true);
      setEmail("");
      setPermissao("");

      toast({
        title: "Acesso liberado!",
        description: "Agora envie o link de convite manualmente.",
      });

    } catch (error: any) {
      toast({
        title: "Erro ao convidar",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(val) => !val && handleClose()}>
      <DialogContent className="sm:max-w-[425px]">
        {!showSuccess ? (
          <>
            <DialogHeader>
              <DialogTitle>Adicionar Membro</DialogTitle>
              <DialogDescription>
                Adicione um novo membro ao grupo familiar. Ele poderá ver e editar os mesmos dados financeiros.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit}>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="email">E-mail</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="email@exemplo.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="permissao">Nível de permissão</Label>
                  <Select value={permissao} onValueChange={setPermissao}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a permissão" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Administrador</SelectItem>
                      <SelectItem value="membro">Membro (leitura e escrita)</SelectItem>
                      <SelectItem value="visualizador">Visualizador (apenas leitura)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={handleClose}>
                  Cancelar
                </Button>
                <Button type="submit" className="gradient-primary" disabled={loading}>
                  {loading ? "Processando..." : "Liberar Acesso"}
                </Button>
              </DialogFooter>
            </form>
          </>
        ) : (
          <>
            <DialogHeader>
              <div className="mx-auto bg-green-100 p-3 rounded-full w-fit mb-2">
                <Check className="w-8 h-8 text-green-600" />
              </div>
              <DialogTitle className="text-center">Acesso Liberado!</DialogTitle>
              <DialogDescription className="text-center pt-2">
                O e-mail <strong>{lastInvitedEmail}</strong> já pode acessar o sistema.
                <br />
                <span className="block mt-2 text-amber-600 dark:text-amber-400 font-medium">
                  Importante: O sistema ainda não envia e-mails automáticos.
                </span>
              </DialogDescription>
            </DialogHeader>

            <div className="py-4 space-y-4">
              <div className="bg-muted p-4 rounded-lg text-sm border space-y-2">
                <p className="font-medium text-foreground">Mensagem de convite:</p>
                <p className="text-muted-foreground whitespace-pre-wrap">
                  Olá! Estou te convidando para participar da família no Zenith.
                  Acesse {window.location.origin} e crie sua conta usando o email: {lastInvitedEmail}
                </p>
              </div>

              <Button onClick={handleCopyInvite} className="w-full" variant="secondary">
                <Copy className="mr-2 h-4 w-4" />
                Copiar Mensagem
              </Button>
            </div>

            <DialogFooter className="sm:justify-center">
              <Button type="button" variant="ghost" onClick={() => setShowSuccess(false)}>
                <UserPlus className="mr-2 h-4 w-4" />
                Convidar outro
              </Button>
              <Button type="button" onClick={handleClose}>
                Concluir
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
