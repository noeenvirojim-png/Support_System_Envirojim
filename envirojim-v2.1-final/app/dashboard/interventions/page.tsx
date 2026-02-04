import { getInterventions } from '@/app/lib/actions/interventions';
import { getMachines } from '@/lib/data/machines';
import { getPartsCatalog } from '@/app/lib/actions/parts';
import { getCurrentUserId } from '@/lib/auth-bridge';
import InterventionForm from '@/components/interventions/InterventionForm';

export default async function InterventionsPage() {
    const userId = await getCurrentUserId();
    if (!userId) return null;

    const [interventions, machines, parts] = await Promise.all([
        getInterventions(),
        getMachines(userId),
        getPartsCatalog()
    ]);

    return (
        <div className="space-y-10">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold">Bons de Travail (Interventions)</h1>
            </div>

            <div className="grid gap-8 lg:grid-cols-3">
                {/* Creation Form for Techs */}
                <div className="lg:col-span-1 space-y-6">
                    <InterventionForm machines={machines} parts={parts} />
                </div>

                {/* History List */}
                <div className="lg:col-span-2 space-y-6">
                    <h2 className="text-xl font-semibold">Historique Récent</h2>
                    <div className="glass-card rounded-xl overflow-hidden shadow-sm">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 dark:bg-slate-800">
                                <tr>
                                    <th className="p-4">Machine</th>
                                    <th className="p-4">Technicien</th>
                                    <th className="p-4">Status</th>
                                    <th className="p-4">Date</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {interventions.map(item => (
                                    <tr key={item.id} className="hover:bg-slate-50/50">
                                        <td className="p-4 font-medium">
                                            {item.machine?.make} {item.machine?.model}
                                        </td>
                                        <td className="p-4 text-slate-500">
                                            {item.technician?.full_name}
                                        </td>
                                        <td className="p-4">
                                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${item.is_completed ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-slate-100 text-slate-500'}`}>
                                                {item.is_completed ? 'Complété' : 'En cours'}
                                            </span>
                                        </td>
                                        <td className="p-4 text-slate-500">
                                            {new Date(item.created_at).toLocaleDateString()}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {interventions.length === 0 && (
                            <div className="p-12 text-center text-slate-500">
                                Aucune intervention enregistrée.
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}


