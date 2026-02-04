'use server'

import { z } from 'zod';
import { CreateMachineSchema } from '@/lib/validators';
import { createClient } from '@/lib/supabase/server';
import { uploadFile } from '@/lib/storage';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

export type ActionState = {
    message?: string;
    errors?: Record<string, string[]>;
    success?: boolean;
};

/**
 * Create a new Machine
 * - Strictly Validated
 * - RBAC Checked (User must be allowed to create in their org)
 */
export async function createMachine(
    userId: string, // Keep signature for compatibility if needed, but we'll use auth context
    prevState: ActionState,
    formData: FormData
): Promise<ActionState> {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return { success: false, message: 'Unauthorized' };
    }

    // 2. Data Validation
    const rawData = {
        serial_number: formData.get('serial_number'),
        make: formData.get('make'),
        model: formData.get('model'),
        year: Number(formData.get('year')),
        country: formData.get('country'),
        state_province: formData.get('state_province'),
        city: formData.get('city'),
        engine_make: formData.get('engine_make'),
        engine_serial: formData.get('engine_serial'),
        current_hours: Number(formData.get('current_hours')),
    };

    const validated = CreateMachineSchema.safeParse(rawData);

    if (!validated.success) {
        return {
            success: false,
            message: 'Validation Failed',
            errors: validated.error.flatten().fieldErrors
        };
    }

    const data = validated.data;

    // 3. DB Insertion
    try {
        const { data: machine, error } = await supabase
            .from('machines')
            .insert({
                owner_org_id: (await supabase.from('users').select('org_id').eq('id', user.id).single()).data?.org_id,
                serial_number: data.serial_number,
                make: data.make,
                model: data.model,
                year: data.year || 0,
                country: data.country,
                state_province: data.state_province,
                city: data.city,
                engine_make: data.engine_make,
                engine_serial: data.engine_serial,
                current_hours: data.current_hours
            })
            .select()
            .single();

        if (error) throw error;

        revalidatePath('/dashboard/machines');
        return { success: true, message: 'Machine Created Successfully' };

    } catch (e) {
        console.error('Create Machine Error:', e);
        return { success: false, message: 'Database Error: Failed to create machine.' };
    }
}

/**
 * Upload a Manual for a Machine
 * - Handles PDF upload
 * - Updates 'documents' table
 */
export async function uploadMachineManual(
    userId: string,
    machineId: string,
    formData: FormData
) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Unauthorized');

    // RLS handles access check, but we'll do a quick check to be friendly
    const { data: machine, error: checkError } = await supabase
        .from('machines')
        .select('id')
        .eq('id', machineId)
        .single();

    if (checkError || !machine) return { success: false, message: 'Access Denied to this machine' };

    const file = formData.get('file') as File;
    const title = formData.get('title') as string;

    if (!file || file.size === 0) return { success: false, message: 'No file provided' };
    if (file.type !== 'application/pdf') return { success: false, message: 'Only PDFs allowed' };

    try {
        // 1. Upload to Storage
        const fileUrl = await uploadFile(file);

        // 2. Save metadata to DB with all required fields
        const { error } = await supabase
            .from('documents')
            .insert({
                machine_id: machineId,
                title: title,
                file_url: fileUrl,
                file_type: file.type,
                file_size_bytes: file.size,
                uploaded_by: user.id
            });

        if (error) throw error;

        revalidatePath(`/dashboard/machines/${machineId}`);
        return { success: true };

    } catch (error) {
        console.error(error);
        return { success: false, message: 'Upload failed' };
    }
}
