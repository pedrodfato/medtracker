import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react"
import type { Medication } from "../types/medType";
import { EllipsisVertical, Pause, Pencil, Play, Plus, Search, Trash2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { API_URL } from "../lib/api";
import type { MedicationCategory } from "../lib/medicationVisuals";
import { MedicationIcon } from "../components/medicationIcon";
import { appearanceOf } from "../lib/medicationAppearance";
import { Button } from "../components/button";

const CATEGORY_FILTERS: { label: string; value: MedicationCategory }[] = [
    { label: "Pílulas", value: "pill" },
    { label: "Líquidos", value: "drop" },
    { label: "Outros", value: "vitamin" },
];

async function fetchMedications(): Promise<Medication[] | null> {
    try {
        const response = await fetch(`${API_URL}/medications`, {
            method: 'GET',
            credentials: 'include'
        });
        if (!response.ok) {
            throw new Error('Failed to fetch medications');
        }
        const responseData = await response.json();
        return responseData.data;
    } catch (error) {
        console.error('Error fetching medications:', error);
        return null;
    }
}

export function MedicationList() {
    const navigate = useNavigate();
    const [medications, setMedications] = useState<Medication[]>([])
    const [openMenuId, setOpenMenuId] = useState<string | null>(null);
    const [search, setSearch] = useState("");
    const [activeCategory, setActiveCategory] = useState<MedicationCategory | null>(null);
    const [medicationToDelete, setMedicationToDelete] = useState<Medication | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState("");
    const [pauseError, setPauseError] = useState("");

    const toggleMenu = (id: string) => {
        setOpenMenuId(openMenuId === id ? null : id);
    };

    useEffect(() => {
        fetchMedications().then((data) => { if (data) setMedications(data); });
    }, []);

    const handleEdit = (med: Medication) => {
        setOpenMenuId(null);
        navigate("/add", { state: { medication: med } });
    };

    const handleTogglePause = async (med: Medication) => {
        setOpenMenuId(null);
        setPauseError("");
        const action = med.pausedAt ? "resume" : "pause";
        try {
            const response = await fetch(`${API_URL}/medications/${med.id}/${action}`, {
                method: "POST",
                credentials: 'include',
            });
            if (!response.ok) throw new Error(`Falha ao ${action === "pause" ? "pausar" : "retomar"}`);
            // Refetch: resuming changes the next dose and today's count, which the API computes.
            const data = await fetchMedications();
            if (data) setMedications(data);
        } catch (error) {
            console.error('Erro ao pausar/retomar remédio:', error);
            setPauseError(med.pausedAt
                ? "Não foi possível retomar. Tente novamente."
                : "Não foi possível pausar. Tente novamente.");
        }
    };

    const handleDelete = async () => {
        if (!medicationToDelete) return;
        setIsDeleting(true);
        setDeleteError("");
        try {
            const response = await fetch(`${API_URL}/medications/${medicationToDelete.id}`, {
                method: "DELETE",
                credentials: 'include',
            });
            if (!response.ok) throw new Error("Falha ao excluir");
            setMedications((prev) => prev.filter((m) => m.id !== medicationToDelete.id));
            setMedicationToDelete(null);
        } catch (error) {
            console.error('Erro ao excluir remédio:', error);
            setDeleteError("Não foi possível excluir. Tente novamente.");
        } finally {
            setIsDeleting(false);
        }
    };

    const closeDeleteDialog = () => {
        setMedicationToDelete(null);
        setDeleteError("");
    };

    const filteredMedications = medications.filter((med) => {
        const matchesSearch = med.name.toLowerCase().includes(search.toLowerCase());
        const matchesCategory = activeCategory === null || med.category === activeCategory;
        return matchesSearch && matchesCategory;
    });

    return (
        <div className="flex min-h-screen w-full flex-col gap-4 px-5 pt-10 text-start lg:min-h-0 lg:px-0 lg:pt-2">
            <h1 className="m-0 font-heading text-3xl font-semibold tracking-tight text-gray-900">Remédios</h1>
            <div className="flex relative w-full">
                <Search className="pointer-events-none absolute top-1/2 left-4 z-10 size-[18px] -translate-y-1/2 text-gray-400" size={18} />
                <Input
                    className="pl-11"
                    placeholder="Procurar remédios..."
                    value={search}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
                />
            </div>

            <div className="flex gap-2 w-full overflow-x-auto">
                <button
                    onClick={() => setActiveCategory(null)}
                    className={`h-9 px-4 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                        activeCategory === null ? "bg-primary text-primary-foreground" : "glass text-gray-600"
                    }`}
                >
                    Todos
                </button>
                {CATEGORY_FILTERS.map(({ label, value }) => (
                    <button
                        key={value}
                        onClick={() => setActiveCategory(value)}
                        className={`h-9 px-4 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                            activeCategory === value ? "bg-primary text-primary-foreground" : "glass text-gray-600"
                        }`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {pauseError && <p className="text-red-500 text-sm">{pauseError}</p>}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 w-full">
                {filteredMedications.map((med) => {
                    return (
                        <div key={med.id} className="glass relative flex gap-3 rounded-[24px] p-4">
                            <div className={`flex h-18 w-18 shrink-0 items-center justify-center rounded-2xl bg-white/80 ${med.pausedAt ? "opacity-50 grayscale" : ""}`}>
                                <MedicationIcon {...appearanceOf(med)} size={58} />
                            </div>
                            <div className="flex flex-col items-start">
                                <h3 className="text-[18px] font-semibold tracking-tight">{med.name}</h3>
                                <p className="text-gray-600">{med.dosage}</p>
                                <p className="text-gray-600">{med.scheduleType === 'fixed'
                                    ? 'Diário'
                                    : med.scheduleType === 'weekly'
                                        ? 'Semanal'
                                        : `A cada ${med.intervalHours}h`
                                }</p>
                            </div>
                            <div className="flex flex-1 flex-col items-end justify-between"><button onClick={() => toggleMenu(med.id)}><EllipsisVertical className="" /></button>
                            {openMenuId === med.id && (
                                    <div className="absolute right-0 top-8 mt-1 w-40 glass-strong rounded-2xl py-2 z-10 animate-in fade-in slide-in-from-top-2 duration-200">

                                        <button
                                            onClick={() => handleEdit(med)}
                                            className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                                        >
                                            <Pencil size={16} />
                                            Editar
                                        </button>

                                        {!med.completed && (
                                            <button
                                                onClick={() => handleTogglePause(med)}
                                                className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                                            >
                                                {med.pausedAt ? <Play size={16} /> : <Pause size={16} />}
                                                {med.pausedAt ? "Retomar" : "Pausar"}
                                            </button>
                                        )}

                                        <button
                                            onClick={() => { setOpenMenuId(null); setMedicationToDelete(med); }}
                                            className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                                        >
                                            <Trash2 size={16} />
                                            Excluir
                                        </button>
                                    </div>
                                )}
                                {med.pausedAt ? (
                                    <p className="text-right text-sm font-medium text-gray-500">
                                        Pausado desde {new Date(med.pausedAt).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}
                                    </p>
                                ) : med.completed && med.treatmentSummary ? (
                                    <p className="text-right text-sm font-medium text-green-700">
                                        Concluído · {med.treatmentSummary.taken}/{med.treatmentSummary.expected} doses
                                    </p>
                                ) : (
                                    <p className="text-gray-600 capitalize">Próximo: {med.nextDoseAt ? new Date(med.nextDoseAt).toLocaleTimeString("pt-BR", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: true
}) : "Aguardando"} </p>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
            <Link to="/add" className="lg:hidden">
                <Plus className="fixed bottom-28 right-6
w-14 h-14
rounded-full
bg-primary
text-primary-foreground
p-3
shadow-[0_10px_30px_rgba(0,0,0,0.12)]
backdrop-blur-xl
transition-all
active:scale-95 z-50" /></Link>

            {medicationToDelete && (
                <div className="fixed inset-0 bg-gray-900/30 backdrop-blur-sm flex items-center justify-center z-50 px-6">
                    <div className="glass-strong rounded-[24px] p-6 w-full max-w-sm">
                        <h2 className="text-lg font-semibold text-gray-900 mb-2">Excluir remédio?</h2>
                        <p className="text-gray-600 text-sm mb-6">
                            Tem certeza que deseja excluir <strong>{medicationToDelete.name}</strong>? O histórico de doses dele também será apagado, e isso não pode ser desfeito.
                        </p>
                        {!medicationToDelete.pausedAt && !medicationToDelete.completed && (
                            <p className="text-gray-600 text-sm -mt-4 mb-6">
                                Se você só vai parar por um tempo, use <strong>Pausar</strong>: os horários e o histórico ficam guardados.
                            </p>
                        )}
                        {deleteError && <p className="text-red-500 text-sm mb-4">{deleteError}</p>}
                        <div className="flex gap-3">
                            <Button
                                type="button"
                                variant="secondary"
                                className="flex-1"
                                onClick={closeDeleteDialog}
                                disabled={isDeleting}
                            >
                                Cancelar
                            </Button>
                            <Button
                                type="button"
                                variant="inverted"
                                className="flex-1 bg-red-600 text-white"
                                onClick={handleDelete}
                                disabled={isDeleting}
                            >
                                {isDeleting ? "Excluindo..." : "Excluir"}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
