'use server'

import { createClient } from '@/lib/supabase/server';
import { User, Organization } from '@/types/schema';

/**
 * Get all organizations of type CLIENT
 */
export async function getClients(): Promise<Organization[]> {
    const supabase = createClient();
    const { data, error } = await supabase
        .from('organizations')
        .select('*')
        .eq('type', 'CLIENT')
        .order('name');

    if (error) {
        console.error('Error fetching clients:', error);
        return [];
    }

    return data as Organization[];
}

export interface TechnicianWithOrg extends User {
    organization: Organization;
}

/**
 * Get all users with TECHNICIAN role
 */
export async function getTechnicians(): Promise<TechnicianWithOrg[]> {
    const supabase = createClient();
    const { data, error } = await supabase
        .from('users')
        .select(`
            *,
            organization:organizations(*)
        `)
        .eq('role', 'TECHNICIAN')
        .order('full_name');

    if (error) {
        console.error('Error fetching technicians:', error);
        return [];
    }

    return data as unknown as TechnicianWithOrg[];
}

