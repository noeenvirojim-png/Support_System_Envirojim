import { getTickets } from '@/app/lib/actions/tickets';
import { Button } from '@/components/ui/button';
import { DICTIONARY } from '@/lib/i18n/dict';
import Link from 'next/link';

export default async function TicketsPage() {
    const tickets = await getTickets();
    const t = DICTIONARY.fr; // Default to French as requested

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold">{t.nav_tickets}</h1>
                <div className="flex gap-2">
                    <Link href="/dashboard/tickets/create">
                        <Button variant="premium">+ {t.btn_create}</Button>
                    </Link>
                </div>
            </div>

            <div className="glass-card rounded-xl overflow-hidden">
                <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-800">
                        <tr>
                            <th className="p-4">{t.label_description}</th>
                            <th className="p-4">{t.label_machine}</th>
                            <th className="p-4">Utilisateur</th>
                            <th className="p-4">Date</th>
                            <th className="p-4">Status</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {tickets.map(ticket => (
                            <tr key={ticket.id} className="hover:bg-slate-50/50">
                                <td className="p-4 font-medium">{ticket.subject}</td>
                                <td className="p-4 text-slate-500">{ticket.machine}</td>
                                <td className="p-4 text-slate-500">{ticket.user}</td>
                                <td className="p-4 text-slate-500">{ticket.date}</td>
                                <td className="p-4">
                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${ticket.status === 'open'
                                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                            : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                        }`}>
                                        {ticket.status === 'open' ? 'Ouvert' : 'Fermé'}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>

                </table>
                {tickets.length === 0 && (
                    <div className="p-8 text-center text-slate-500">
                        Aucun ticket trouvé.
                    </div>
                )}
            </div>
        </div>
    );
}

