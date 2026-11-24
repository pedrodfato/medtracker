import { useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { Lock } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { authClient } from "../lib/auth-client"
import { Logo } from "../components/logo"
import { Button } from "../components/button"
import { GlassCard } from "../components/glassCard"
import { Field } from "../components/field"

const MIN_LENGTH = 8 // Better Auth's default minimum

export function ResetPassword() {
    const navigate = useNavigate()
    const [params] = useSearchParams()
    // The API's link check sends ?token=... when the link is good, ?error=INVALID_TOKEN otherwise.
    const token = params.get("token")
    const [password, setPassword] = useState("")
    const [confirm, setConfirm] = useState("")
    const [showPassword, setShowPassword] = useState(false)
    const [errorMsg, setErrorMsg] = useState("")
    const [isSaving, setIsSaving] = useState(false)
    const [linkExpired, setLinkExpired] = useState(!token || params.get("error") !== null)

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setErrorMsg("")
        if (password.length < MIN_LENGTH) {
            setErrorMsg(`A senha precisa ter pelo menos ${MIN_LENGTH} caracteres.`)
            return
        }
        if (password !== confirm) {
            setErrorMsg("As senhas não são iguais.")
            return
        }
        setIsSaving(true)
        const { error } = await authClient.resetPassword({ newPassword: password, token: token! })
        setIsSaving(false)
        if (error) {
            if (error.code === "INVALID_TOKEN") {
                setLinkExpired(true)
                return
            }
            console.error("Erro ao redefinir senha:", error.status, error.code)
            setErrorMsg("Não foi possível salvar a senha. Tente de novo.")
            return
        }
        navigate("/login", { state: { passwordReset: true } })
    }

    return (
        <main className="flex min-h-screen items-center justify-center px-4 py-10">
            <GlassCard className="glass-strong w-full max-w-md p-8">
                <div className="mb-5 flex justify-center"><Logo className="text-xl" /></div>
                {linkExpired ? (
                    <div className="flex flex-col gap-4 text-center">
                        <h1 className="m-0 font-heading text-2xl font-semibold tracking-tight text-gray-900">Link expirado</h1>
                        <p className="text-sm text-gray-600">Esse link já foi usado ou passou de 1 hora. Peça um novo.</p>
                        <Link to="/esqueci-senha" className="text-sm font-semibold text-[#5c7d00]">Pedir um link novo</Link>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                        <div>
                            <h1 className="m-0 font-heading text-2xl font-semibold tracking-tight text-gray-900">Crie uma senha nova</h1>
                            <p className="mt-1 text-sm text-gray-500">Ao salvar, você sai da conta nos outros aparelhos e entra de novo com a senha nova.</p>
                        </div>
                        <Field label="Nova senha" htmlFor="new-password" icon={Lock} hint={`Pelo menos ${MIN_LENGTH} caracteres.`}>
                            <Input
                                id="new-password"
                                type={showPassword ? "text" : "password"}
                                autoComplete="new-password"
                                required
                                className="pl-11"
                                value={password}
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
                            />
                        </Field>
                        <Field label="Repita a senha" htmlFor="confirm-password" icon={Lock}>
                            <Input
                                id="confirm-password"
                                type={showPassword ? "text" : "password"}
                                autoComplete="new-password"
                                required
                                className="pl-11"
                                value={confirm}
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setConfirm(e.target.value)}
                            />
                        </Field>
                        <label className="flex items-center gap-2 text-sm text-gray-600 select-none">
                            <Checkbox checked={showPassword} onCheckedChange={(checked) => setShowPassword(checked === true)} />
                            Mostrar senha
                        </label>
                        {errorMsg && <p className="text-center text-sm text-red-500">{errorMsg}</p>}
                        <Button type="submit" className="w-full" disabled={isSaving}>
                            {isSaving ? "Salvando..." : "Salvar nova senha"}
                        </Button>
                    </form>
                )}
            </GlassCard>
        </main>
    )
}
