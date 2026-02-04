export type OrgType = 'ENVIROJIM' | 'SERVICE_PROVIDER' | 'CLIENT';
export type UserRole = 'SUPER_ADMIN' | 'SUPPORT_ADMIN' | 'ORG_ADMIN' | 'TECHNICIAN' | 'OPERATOR';
export type RequestStatus =
    | 'DRAFT'
    | 'PENDING_APPROVAL'
    | 'SENT'
    | 'QUOTE_READY'
    | 'WAITING_PO'
    | 'CONFIRMED'
    | 'RECEIVED_HQ'
    | 'SHIPPED'
    | 'DELIVERED'
    | 'INVOICED';

export type UrgencyLevel = 'NORMAL' | 'HIGH' | 'EMERGENCY';
export type OutcomeType = 'SOLUTION' | 'ORDER_PART' | 'CALL_SUPPORT';

export interface Organization {
    id: string;
    name: string;
    type: OrgType;
    qb_customer_id?: string;
    settings: Record<string, any>;
    created_at: Date;
    updated_at: Date;
}

export interface User {
    id: string;
    org_id: string;
    role: UserRole;
    email: string;
    full_name: string;
    phone?: string;
    is_active: boolean;
    created_at: Date;
    updated_at: Date;
}

export interface Machine {
    id: string;
    owner_org_id: string;
    assigned_partner_id?: string;
    serial_number: string;
    make: string;
    model: string;
    year?: number;
    country: string;
    state_province: string;
    city: string;
    site_name?: string;
    current_hours: number;
    created_at: Date;
    updated_at: Date;
}

export interface PartCatalogItem {
    id: string;
    part_number: string;
    name: string;
    description?: string;
    base_cost_cad: number;
}

export interface DiagnosticNode {
    id: string;
    machine_model?: string;
    question_text: string;
    voice_prompt?: string;
    is_leaf: boolean;
    outcome_type?: OutcomeType;
    outcome_text?: string;
    options?: DiagnosticOption[];
}

export interface DiagnosticOption {
    id: string;
    source_node_id: string;
    label: string;
    target_node_id: string;
}

export interface PartRequest {
    id: string;
    machine_id: string;
    requester_user_id: string;
    status: RequestStatus;
    urgency_level: UrgencyLevel;
    client_po_number?: string;
    items?: PartRequestItem[];
    created_at: Date;
    updated_at: Date;
}

export interface PartRequestItem {
    id: string;
    part_request_id: string;
    part_id: string;
    quantity: number;
    applied_cost_cad: number;
    margin_percent: number;
    final_price_cad: number;
    part?: PartCatalogItem; // Joined data
}

export interface Intervention {
    id: string;
    machine_id: string;
    technician_user_id: string;
    work_description?: string;
    is_completed: boolean;
    completed_at?: Date;
    created_at: Date;
    updated_at: Date;
    parts?: InterventionPart[];
}

export interface InterventionPart {
    id: string;
    intervention_id: string;
    part_id: string;
    quantity: number;
    part?: PartCatalogItem;
}
