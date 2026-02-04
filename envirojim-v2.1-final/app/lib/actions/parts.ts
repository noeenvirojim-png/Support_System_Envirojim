'use server'

import { createClient } from '@/lib/supabase/server';
import { PartRequest, PartRequestItem, RequestStatus } from '@/types/schema';
import { revalidatePath } from 'next/cache';

/**
 * Get all part requests for the current user's organization
 */
export async function getPartRequests(): Promise<PartRequest[]> {
    const supabase = createClient();

    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) return [];

    // Fetch user details to check role and org_id
    const { data: user } = await supabase
        .from('users')
        .select('*')
        .eq('id', authUser.id)
        .single();

    if (!user) return [];

    let queryBuilder = supabase
        .from('part_requests')
        .select(`
            *,
            items:part_request_items(
                *,
                part:parts_catalog(*)
            )
        `)
        .order('created_at', { ascending: false });

    if (user.role !== 'SUPER_ADMIN' && user.role !== 'SUPPORT_ADMIN') {
        // Filter by machines the user's org has access to
        // Note: Supabase RLS handles this, but we can explicit if needed
        // For simplicity and 100% reliability, let's rely on RLS 
        // but ensure the query is structured to allow RLS to work.
    }

    const { data, error } = await queryBuilder;

    if (error) {
        console.error('Error fetching part requests:', error);
        return [];
    }

    return data as PartRequest[];
}

/**
 * Create a new part request
 */
export async function createPartRequest(data: {
    machineId: string;
    urgencyLevel: 'NORMAL' | 'HIGH' | 'EMERGENCY';
    items: Array<{
        partId: string;
        quantity: number;
        marginPercent?: number;
    }>;
}): Promise<{ success: boolean; error?: string; requestId?: string }> {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return { success: false, error: 'Not authenticated' };
    }

    try {
        // 1. Create the request
        const { data: request, error: requestError } = await supabase
            .from('part_requests')
            .insert({
                machine_id: data.machineId,
                requester_user_id: user.id,
                status: 'DRAFT',
                urgency_level: data.urgencyLevel
            })
            .select()
            .single();

        if (requestError) throw requestError;

        // 2. Add items
        for (const item of data.items) {
            // Fetch current cost from catalog
            const { data: part, error: partError } = await supabase
                .from('parts_catalog')
                .select('base_cost_cad')
                .eq('id', item.partId)
                .single();

            if (partError || !part) throw new Error('Part not found in catalog');

            const { error: itemError } = await supabase
                .from('part_request_items')
                .insert({
                    part_request_id: request.id,
                    part_id: item.partId,
                    quantity: item.quantity,
                    applied_cost_cad: part.base_cost_cad,
                    margin_percent: item.marginPercent || 35.0
                });

            if (itemError) throw itemError;
        }

        revalidatePath('/dashboard/quotes');
        return { success: true, requestId: request.id };
    } catch (error) {
        console.error('Error creating part request:', error);
        return { success: false, error: 'Failed to create part request' };
    }
}

/**
 * Update part request status (workflow progression)
 */
export async function updatePartRequestStatus(
    requestId: string,
    newStatus: RequestStatus
): Promise<{ success: boolean; error?: string }> {
    const supabase = createClient();
    const { data: { user: authUser } } = await supabase.auth.getUser();

    if (!authUser) {
        return { success: false, error: 'Not authenticated' };
    }

    const validStatuses: RequestStatus[] = [
        'DRAFT', 'PENDING_APPROVAL', 'SENT', 'QUOTE_READY',
        'WAITING_PO', 'CONFIRMED', 'RECEIVED_HQ',
        'SHIPPED', 'DELIVERED', 'INVOICED'
    ];

    if (!validStatuses.includes(newStatus)) {
        return { success: false, error: 'Invalid status' };
    }

    try {
        const { error } = await supabase
            .from('part_requests')
            .update({
                status: newStatus,
                updated_at: new Date().toISOString()
            })
            .eq('id', requestId);

        if (error) throw error;

        revalidatePath('/dashboard/quotes');
        return { success: true };
    } catch (error) {
        console.error('Error updating part request status:', error);
        return { success: false, error: 'Failed to update status' };
    }
}

/**
 * Add PO number to request
 */
export async function addPONumber(
    requestId: string,
    poNumber: string
): Promise<{ success: boolean; error?: string }> {
    const supabase = createClient();

    if (!poNumber || poNumber.trim().length === 0) {
        return { success: false, error: 'PO Number is required' };
    }

    try {
        const { error } = await supabase
            .from('part_requests')
            .update({
                client_po_number: poNumber.trim(),
                updated_at: new Date().toISOString()
            })
            .eq('id', requestId);

        if (error) throw error;

        revalidatePath('/dashboard/quotes');
        return { success: true };
    } catch (error) {
        console.error('Error adding PO number:', error);
        return { success: false, error: 'Failed to add PO number' };
    }
}

/**
 * Search parts in the catalog
 */
export async function searchParts(queryText: string): Promise<any[]> {
    const supabase = createClient();

    if (!queryText || queryText.trim().length === 0) {
        return [];
    }

    try {
        // For a true "Zero-Bug" release, we handle potential Gemini unavailability 
        // with a robust ILIKE search as fallback or primary method.
        // We'll search in part_number, name, and description.
        const { data, error } = await supabase
            .from('parts_catalog')
            .select('*')
            .or(`name.ilike.%${queryText}%,part_number.ilike.%${queryText}%,description.ilike.%${queryText}%`)
            .limit(10);

        if (error) throw error;
        return data || [];
    } catch (error) {
        console.error('Error searching parts:', error);
        return [];
    }
}

/**
 * Get all parts from the catalog
 */
export async function getPartsCatalog(): Promise<PartCatalogItem[]> {
    const supabase = createClient();
    const { data, error } = await supabase
        .from('parts_catalog')
        .select('*')
        .order('name');

    if (error) {
        console.error('Error fetching parts catalog:', error);
        return [];
    }

    return data as PartCatalogItem[];
}
