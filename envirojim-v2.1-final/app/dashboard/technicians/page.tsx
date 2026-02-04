import { getTechnicians, TechnicianWithOrg } from '@/app/lib/actions/users';
import { Button } from '@/components/ui/button';

export default async function TechniciansPage() {
    const technicians: TechnicianWithOrg[] = await getTechnicians();

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold">Techniciens</h1>
                <Button variant="premium">+ Nouveau Technicien</Button>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {technicians.map(tech => (
                    <div key={tech.id} className="glass-card rounded-xl p-6 space-y-4">
                        <div className="flex items-center gap-4">
                            <div className="h-12 w-12 rounded-full bg-brand-primary/10 flex items-center justify-center text-brand-primary font-bold text-xl">
                                {tech.full_name?.charAt(0) || '?'}
                            </div>
                            <div>
                                <h3 className="font-bold">{tech.full_name}</h3>
                                <p className="text-sm text-slate-500">{tech.email}</p>
                            </div>
                        </div>
                        <div className="pt-4 border-t flex items-center justify-between">
                            <span className="text-xs font-medium px-2 py-1 rounded bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                {tech.organization?.name || 'EnviroJim'}
                            </span>

                            <span className="text-xs text-brand-success font-medium flex items-center gap-1">
                                <span className="h-2 w-2 rounded-full bg-brand-success"></span>
                                Actif
                            </span>
                        </div>
                    </div>
                ))}

                {technicians.length === 0 && (
                    <div className="col-span-full p-12 text-center text-slate-500">
                        Aucun technicien trouvé.
                    </div>
                )}
            </div>
        </div>
    );
}
