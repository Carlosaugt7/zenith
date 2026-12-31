import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { MobileBottomNav } from "@/components/navigation/MobileBottomNav";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Search, Edit, Trash2, Ban, Shield, MoreHorizontal, UserCheck, Loader2 } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";

export default function Admin() {
    const navigate = useNavigate();
    const [users, setUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [actionLoading, setActionLoading] = useState(false);

    // Modal states
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [planModalOpen, setPlanModalOpen] = useState(false);
    const [confirmModalOpen, setConfirmModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<any>(null);
    const [confirmAction, setConfirmAction] = useState<"block" | "delete" | "admin" | null>(null);

    // Edit form states
    const [editName, setEditName] = useState("");
    const [editEmail, setEditEmail] = useState("");
    const [editRole, setEditRole] = useState("user");
    const [editPlan, setEditPlan] = useState("free");

    useEffect(() => {
        checkAdmin();
        fetchUsers();
    }, []);

    const checkAdmin = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            navigate("/auth");
            return;
        }

        const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single();

        if (profile?.role !== 'admin') {
            toast({
                title: "Acesso negado",
                description: "Você não tem permissão para acessar esta página.",
                variant: "destructive",
            });
            navigate("/dashboard");
        }
    };

    const fetchUsers = async () => {
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setUsers(data || []);
        } catch (error: any) {
            console.error("Erro ao buscar usuários:", error);
            toast({
                title: "Erro",
                description: "Não foi possível carregar os usuários.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const openEditModal = (user: any) => {
        setSelectedUser(user);
        setEditName(user.full_name || "");
        setEditEmail(user.email || "");
        setEditRole(user.role || "user");
        setEditModalOpen(true);
    };

    const openPlanModal = (user: any) => {
        setSelectedUser(user);
        setEditPlan(user.plan || "free");
        setPlanModalOpen(true);
    };

    const openConfirmModal = (user: any, action: "block" | "delete" | "admin") => {
        setSelectedUser(user);
        setConfirmAction(action);
        setConfirmModalOpen(true);
    };

    const handleEditUser = async () => {
        if (!selectedUser) return;
        setActionLoading(true);

        try {
            const { error } = await supabase
                .from('profiles')
                .update({
                    full_name: editName,
                    role: editRole,
                })
                .eq('id', selectedUser.id);

            if (error) throw error;

            toast({
                title: "Usuário atualizado!",
                description: "As informações foram salvas com sucesso.",
            });

            fetchUsers();
            setEditModalOpen(false);
        } catch (error: any) {
            toast({
                title: "Erro ao atualizar",
                description: error.message,
                variant: "destructive",
            });
        } finally {
            setActionLoading(false);
        }
    };

    const handleChangePlan = async () => {
        if (!selectedUser) return;
        setActionLoading(true);

        try {
            const { error } = await supabase
                .from('profiles')
                .update({ plan: editPlan })
                .eq('id', selectedUser.id);

            if (error) throw error;

            toast({
                title: "Plano alterado!",
                description: `O plano foi alterado para ${editPlan}.`,
            });

            fetchUsers();
            setPlanModalOpen(false);
        } catch (error: any) {
            toast({
                title: "Erro ao alterar plano",
                description: error.message,
                variant: "destructive",
            });
        } finally {
            setActionLoading(false);
        }
    };

    const handleConfirmAction = async () => {
        if (!selectedUser || !confirmAction) return;
        setActionLoading(true);

        try {
            if (confirmAction === "admin") {
                const { error } = await supabase
                    .from('profiles')
                    .update({ role: 'admin' })
                    .eq('id', selectedUser.id);

                if (error) throw error;

                toast({
                    title: "Administrador adicionado!",
                    description: `${selectedUser.full_name || selectedUser.email} agora é admin.`,
                });
            } else if (confirmAction === "block") {
                const { error } = await supabase
                    .from('profiles')
                    .update({ status: 'blocked' })
                    .eq('id', selectedUser.id);

                if (error) throw error;

                toast({
                    title: "Usuário bloqueado!",
                    description: `${selectedUser.full_name || selectedUser.email} foi bloqueado.`,
                });
            } else if (confirmAction === "delete") {
                const { error } = await supabase
                    .from('profiles')
                    .delete()
                    .eq('id', selectedUser.id);

                if (error) throw error;

                toast({
                    title: "Usuário excluído!",
                    description: `${selectedUser.full_name || selectedUser.email} foi removido.`,
                    variant: "destructive",
                });
            }

            fetchUsers();
            setConfirmModalOpen(false);
        } catch (error: any) {
            toast({
                title: "Erro na ação",
                description: error.message,
                variant: "destructive",
            });
        } finally {
            setActionLoading(false);
        }
    };

    const getConfirmTitle = () => {
        switch (confirmAction) {
            case "admin": return "Tornar Administrador?";
            case "block": return "Bloquear Usuário?";
            case "delete": return "Excluir Usuário?";
            default: return "";
        }
    };

    const getConfirmDescription = () => {
        switch (confirmAction) {
            case "admin": return `${selectedUser?.full_name || selectedUser?.email} terá acesso total ao painel administrativo.`;
            case "block": return `${selectedUser?.full_name || selectedUser?.email} não poderá mais acessar a plataforma.`;
            case "delete": return `Esta ação é irreversível. Todos os dados de ${selectedUser?.full_name || selectedUser?.email} serão perdidos.`;
            default: return "";
        }
    };

    const filteredUsers = users.filter(user =>
        user.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <SidebarProvider>
            <div className="min-h-screen flex w-full bg-background">
                <DashboardSidebar />
                <div className="flex-1 min-w-0 flex flex-col">
                    <DashboardHeader />
                    <main className="flex-1 p-4 md:p-6 overflow-auto pb-nav">
                        <div className="max-w-7xl mx-auto space-y-6">
                            <div>
                                <h1 className="text-2xl font-display font-bold text-foreground">Painel Admin</h1>
                                <p className="text-muted-foreground">Gerencie usuários e permissões do sistema</p>
                            </div>

                            <Card>
                                <CardHeader>
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <CardTitle>Usuários</CardTitle>
                                            <CardDescription>Lista total de usuários cadastrados: {users.length}</CardDescription>
                                        </div>
                                        <div className="relative w-64">
                                            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                            <Input
                                                placeholder="Buscar por nome ou email..."
                                                className="pl-8"
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Nome</TableHead>
                                                <TableHead>Email</TableHead>
                                                <TableHead>Role</TableHead>
                                                <TableHead>Plano</TableHead>
                                                <TableHead>Status</TableHead>
                                                <TableHead>Data Cadastro</TableHead>
                                                <TableHead className="text-right">Ações</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {loading ? (
                                                <TableRow>
                                                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                                                        Carregando usuários...
                                                    </TableCell>
                                                </TableRow>
                                            ) : filteredUsers.length === 0 ? (
                                                <TableRow>
                                                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                                                        Nenhum usuário encontrado.
                                                    </TableCell>
                                                </TableRow>
                                            ) : (
                                                filteredUsers.map((user) => (
                                                    <TableRow key={user.id}>
                                                        <TableCell className="font-medium">{user.full_name || "Sem nome"}</TableCell>
                                                        <TableCell>{user.email}</TableCell>
                                                        <TableCell>
                                                            <Badge variant={user.role === 'admin' ? "default" : "secondary"}>
                                                                {user.role || 'user'}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell>
                                                            <Badge variant="outline">
                                                                {user.plan === 'family' ? 'Família' :
                                                                    user.plan === 'business' ? 'Empresarial' :
                                                                        user.plan === 'free' ? 'Grátis' : user.plan || 'N/A'}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell>
                                                            <Badge variant={user.status === 'blocked' ? "destructive" : "secondary"} className={user.status !== 'blocked' ? "bg-green-100 text-green-700" : ""}>
                                                                {user.status === 'blocked' ? 'Bloqueado' : 'Ativo'}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell>{new Date(user.created_at).toLocaleDateString()}</TableCell>
                                                        <TableCell className="text-right">
                                                            <DropdownMenu>
                                                                <DropdownMenuTrigger asChild>
                                                                    <Button variant="ghost" size="icon">
                                                                        <MoreHorizontal className="h-4 w-4" />
                                                                    </Button>
                                                                </DropdownMenuTrigger>
                                                                <DropdownMenuContent align="end">
                                                                    <DropdownMenuLabel>Ações</DropdownMenuLabel>
                                                                    <DropdownMenuItem onClick={() => openEditModal(user)}>
                                                                        <Edit className="mr-2 h-4 w-4" /> Editar
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuItem onClick={() => openPlanModal(user)}>
                                                                        <Shield className="mr-2 h-4 w-4" /> Alterar Plano
                                                                    </DropdownMenuItem>
                                                                    {user.role !== 'admin' && (
                                                                        <DropdownMenuItem onClick={() => openConfirmModal(user, "admin")}>
                                                                            <UserCheck className="mr-2 h-4 w-4" /> Tornar Admin
                                                                        </DropdownMenuItem>
                                                                    )}
                                                                    <DropdownMenuSeparator />
                                                                    <DropdownMenuItem className="text-orange-600" onClick={() => openConfirmModal(user, "block")}>
                                                                        <Ban className="mr-2 h-4 w-4" /> Bloquear
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuItem className="text-destructive" onClick={() => openConfirmModal(user, "delete")}>
                                                                        <Trash2 className="mr-2 h-4 w-4" /> Excluir
                                                                    </DropdownMenuItem>
                                                                </DropdownMenuContent>
                                                            </DropdownMenu>
                                                        </TableCell>
                                                    </TableRow>
                                                ))
                                            )}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>
                        </div>
                    </main>
                </div>
            </div>

            {/* Edit User Modal */}
            <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Editar Usuário</DialogTitle>
                        <DialogDescription>Atualize as informações do usuário.</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="editName">Nome</Label>
                            <Input
                                id="editName"
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="editEmail">Email</Label>
                            <Input
                                id="editEmail"
                                value={editEmail}
                                disabled
                                className="bg-muted"
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="editRole">Role</Label>
                            <Select value={editRole} onValueChange={setEditRole}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Selecione o role" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="user">Usuário</SelectItem>
                                    <SelectItem value="admin">Administrador</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setEditModalOpen(false)}>Cancelar</Button>
                        <Button onClick={handleEditUser} disabled={actionLoading}>
                            {actionLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Salvar"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Change Plan Modal */}
            <Dialog open={planModalOpen} onOpenChange={setPlanModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Alterar Plano</DialogTitle>
                        <DialogDescription>Selecione o novo plano para {selectedUser?.full_name || selectedUser?.email}.</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="editPlan">Plano</Label>
                            <Select value={editPlan} onValueChange={setEditPlan}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Selecione o plano" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="free">Grátis (30 dias)</SelectItem>
                                    <SelectItem value="family">Família (R$ 29/mês)</SelectItem>
                                    <SelectItem value="business">Empresarial (R$ 99/mês)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setPlanModalOpen(false)}>Cancelar</Button>
                        <Button onClick={handleChangePlan} disabled={actionLoading}>
                            {actionLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Salvar"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Confirm Action Modal */}
            <Dialog open={confirmModalOpen} onOpenChange={setConfirmModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{getConfirmTitle()}</DialogTitle>
                        <DialogDescription>{getConfirmDescription()}</DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setConfirmModalOpen(false)}>Cancelar</Button>
                        <Button
                            variant={confirmAction === "delete" ? "destructive" : "default"}
                            onClick={handleConfirmAction}
                            disabled={actionLoading}
                        >
                            {actionLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Confirmar"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <MobileBottomNav />
        </SidebarProvider>
    );
}

