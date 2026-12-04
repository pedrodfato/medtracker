import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react"
import type { Medication } from "../types/medType";
import { ChevronRight, Plus, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { API_URL } from "../lib/api";
import type { MedicationCategory } from "../lib/medicationVisuals";
import { MedicationIcon } from "../components/medicationIcon";
import { appearanceOf } from "../lib/medicationAppearance";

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
    const [medications, setMedications] = useState<Medication[]>([])
    const [search, setSearch] = useState("");
    const [activeCategory, setActiveCategory] = useState<MedicationCategory | null>(null);

    useEffect(() => {
        fetchMedications().then((data) => { if (data) setMedications(data); });
    }, []);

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

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 w-full">
                {filteredMedications.map((med) => {
                    return (
                        <Link
                            key={med.id}
                            to={`/medication/${med.id}`}
                            className="glass flex items-center gap-3 rounded-[24px] p-4 text-inherit no-underline transition-colors hover:bg-white/75"
                        >
                            <div className={`flex h-18 w-18 shrink-0 items-center justify-center rounded-2xl bg-white/80 ${med.pausedAt ? "opacity-50 grayscale" : ""}`}>
                                <MedicationIcon {...appearanceOf(med)} size={58} />
                            </div>
                            <div className="flex min-w-0 flex-1 flex-col items-start">
                                <h3 className="text-[18px] font-semibold tracking-tight">{med.name}</h3>
                                <p className="text-gray-600">{med.dosage}</p>
                                {med.pausedAt ? (
                                    <p className="text-sm font-medium text-gray-500">
                                        Pausado desde {new Date(med.pausedAt).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}
                                    </p>
                                ) : med.completed && med.treatmentSummary ? (
                                    <p className="text-sm font-medium text-green-700">
                                        Concluído · {med.treatmentSummary.taken}/{med.treatmentSummary.expected} doses
                                    </p>
                                ) : (
                                    <p className="text-gray-600">
                                        Próxima: {med.nextDoseAt
                                            ? new Date(med.nextDoseAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
                                            : "Aguardando"}
                                    </p>
                                )}
                            </div>
                            <ChevronRight className="shrink-0 text-gray-400" size={20} />
                        </Link>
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

        </div>
    )
}
