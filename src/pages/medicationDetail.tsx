import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Pause, Pencil, Play, Trash2 } from "lucide-react";
import { API_URL } from "../lib/api";
import type { Medication } from "../types/medType";
import { MedicationIcon } from "../components/medicationIcon";
import { appearanceOf } from "../lib/medicationAppearance";
import { GlassCard } from "../components/glassCard";
import { HistoryCard } from "../components/historyCard";
import { Button } from "../components/button";

const WEEKDAY_LABELS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function scheduleLabel(med: Medication): string {
    if (med.scheduleType === "interval") return `A cada ${med.intervalHours}h`;
    const time = med.fixedTime ? ` às ${med.fixedTime.slice(0, 5)}` : "";
    if (med.scheduleType === "weekly") {
        const days = [...(med.daysOfWeek ?? [])].sort((a, b) => a - b).map((d) => WEEKDAY_LABELS[d]).join(", ");
        return `${days}${time}`;
    }
    return `Todo dia${time}`;
}

function formatDateTime(iso: string): string {
    return new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

async function fetchMedication(id: string): Promise<Medication | null> {
    const response = await fetch(`${API_URL}/medications`, { credentials: "include" });
    if (!response.ok) throw new Error("Failed to fetch medications");
    const responseData = await response.json();
    return (responseData.data as Medication[]).find((m) => String(m.id) === id) ?? null;
}

export function MedicationDetail() {
    const { id = "" } = useParams();
    const navigate = useNavigate();
    const [medication, setMedication] = useState<Medication | null>(null);
    const [status, setStatus] = useState<"loading" | "ready" | "notFound" | "error">("loading");
    const [actionError, setActionError] = useState("");
    const [isBusy, setIsBusy] = useState(false);
    const [confirmingDelete, setConfirmingDelete] = useState(false);

    useEffect(() => {
        fetchMedication(id)
            .then((med) => {
                setMedication(med);
                setStatus(med ? "ready" : "notFound");
            })
            .catch((error) => {
                console.error("Error fetching medication:", error);
                setStatus("error");
            });
    }, [id]);

    const handleTogglePause = async () => {
        if (!medication) return;
        const action = medication.pausedAt ? "resume" : "pause";
        setIsBusy(true);
        setActionError("");
        try {
            const response = await fetch(`${API_URL}/medications/${medication.id}/${action}`, {
                method: "POST",
                credentials: "include",
            });
            if (!response.ok) throw new Error(`Falha ao ${action}`);
            // Refetch: resuming changes the next dose and today's count, which the API computes.
            setMedication(await fetchMedication(id));
        } catch (error) {
            console.error("Erro ao pausar/retomar remédio:", error);
            setActionError(medication.pausedAt
                ? "Não foi possível retomar. Tente novamente."
                : "Não foi possível pausar. Tente novamente.");
        } finally {
            setIsBusy(false);
        }
    };

    const handleDelete = async () => {
        if (!medication) return;
        setIsBusy(true);
        setActionError("");
        try {
            const response = await fetch(`${API_URL}/medications/${medication.id}`, {
                method: "DELETE",
                credentials: "include",
            });
            if (!response.ok) throw new Error("Falha ao excluir");
            navigate("/list", { replace: true });
        } catch (error) {
            console.error("Erro ao excluir remédio:", error);
            setActionError("Não foi possível excluir. Tente novamente.");
            setIsBusy(false);
        }
    };

    if (status !== "ready" || !medication) {
        return (
            <main className="flex min-h-screen flex-col gap-4 px-5 pt-10 text-start lg:min-h-0 lg:px-0 lg:pt-2">
                <Link to="/list" className="flex items-center gap-2 text-sm text-gray-600"><ArrowLeft size={18} /> Remédios</Link>
                <p className="text-gray-500">
                    {status === "loading" ? "Carregando..."
                        : status === "notFound" ? "Remédio não encontrado."
                            : "Não foi possível carregar o remédio."}
                </p>
            </main>
        );
    }

    const med = medication;
    const statusBadge = med.pausedAt
        ? { label: `Pausado desde ${new Date(med.pausedAt).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}`, tone: "bg-gray-200 text-gray-700" }
        : med.completed
            ? { label: "Tratamento concluído", tone: "bg-green-100 text-green-800" }
            : { label: "Em uso", tone: "bg-primary/20 text-[#3f5600]" };

    const details: { label: string; value: string }[] = [
        { label: "Dosagem", value: med.dosage },
        { label: "Horário", value: scheduleLabel(med) },
        { label: "Duração", value: med.durationDays ? `${med.durationDays} ${med.durationDays === 1 ? "dia" : "dias"}` : "Uso contínuo" },
    ];
    if (!med.pausedAt && !med.completed) {
        details.push({ label: "Próxima dose", value: med.nextDoseAt ? formatDateTime(med.nextDoseAt) : "Aguardando" });
    }
    details.push({ label: "Última dose", value: med.lastTakenAt ? formatDateTime(med.lastTakenAt) : "Nenhuma ainda" });
    if (med.today && med.today.expected > 0) {
        details.push({ label: "Hoje", value: `${med.today.taken} de ${med.today.expected} ${med.today.expected === 1 ? "dose" : "doses"}` });
    }
    if (med.completed && med.treatmentSummary) {
        details.push({ label: "Doses tomadas", value: `${med.treatmentSummary.taken} de ${med.treatmentSummary.expected}` });
    }

    return (
        <main className="flex min-h-screen flex-col gap-5 px-5 pt-10 text-start lg:min-h-0 lg:px-0 lg:pt-2">
            <Link to="/list" className="flex items-center gap-2 text-sm text-gray-600"><ArrowLeft size={18} /> Remédios</Link>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <GlassCard className="flex flex-col gap-5 lg:col-span-5">
                    <div className="flex items-center gap-4">
                        <div className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-white/80 ${med.pausedAt ? "opacity-50 grayscale" : ""}`}>
                            <MedicationIcon {...appearanceOf(med)} size={66} />
                        </div>
                        <div className="flex min-w-0 flex-col items-start gap-1">
                            <h1 className="m-0 font-heading text-2xl font-semibold tracking-tight text-gray-900">{med.name}</h1>
                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadge.tone}`}>{statusBadge.label}</span>
                        </div>
                    </div>

                    <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-3">
                        {details.map(({ label, value }) => (
                            <div key={label}>
                                <dt className="text-xs text-gray-500">{label}</dt>
                                <dd className="m-0 font-medium text-gray-800">{value}</dd>
                            </div>
                        ))}
                    </dl>

                    {med.pausedAt && (
                        <p className="m-0 text-sm text-gray-500">
                            Enquanto estiver pausado, você não recebe lembretes e os dias sem dose não contam como perdidos.
                        </p>
                    )}

                    {actionError && <p className="m-0 text-sm text-red-500">{actionError}</p>}

                    <div className="flex flex-col gap-2">
                        <Button variant="secondary" className="w-full" onClick={() => navigate("/add", { state: { medication: med } })} disabled={isBusy}>
                            <Pencil size={16} /> Editar
                        </Button>
                        {!med.completed && (
                            <Button variant="secondary" className="w-full" onClick={handleTogglePause} disabled={isBusy}>
                                {med.pausedAt ? <><Play size={16} /> Retomar</> : <><Pause size={16} /> Pausar</>}
                            </Button>
                        )}
                        <Button variant="secondary" className="w-full text-red-600" onClick={() => setConfirmingDelete(true)} disabled={isBusy}>
                            <Trash2 size={16} /> Excluir
                        </Button>
                    </div>
                </GlassCard>

                <HistoryCard className="lg:col-span-7" medication={med} selectedId={String(med.id)} />
            </div>

            {confirmingDelete && (
                <div className="fixed inset-0 bg-gray-900/30 backdrop-blur-sm flex items-center justify-center z-50 px-6">
                    <div className="glass-strong rounded-[24px] p-6 w-full max-w-sm">
                        <h2 className="text-lg font-semibold text-gray-900 mb-2">Excluir remédio?</h2>
                        <p className="text-gray-600 text-sm mb-6">
                            Tem certeza que deseja excluir <strong>{med.name}</strong>? O histórico de doses dele também será apagado, e isso não pode ser desfeito.
                        </p>
                        {!med.pausedAt && !med.completed && (
                            <p className="text-gray-600 text-sm -mt-4 mb-6">
                                Se você só vai parar por um tempo, use <strong>Pausar</strong>: os horários e o histórico ficam guardados.
                            </p>
                        )}
                        <div className="flex gap-3">
                            <Button type="button" variant="secondary" className="flex-1" onClick={() => setConfirmingDelete(false)} disabled={isBusy}>
                                Cancelar
                            </Button>
                            <Button type="button" variant="inverted" className="flex-1 bg-red-600 text-white" onClick={handleDelete} disabled={isBusy}>
                                {isBusy ? "Excluindo..." : "Excluir"}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}
