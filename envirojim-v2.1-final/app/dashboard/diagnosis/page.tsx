'use client'

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { DiagnosticNode } from '@/types/schema';
import { getRootNode, getNodeById, createDiagnosticSession, updateDiagnosticSession, completeDiagnosticSession, interpretVoice } from '@/app/lib/actions/diagnosis';
import { Mic, Square, Loader2, Sparkles } from 'lucide-react';

export default function VoiceDiagnosisPage() {
    const [isListening, setIsListening] = useState(false);
    const [currentNode, setCurrentNode] = useState<DiagnosticNode | null>(null);
    const [sessionId, setSessionId] = useState<string | null>(null);
    const [transcript, setTranscript] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isProcessing, setIsProcessing] = useState(false);

    // Load root node on mount
    useEffect(() => {
        async function initDiagnosis() {
            try {
                const root = await getRootNode();
                setCurrentNode(root);
                setIsLoading(false);

                if (root) {
                    const result = await createDiagnosticSession({});
                    if (result.success && result.sessionId) {
                        setSessionId(result.sessionId);
                    }
                }
            } catch (error) {
                console.error('Failed to init diagnosis:', error);
                setIsLoading(false);
            }
        }
        initDiagnosis();
    }, []);

    const handleOptionClick = async (nextNodeId: string) => {
        const nextNode = await getNodeById(nextNodeId);
        setCurrentNode(nextNode);

        if (sessionId && nextNode) {
            await updateDiagnosticSession(sessionId, nextNode.id);

            if (nextNode.is_leaf && sessionId) {
                await completeDiagnosticSession(sessionId, nextNode.outcome_text || 'Completed');
            }
        }
    };

    const toggleListening = async () => {
        if (isListening) {
            setIsListening(false);
            await handleVoiceInput(transcript);
        } else {
            setIsListening(true);
            setTranscript("L'IA est à l'écoute...");

            // Simulate voice recognition - in a real app, use Web Speech API here
            setTimeout(() => {
                if (isListening) {
                    setTranscript("J'ai un problème avec l'alternateur de la pelle.");
                }
            }, 2000);
        }
    };

    const handleVoiceInput = async (text: string) => {
        if (!text || text.includes("écoute")) return;

        setIsProcessing(true);
        try {
            const result = await interpretVoice(text);
            console.log('AI Interpretation:', result);

            if (result.intent === 'PARTS_SEARCH' && result.entities.length > 0) {
                // Navigate to search or show snackbar
                window.location.href = `/dashboard/search?q=${result.entities[0]}`;
            } else if (result.intent === 'DIAGNOSIS_START') {
                // Already here, maybe restart?
                window.location.reload();
            } else {
                setTranscript(`Désolé, je n'ai pas compris l'intention "${result.intent}".`);
            }
        } catch (error) {
            console.error('Voice processing failed:', error);
            setTranscript("Erreur lors du traitement de la voix.");
        } finally {
            setIsProcessing(false);
        }
    };

    if (isLoading) {
        return (
            <div className="flex h-[80vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-brand-primary" />
            </div>
        );
    }

    if (!currentNode) {
        return (
            <div className="flex h-[80vh] items-center justify-center">
                <div className="text-center">
                    <p className="text-slate-500 mb-4">Aucun arbre de diagnostic configuré</p>
                    <Button variant="outline" onClick={() => window.location.reload()}>Réessayer</Button>
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-[80vh] flex-col items-center justify-center space-y-8 text-center max-w-4xl mx-auto px-4">

            {/* AI Status / Transcription */}
            <div className="min-h-[60px] flex flex-col items-center">
                {isProcessing ? (
                    <div className="flex items-center gap-2 text-brand-primary animate-pulse">
                        <Sparkles className="h-4 w-4" />
                        <span className="text-sm font-medium">Analyse par Gemini...</span>
                    </div>
                ) : (
                    <p className="text-slate-500 dark:text-slate-400 text-sm">
                        {isListening ? transcript : "Appuyez sur le micro pour parler ou choisissez une option"}
                    </p>
                )}
            </div>

            {/* Question Bubble */}
            <div className="glass-card w-full rounded-2xl p-10 shadow-xl border border-slate-100 dark:border-slate-800 transition-all">
                <h2 className="text-3xl font-bold leading-tight text-slate-800 dark:text-slate-100">
                    {currentNode.question_text}
                </h2>
            </div>

            {/* Voice Control */}
            <div className="relative">
                <button
                    onClick={toggleListening}
                    disabled={isProcessing}
                    className={`flex h-24 w-24 items-center justify-center rounded-full transition-all duration-300 ${isListening
                        ? 'animate-pulse bg-red-500 shadow-[0_0_40px_rgba(239,68,68,0.4)]'
                        : 'bg-brand-primary shadow-lg hover:scale-105 active:scale-95'
                        } ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                    {isListening ? (
                        <Square className="h-8 w-8 text-white fill-current" />
                    ) : (
                        <Mic className="h-10 w-10 text-white" />
                    )}
                </button>
            </div>

            {/* Options */}
            {currentNode.is_leaf ? (
                <div className="glass-card w-full max-w-lg rounded-xl p-6 space-y-4 border border-brand-primary/20 bg-brand-primary/5">
                    <div className="flex items-center justify-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-brand-primary/10 flex items-center justify-center">
                            {currentNode.outcome_type === 'SOLUTION' && <span className="text-xl">✅</span>}
                            {currentNode.outcome_type === 'ORDER_PART' && <span className="text-xl">🔧</span>}
                            {currentNode.outcome_type === 'CALL_SUPPORT' && <span className="text-xl">📞</span>}
                        </div>
                        <h3 className="font-bold text-xl text-slate-800 dark:text-slate-100 capitalize">
                            {currentNode.outcome_type?.toLowerCase().replace(/_/g, ' ')}
                        </h3>
                    </div>
                    <p className="text-slate-700 dark:text-slate-300 italic">
                        "{currentNode.outcome_text}"
                    </p>
                    <div className="pt-4 flex gap-3">
                        <Button
                            variant="premium"
                            onClick={() => window.location.reload()}
                            className="flex-1"
                        >
                            Nouveaux Diagnostic
                        </Button>
                        {currentNode.outcome_type === 'ORDER_PART' && (
                            <Button
                                variant="default"
                                className="flex-1"
                                onClick={() => window.location.href = '/dashboard/search'}
                            >
                                Commander Pièces
                            </Button>
                        )}
                    </div>
                </div>
            ) : (
                <div className="flex gap-4 flex-wrap justify-center overflow-auto max-h-[30vh] p-2">
                    {currentNode.options && Array.isArray(currentNode.options) && currentNode.options.map((opt: any) => (
                        <Button
                            key={opt.target_node_id}
                            variant="outline"
                            onClick={() => handleOptionClick(opt.target_node_id)}
                            className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-brand-primary hover:text-brand-primary transition-all min-w-[150px] py-6 px-8 rounded-xl shadow-sm"
                        >
                            {opt.label}
                        </Button>
                    ))}
                </div>
            )}

        </div>
    );
}
