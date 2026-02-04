'use client'

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createTicket } from '@/app/lib/actions/tickets';
import { Machine } from '@/types/schema';
import { AlertCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface TicketFormProps {
    machines: Machine[];
}

export default function TicketForm({ machines }: TicketFormProps) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [machineId, setMachineId] = useState('');
    const [description, setDescription] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        const result = await createTicket({ machineId, description });

        if (result.success) {
            router.push('/dashboard/tickets');
            router.refresh();
        } else {
            setError(result.error || 'Une erreur est survenue');
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="glass-card p-6 rounded-xl space-y-6 max-w-2xl">
            <h2 className="text-xl font-bold">Ouvrir un Ticket Support</h2>

            {error && (
                <div className="p-3 bg-red-50 text-red-600 rounded-lg flex items-center gap-2 text-sm">
                    <AlertCircle className="h-4 w-4" />
                    {error}
                </div>
            )}

            <div className="space-y-2">
                <Label htmlFor="machine">Machine Concernée</Label>
                <select
                    id="machine"
                    required
                    value={machineId}
                    onChange={(e) => setMachineId(e.target.value)}
                    className="w-full h-10 px-3 rounded-md border border-slate-200 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-primary"
                >
                    <option value="">Sélectionner une machine</option>
                    {machines.map(m => (
                        <option key={m.id} value={m.id}>
                            {m.make} {m.model} ({m.serial_number})
                        </option>
                    ))}
                </select>
            </div>

            <div className="space-y-2">
                <Label htmlFor="description">Description du Problème</Label>
                <textarea
                    id="description"
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full min-h-[150px] p-3 rounded-md border border-slate-200 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-primary"
                    placeholder="Décrivez le problème en détail (min. 10 caractères)..."
                />
            </div>

            <div className="flex gap-3">
                <Button type="button" variant="outline" onClick={() => router.back()} disabled={loading}>
                    Annuler
                </Button>
                <Button type="submit" variant="premium" className="flex-1" disabled={loading}>
                    {loading ? 'Création...' : 'Créer le Ticket'}
                </Button>
            </div>
        </form>
    );
}
