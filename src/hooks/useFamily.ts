import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useFamily() {
    const { data: profile, isLoading } = useQuery({
        queryKey: ['user-profile'],
        queryFn: async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return null;

            const { data, error } = await supabase
                .from('profiles')
                .select('id, email, full_name, role, family_id')
                .eq('id', user.id)
                .single();

            if (error) throw error;
            return data;
        },
        staleTime: 1000 * 60 * 5, // 5 minutos
    });

    return {
        profile,
        familyId: profile?.family_id,
        isLoading,
        userId: profile?.id,
    };
}
