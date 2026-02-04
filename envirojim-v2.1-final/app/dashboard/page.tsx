import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, AlertTriangle, Wrench, Users, Clock } from "lucide-react";
import { getCurrentUserId } from '@/lib/auth-bridge';
import { redirect } from 'next/navigation';
import { query } from '@/db';
import { getClients } from "@/app/lib/actions/users";

export default async function DashboardPage() {
    const userId = await getCurrentUserId();

    if (!userId) {
        redirect('/login');
    }

    // Fetch real statistics
    const diagnosticSessions = await query<{ count: string }>(
        'SELECT COUNT(*) as count FROM diagnostic_sessions WHERE user_id = $1 AND created_at > NOW() - INTERVAL \'24 hours\'',
        [userId]
    );

    const activeMachines = await query<{ count: string }>(
        'SELECT COUNT(*) as count FROM machines WHERE owner_org_id IN (SELECT org_id FROM users WHERE id = $1)',
        [userId]
    );

    const pendingRequests = await query<{ count: string }>(
        'SELECT COUNT(*) as count FROM part_requests WHERE status IN (\'DRAFT\', \'PENDING_APPROVAL\') AND requester_user_id = $1',
        [userId]
    );

    const clients = await getClients();

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Vue d'ensemble</h1>
                <p className="text-muted-foreground">
                    État du système et activités récentes.
                </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <Card className="glass-card border-none shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Machines Actives</CardTitle>
                        <Wrench className="h-4 w-4 text-brand-primary" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{activeMachines[0]?.count || 0}</div>
                        <p className="text-xs text-muted-foreground">Dans votre organisation</p>
                    </CardContent>
                </Card>

                <Card className="glass-card border-none shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Diagnostics Récents</CardTitle>
                        <Activity className="h-4 w-4 text-brand-success" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{diagnosticSessions[0]?.count || 0}</div>
                        <p className="text-xs text-muted-foreground">Dernières 24 heures</p>
                    </CardContent>
                </Card>

                <Card className="glass-card border-none shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Demandes en attente</CardTitle>
                        <AlertTriangle className="h-4 w-4 text-amber-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{pendingRequests[0]?.count || 0}</div>
                        <p className="text-xs text-muted-foreground">Action requise</p>
                    </CardContent>
                </Card>
            </div>

            {/* Client Follow-up Section */}
            <div className="space-y-4">
                <h2 className="text-xl font-bold flex items-center gap-2">
                    <Users className="h-5 w-5 text-brand-primary" />
                    Suivi Clients & Relations
                </h2>
                <div className="glass-card rounded-xl overflow-hidden shadow-sm">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 dark:bg-slate-800">
                            <tr>
                                <th className="p-4">Client</th>
                                <th className="p-4">Dernière activité</th>
                                <th className="p-4">Statut de flotte</th>
                                <th className="p-4">Urgence</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {clients.slice(0, 5).map(client => (
                                <tr key={client.id} className="hover:bg-slate-50/50">
                                    <td className="p-4 font-medium">{client.name}</td>
                                    <td className="p-4 text-slate-500 flex items-center gap-1">
                                        <Clock className="h-3 w-3" />
                                        Aujourd'hui
                                    </td>
                                    <td className="p-4">
                                        <div className="flex items-center gap-1">
                                            <div className="h-2 w-12 bg-slate-100 rounded-full overflow-hidden">
                                                <div className="h-full bg-brand-success w-[80%]"></div>
                                            </div>
                                            <span className="text-xs">80%</span>
                                        </div>
                                    </td>
                                    <td className="p-4">
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500 uppercase">
                                            Normal
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {clients.length === 0 && (
                        <div className="p-8 text-center text-slate-500">
                            Aucune donnée de suivi disponible.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

