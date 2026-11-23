import { useState } from "react";
import { API_URL } from "../lib/api";
import { Button } from "./button";
import { Field } from "./field";
import { Input } from "./ui/input";
import { SegmentedControl } from "./segmentedControl";

type Day = "today" | "yesterday";

type EarlierDoseDialogProps = {
    medication: { id: string; name: string; nextDoseAt?: string | null };
    onClose: () => void;
    onSaved: () => void;
};

const pad = (n: number) => String(n).padStart(2, "0");
const toTimeValue = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

function startOfDay(d: Date): Date {
    const copy = new Date(d);
    copy.setHours(0, 0, 0, 0);
    return copy;
}

// Start from the overdue dose's scheduled time when it was today or yesterday,
// which is usually when it was actually taken; otherwise from right now.
function initialChoice(nextDoseAt: string | null | undefined): { day: Day; time: string } {
    const now = new Date();
    const due = nextDoseAt ? new Date(nextDoseAt) : null;
    if (due && due.getTime() <= now.getTime()) {
        const today = startOfDay(now).getTime();
        const dueDay = startOfDay(due).getTime();
        if (dueDay === today) return { day: "today", time: toTimeValue(due) };
        if (today - dueDay === 24 * 60 * 60 * 1000) return { day: "yesterday", time: toTimeValue(due) };
    }
    return { day: "today", time: toTimeValue(now) };
}

function combine(day: Day, time: string): Date | null {
    const match = /^(\d{2}):(\d{2})$/.exec(time);
    if (!match) return null;
    const date = startOfDay(new Date());
    if (day === "yesterday") date.setDate(date.getDate() - 1);
    date.setHours(Number(match[1]), Number(match[2]), 0, 0);
    return date;
}

export function EarlierDoseDialog({ medication, onClose, onSaved }: EarlierDoseDialogProps) {
    const [{ day, time }, setChoice] = useState(() => initialChoice(medication.nextDoseAt));
    const [error, setError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    const handleSave = async () => {
        const takenAt = combine(day, time);
        if (!takenAt) {
            setError("Informe o horário.");
            return;
        }
        if (takenAt.getTime() > Date.now()) {
            setError("Esse horário ainda não chegou.");
            return;
        }
        setIsSaving(true);
        setError(null);
        try {
            const response = await fetch(`${API_URL}/medication/${medication.id}/take`, {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ takenAt: takenAt.toISOString() }),
            });
            if (!response.ok) {
                const data = await response.json().catch(() => null);
                setError(data?.error ?? "Não foi possível registrar a dose.");
                return;
            }
            onSaved();
        } catch {
            setError("Sem conexão. Tente de novo.");
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/30 p-6 backdrop-blur-sm"
            onClick={() => !isSaving && onClose()}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="earlier-dose-title"
                className="glass-strong flex w-full max-w-sm flex-col gap-4 rounded-[24px] p-6 text-start"
                onClick={(e) => e.stopPropagation()}
            >
                <div>
                    <h2 id="earlier-dose-title" className="m-0 text-lg font-semibold text-gray-900">
                        Quando você tomou?
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                        A dose de <strong>{medication.name}</strong> fica registrada nesse horário, e a próxima é calculada a partir dele.
                    </p>
                </div>
                <SegmentedControl
                    ariaLabel="Dia em que tomou"
                    value={day}
                    onChange={(value) => { setChoice({ day: value, time }); setError(null); }}
                    options={[
                        { value: "today", label: "Hoje" },
                        { value: "yesterday", label: "Ontem" },
                    ]}
                />
                <Field label="Horário" htmlFor="earlier-dose-time" error={error ?? undefined}>
                    <Input
                        id="earlier-dose-time"
                        type="time"
                        value={time}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => { setChoice({ day, time: e.target.value }); setError(null); }}
                    />
                </Field>
                <div className="flex gap-3">
                    <Button variant="outline" className="flex-1" onClick={onClose} disabled={isSaving}>
                        Cancelar
                    </Button>
                    <Button className="flex-1" onClick={handleSave} disabled={isSaving}>
                        {isSaving ? "Salvando..." : "Registrar"}
                    </Button>
                </div>
            </div>
        </div>
    );
}
