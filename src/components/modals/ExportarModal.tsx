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
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "@/hooks/use-toast";
import { Download } from "lucide-react";

interface ExportarModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tipo?: string;
}

export function ExportarModal({ open, onOpenChange, tipo = "dados" }: ExportarModalProps) {
  const [formato, setFormato] = useState("pdf");

  const handleExportar = () => {
    toast({
      title: "Exportação iniciada!",
      description: `Seu arquivo ${formato.toUpperCase()} será baixado em breve.`,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Exportar {tipo}</DialogTitle>
          <DialogDescription>
            Escolha o formato de exportação desejado.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <RadioGroup value={formato} onValueChange={setFormato} className="grid gap-3">
            <div className="flex items-center space-x-3 p-4 rounded-lg border hover:bg-muted/50 cursor-pointer">
              <RadioGroupItem value="pdf" id="pdf" />
              <Label htmlFor="pdf" className="flex-1 cursor-pointer">
                <p className="font-medium">PDF</p>
                <p className="text-sm text-muted-foreground">Documento formatado para impressão</p>
              </Label>
            </div>
            <div className="flex items-center space-x-3 p-4 rounded-lg border hover:bg-muted/50 cursor-pointer">
              <RadioGroupItem value="excel" id="excel" />
              <Label htmlFor="excel" className="flex-1 cursor-pointer">
                <p className="font-medium">Excel</p>
                <p className="text-sm text-muted-foreground">Planilha para análise de dados</p>
              </Label>
            </div>
            <div className="flex items-center space-x-3 p-4 rounded-lg border hover:bg-muted/50 cursor-pointer">
              <RadioGroupItem value="csv" id="csv" />
              <Label htmlFor="csv" className="flex-1 cursor-pointer">
                <p className="font-medium">CSV</p>
                <p className="text-sm text-muted-foreground">Formato universal para importação</p>
              </Label>
            </div>
          </RadioGroup>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleExportar} className="gradient-primary gap-2">
            <Download className="h-4 w-4" />
            Exportar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
