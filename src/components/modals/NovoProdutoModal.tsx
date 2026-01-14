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
import { Textarea } from "@/components/ui/textarea";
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

interface NovoProdutoModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    produtoEditavel?: {
        id: string;
        name: string;
        sku: string;
        description: string;
        category: string;
        unit: string;
        quantity: number;
        min_quantity: number;
        cost_price: number;
        sale_price: number;
        supplier: string;
    } | null;
}

const categorias = [
    "Eletrônicos",
    "Vestuário",
    "Alimentos",
    "Bebidas",
    "Materiais",
    "Serviços",
    "Outros",
];

const unidades = [
    { value: "un", label: "Unidade (un)" },
    { value: "kg", label: "Quilograma (kg)" },
    { value: "g", label: "Grama (g)" },
    { value: "l", label: "Litro (l)" },
    { value: "ml", label: "Mililitro (ml)" },
    { value: "m", label: "Metro (m)" },
    { value: "cx", label: "Caixa (cx)" },
    { value: "pct", label: "Pacote (pct)" },
];

export function NovoProdutoModal({ open, onOpenChange, produtoEditavel }: NovoProdutoModalProps) {
    const queryClient = useQueryClient();
    const { familyId } = useFamily();

    const [name, setName] = useState(produtoEditavel?.name || "");
    const [sku, setSku] = useState(produtoEditavel?.sku || "");
    const [description, setDescription] = useState(produtoEditavel?.description || "");
    const [category, setCategory] = useState(produtoEditavel?.category || "");
    const [unit, setUnit] = useState(produtoEditavel?.unit || "un");
    const [quantity, setQuantity] = useState(produtoEditavel?.quantity?.toString() || "0");
    const [minQuantity, setMinQuantity] = useState(produtoEditavel?.min_quantity?.toString() || "0");
    const [costPrice, setCostPrice] = useState(produtoEditavel?.cost_price?.toString() || "");
    const [salePrice, setSalePrice] = useState(produtoEditavel?.sale_price?.toString() || "");
    const [supplier, setSupplier] = useState(produtoEditavel?.supplier || "");
    const [loading, setLoading] = useState(false);

    const resetForm = () => {
        setName("");
        setSku("");
        setDescription("");
        setCategory("");
        setUnit("un");
        setQuantity("0");
        setMinQuantity("0");
        setCostPrice("");
        setSalePrice("");
        setSupplier("");
    };

    const handleClose = () => {
        resetForm();
        onOpenChange(false);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            const data = {
                name,
                sku,
                description,
                category,
                unit,
                quantity: parseFloat(quantity) || 0,
                min_quantity: parseFloat(minQuantity) || 0,
                cost_price: parseFloat(costPrice) || 0,
                sale_price: parseFloat(salePrice) || 0,
                supplier,
                family_id: familyId,
                active: true,
            };

            if (produtoEditavel?.id) {
                const { error } = await supabase
                    .from('products')
                    .update(data)
                    .eq('id', produtoEditavel.id);
                if (error) throw error;
                toast({ title: "Produto atualizado!", description: "O produto foi atualizado com sucesso." });
            } else {
                const { error } = await supabase.from('products').insert(data);
                if (error) throw error;
                toast({ title: "Produto criado!", description: "O produto foi cadastrado com sucesso." });
            }

            queryClient.invalidateQueries({ queryKey: ['products'] });
            handleClose();
        } catch (error: any) {
            toast({ title: "Erro", description: error.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    // Calcular margem de lucro
    const margem = costPrice && salePrice
        ? (((parseFloat(salePrice) - parseFloat(costPrice)) / parseFloat(costPrice)) * 100).toFixed(1)
        : null;

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                    <DialogTitle>{produtoEditavel ? "Editar Produto" : "Novo Produto"}</DialogTitle>
                    <DialogDescription>
                        {produtoEditavel ? "Atualize os dados do produto." : "Cadastre um novo produto no estoque."}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit}>
                    <div className="grid gap-4 py-4 max-h-[60vh] overflow-y-auto pr-2">
                        <div className="grid grid-cols-3 gap-4">
                            <div className="col-span-2 grid gap-2">
                                <Label htmlFor="name">Nome do Produto *</Label>
                                <Input
                                    id="name"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Ex: Notebook Dell"
                                    required
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="sku">SKU/Código</Label>
                                <Input
                                    id="sku"
                                    value={sku}
                                    onChange={(e) => setSku(e.target.value)}
                                    placeholder="ABC123"
                                />
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="description">Descrição</Label>
                            <Textarea
                                id="description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Descrição detalhada do produto..."
                                rows={2}
                            />
                        </div>

                        <div className="grid grid-cols-3 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="category">Categoria</Label>
                                <Select value={category} onValueChange={setCategory}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Selecione" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {categorias.map((cat) => (
                                            <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="unit">Unidade</Label>
                                <Select value={unit} onValueChange={setUnit}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {unidades.map((u) => (
                                            <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="supplier">Fornecedor</Label>
                                <Input
                                    id="supplier"
                                    value={supplier}
                                    onChange={(e) => setSupplier(e.target.value)}
                                    placeholder="Nome"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="quantity">Quantidade Atual</Label>
                                <Input
                                    id="quantity"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={quantity}
                                    onChange={(e) => setQuantity(e.target.value)}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="minQuantity">Estoque Mínimo</Label>
                                <Input
                                    id="minQuantity"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={minQuantity}
                                    onChange={(e) => setMinQuantity(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="costPrice">Preço de Custo (R$)</Label>
                                <Input
                                    id="costPrice"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={costPrice}
                                    onChange={(e) => setCostPrice(e.target.value)}
                                    placeholder="0,00"
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="salePrice">Preço de Venda (R$)</Label>
                                <Input
                                    id="salePrice"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={salePrice}
                                    onChange={(e) => setSalePrice(e.target.value)}
                                    placeholder="0,00"
                                />
                            </div>
                        </div>

                        {margem && parseFloat(margem) > 0 && (
                            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                                <p className="text-sm text-emerald-700">
                                    <strong>Margem de Lucro:</strong> {margem}%
                                </p>
                            </div>
                        )}
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={handleClose}>
                            Cancelar
                        </Button>
                        <Button type="submit" className="gradient-primary" disabled={loading}>
                            {loading ? "Salvando..." : produtoEditavel ? "Atualizar" : "Cadastrar"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
