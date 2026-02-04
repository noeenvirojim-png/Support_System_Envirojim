import { createClient } from '@/lib/supabase/server';
import { Machine } from '@/types/schema';

export async function getMachines(userId: string): Promise<Machine[]> {
    const supabase = createClient();

    // RLS will handle the filtering by org_id automatically
    const { data, error } = await supabase
        .from('machines')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching machines:', error);
        return [];
    }

    return data as Machine[];
}
