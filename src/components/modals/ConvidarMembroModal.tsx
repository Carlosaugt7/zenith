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
import { toast } from "@/hooks/use-toast";

interface ConvidarMembroModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

import { supabase } from "@/integrations/supabase/client";

export function ConvidarMembroModal({ open, onOpenChange }: ConvidarMembroModalProps) {
  const [email, setEmail] = useState("");
  const [permissao, setPermissao] = useState("");
  const [loading, setLoading] = useState(false);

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
          status: 'pending'
        });

      if (error) throw error;

      toast({
        title: "Convite registrado!",
        description: `O acesso para ${email} foi liberado. Peça para ele(a) criar uma conta com este e-mail.`,
      });
      setEmail("");
      setPermissao("");
      onOpenChange(false);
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Convidar Membro</DialogTitle>
          <DialogDescription>
            Envie um convite para adicionar um membro à sua família.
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
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" className="gradient-primary">Enviar Convite</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
