import { z } from 'zod';

export interface TicketUI {
    id: string;
    subject: string;
    machine: string;
    status: 'open' | 'closed';
    date: string;
    user: string;
}

const TicketSchema = z.object({
    machineId: z.string().uuid(),
    description: z.string().min(10, "La description doit faire au moins 10 caractères")
});

/**
 * Get "Tickets" (Diagnostic Sessions that resulted in an action or need attention)
 */
export async function getTickets(): Promise<TicketUI[]> {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return [];

    const { data, error } = await supabase
        .from('diagnostic_sessions')
        .select(`
            *,
            machine:machines(*),
            user:users(*)
        `)
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching tickets:', error);
        return [];
    }

    // Map into a ticket-like structure for the UI
    return (data || []).map(session => ({
        id: session.id,
        subject: session.outcome || 'Diagnostic en cours',
        machine: (session.machine as any) ? `${(session.machine as any).make} ${(session.machine as any).model}` : 'Machine inconnue',
        status: session.is_completed ? 'closed' : 'open',
        date: new Date(session.created_at).toLocaleDateString(),
        user: (session.user as any)?.full_name || 'Inconnu'
    }));
}

/**
 * Create a new ticket
 */
export async function createTicket(formData: any) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { success: false, error: 'Non authentifié' };

    try {
        const validated = TicketSchema.parse(formData);

        const { data: session, error } = await supabase
            .from('diagnostic_sessions')
            .insert({
                user_id: user.id,
                machine_id: validated.machineId,
                outcome: validated.description,
                is_completed: false
            })
            .select()
            .single();

        if (error) throw error;

        revalidatePath('/dashboard/tickets');
        return { success: true, id: session.id };
    } catch (error: any) {
        if (error instanceof z.ZodError) {
            return { success: false, error: error.errors[0].message };
        }
        console.error('Error creating ticket:', error);
        return { success: false, error: 'Échec de la création du ticket' };
    }
}

