'use server'

import { createClient } from '@/lib/supabase/server';
import { DiagnosticNode } from '@/types/schema';
import { revalidatePath } from 'next/cache';

/**
 * Get the root diagnostic node (entry point)
 */
export async function getRootNode(): Promise<DiagnosticNode | null> {
    const supabase = createClient();

    const { data: node, error } = await supabase
        .from('diagnostic_nodes')
        .select(`
            *,
            options:diagnostic_options(*)
        `)
        .is('machine_model', null)
        .limit(1)
        .single();

    if (error || !node) return null;

    return node as DiagnosticNode;
}

/**
 * Get a specific diagnostic node by ID
 */
export async function getNodeById(nodeId: string): Promise<DiagnosticNode | null> {
    const supabase = createClient();

    const { data: node, error } = await supabase
        .from('diagnostic_nodes')
        .select(`
            *,
            options:diagnostic_options(*)
        `)
        .eq('id', nodeId)
        .single();

    if (error || !node) return null;

    return node as DiagnosticNode;
}

/**
 * Get diagnostic nodes for a specific machine model
 */
export async function getNodesForModel(machineModel: string): Promise<DiagnosticNode[]> {
    const supabase = createClient();

    const { data, error } = await supabase
        .from('diagnostic_nodes')
        .select(`
            *,
            options:diagnostic_options(*)
        `)
        .or(`machine_model.eq.${machineModel},machine_model.is.null`)
        .order('created_at');

    if (error) return [];
    return data as DiagnosticNode[];
}

/**
 * Create a new diagnostic session
 */
export async function createDiagnosticSession(data: {
    machineId?: string;
}): Promise<{ success: boolean; sessionId?: string; error?: string }> {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return { success: false, error: 'Not authenticated' };
    }

    try {
        const rootNode = await getRootNode();
        if (!rootNode) {
            return { success: false, error: 'No diagnostic tree configured' };
        }

        const { data: session, error } = await supabase
            .from('diagnostic_sessions')
            .insert({
                user_id: user.id,
                machine_id: data.machineId || null,
                current_node_id: rootNode.id,
                path: [rootNode.id]
            })
            .select()
            .single();

        if (error) throw error;

        return { success: true, sessionId: session.id };
    } catch (error) {
        console.error('Error creating diagnostic session:', error);
        return { success: false, error: 'Failed to create session' };
    }
}

/**
 * Update diagnostic session with next node
 */
export async function updateDiagnosticSession(
    sessionId: string,
    nextNodeId: string
): Promise<{ success: boolean; error?: string }> {
    const supabase = createClient();

    try {
        // Get current path
        const { data: session, error: fetchError } = await supabase
            .from('diagnostic_sessions')
            .select('path')
            .eq('id', sessionId)
            .single();

        if (fetchError || !session) {
            return { success: false, error: 'Session not found' };
        }

        const currentPath = Array.isArray(session.path) ? session.path : [];
        const newPath = [...currentPath, nextNodeId];

        const { error: updateError } = await supabase
            .from('diagnostic_sessions')
            .update({
                current_node_id: nextNodeId,
                path: newPath,
                updated_at: new Date().toISOString()
            })
            .eq('id', sessionId);

        if (updateError) throw updateError;

        return { success: true };
    } catch (error) {
        console.error('Error updating diagnostic session:', error);
        return { success: false, error: 'Failed to update session' };
    }
}


/**
 * Complete diagnostic session with outcome
 */
export async function completeDiagnosticSession(
    sessionId: string,
    outcome: string
): Promise<{ success: boolean; error?: string }> {
    const supabase = createClient();
    try {
        const { error } = await supabase
            .from('diagnostic_sessions')
            .update({
                is_completed: true,
                outcome: outcome,
                updated_at: new Date().toISOString()
            })
            .eq('id', sessionId);

        if (error) throw error;

        revalidatePath('/dashboard/diagnosis');
        return { success: true };
    } catch (error) {
        console.error('Error completing diagnostic session:', error);
        return { success: false, error: 'Failed to complete session' };
    }
}

/**
 * Get user's diagnostic history
 */
export async function getDiagnosticHistory(): Promise<any[]> {
    const supabase = createClient();

    const { data, error } = await supabase
        .from('diagnostic_sessions')
        .select(`
            *,
            machine:machines(make, model, serial_number)
        `)
        .order('created_at', { ascending: false })
        .limit(20);

    if (error) return [];
    return data;
}

/**
 * Interpret voice command using Gemini
 */
export async function interpretVoice(transcript: string): Promise<{
    intent: string;
    entities: string[];
}> {
    // This is a server action wrapper for the library function
    const { interpretVoiceCommand } = await import('@/lib/ai/gemini');
    return await interpretVoiceCommand(transcript);
}
