import { getClients } from '@/app/lib/actions/users';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default async function ClientsPage() {
    const clients = await getClients();

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold">Clients</h1>
                <Button variant="premium">+ Ajouter un Client</Button>
            </div>

            <div className="glass-card rounded-xl overflow-hidden">
                <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-800">
                        <tr>
                            <th className="p-4">Nom de l'Organisation</th>
                            <th className="p-4">Type</th>
                            <th className="p-4">ID Client QB</th>
                            <th className="p-4">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {clients.map(client => (
                            <tr key={client.id} className="hover:bg-slate-50/50">
                                <td className="p-4 font-medium">{client.name}</td>
                                <td className="p-4">
                                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                                        {client.type}
                                    </span>
                                </td>
                                <td className="p-4 text-slate-500 font-mono">
                                    {client.qb_customer_id || '-'}
                                </td>
                                <td className="p-4">
                                    <Link href={`/dashboard/clients/${client.id}`} className="text-brand-primary hover:underline">
                                        Détails
                                    </Link>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {clients.length === 0 && (
                    <div className="p-12 text-center text-slate-500">
                        Aucun client trouvé.
                    </div>
                )}
            </div>
        </div>
    );
}
