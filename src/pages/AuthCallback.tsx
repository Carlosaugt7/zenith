import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * Página intermediária para lidar com callbacks de autenticação do Supabase.
 * Isso evita o problema de pré-escaneamento de emails que invalida tokens de uso único.
 */
export default function AuthCallback() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const handleCallback = async () => {
            // Verifica se há um token de recuperação na URL
            const hash = window.location.hash;

            if (hash && hash.includes("type=recovery")) {
                // Redireciona para a página de auth com o hash de recovery
                navigate({
                    pathname: "/auth",
                    hash: hash,
                });
                return;
            }

            // Verifica se há um código de verificação nos parâmetros
            const code = searchParams.get("code");
            const type = searchParams.get("type");

            if (code) {
                try {
                    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

                    if (exchangeError) {
                        console.error("Erro ao trocar código:", exchangeError);
                        setError("Link expirado ou inválido. Por favor, solicite um novo link de recuperação.");
                        return;
                    }

                    if (type === "recovery") {
                        // Redireciona para auth com indicador de recovery
                        navigate("/auth#type=recovery");
                    } else {
                        // Login normal - vai para dashboard
                        navigate("/dashboard");
                    }
                } catch (err) {
                    console.error("Erro no callback:", err);
                    setError("Ocorreu um erro. Por favor, tente novamente.");
                }
            } else if (hash) {
                // Se há hash mas não é recovery, pode ser outro tipo de callback
                navigate("/auth" + hash);
            } else {
                // Sem código ou hash, redireciona para auth
                navigate("/auth");
            }
        };

        handleCallback();
    }, [navigate, searchParams]);

    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background p-4">
                <Card className="w-full max-w-md">
                    <CardHeader className="text-center">
                        <CardTitle className="text-xl text-destructive">Erro</CardTitle>
                    </CardHeader>
                    <CardContent className="text-center space-y-4">
                        <p className="text-muted-foreground">{error}</p>
                        <button
                            onClick={() => navigate("/auth")}
                            className="text-primary underline"
                        >
                            Voltar para o login
                        </button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-background p-4">
            <Card className="w-full max-w-md">
                <CardContent className="flex flex-col items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
                    <p className="text-muted-foreground">Processando autenticação...</p>
                </CardContent>
            </Card>
        </div>
    );
}
