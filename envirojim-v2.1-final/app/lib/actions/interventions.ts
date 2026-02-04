'use server'

import { createClient } from '@/lib/supabase/server';
import { Intervention, InterventionPart } from '@/types/schema';
import { revalidatePath } from 'next/cache';

import { z } from 'zod';
import { Machine, User } from '@/types/schema';

export interface InterventionWithJoinedData extends Intervention {
    machine: Machine;
    technician: User;
    parts: Array<InterventionPart & { part: any }>;
}

const InterventionSchema = z.object({
    machineId: z.string().uuid(),
    workDescription: z.string().min(5, "La description doit faire au moins 5 caractères"),
    isCompleted: z.boolean(),
    partsUsed: z.array(z.object({
        partId: z.string().uuid(),
        quantity: z.number().positive()
    }))
});

/**
 * Get all interventions for the current user's organization
 */
export async function getInterventions(): Promise<InterventionWithJoinedData[]> {
    const supabase = createClient();

    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) return [];

    const { data, error } = await supabase
        .from('interventions')
        .select(`
            *,
            machine:machines(*),
            technician:users!technician_user_id(*),
            parts:intervention_parts(
                *,
                part:parts_catalog(*)
            )
        `)
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching interventions:', error);
        return [];
    }

    return data as unknown as InterventionWithJoinedData[];
}

/**
 * Create a new intervention report
 */
export async function createInterventionReport(formData: any) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return { success: false, error: 'Non authentifié' };
    }

    try {
        const validated = InterventionSchema.parse(formData);

        // 1. Create the intervention
        const { data: intervention, error: interventionError } = await supabase
            .from('interventions')
            .insert({
                machine_id: validated.machineId,
                technician_user_id: user.id,
                work_description: validated.workDescription,
                is_completed: validated.isCompleted,
                completed_at: validated.isCompleted ? new Date().toISOString() : null
            })
            .select()
            .single();

        if (interventionError) throw interventionError;

        // 2. Add parts if any
        if (validated.partsUsed.length > 0) {
            const partsToInsert = validated.partsUsed.map(p => ({
                intervention_id: intervention.id,
                part_id: p.partId,
                quantity: p.quantity
            }));

            const { error: partsError } = await supabase
                .from('intervention_parts')
                .insert(partsToInsert);

            if (partsError) throw partsError;
        }

        revalidatePath('/dashboard/interventions');
        return { success: true, interventionId: intervention.id };
    } catch (error: any) {
        if (error instanceof z.ZodError) {
            return { success: false, error: error.errors[0].message };
        }
        console.error('Error creating intervention report:', error);
        return { success: false, error: 'Échec de la création du rapport' };
    }
}

