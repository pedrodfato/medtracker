import { useState } from "react"
import { Link } from "react-router-dom"
import { Mail } from "lucide-react"
import { Input } from "@/components/ui/input"
import { authClient } from "../lib/auth-client"
import { Logo } from "../components/logo"
import { Button } from "../components/button"
import { GlassCard } from "../components/glassCard"
import { Field } from "../components/field"

export function ForgotPassword() {
    const [email, setEmail] = useState("")
    const [sent, setSent] = useState(false)
    const [isSending, setIsSending] = useState(false)
    const [errorMsg, setErrorMsg] = useState("")

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setErrorMsg("")
        setIsSending(true)
        const { error } = await authClient.requestPasswordReset({
            email,
            redirectTo: `${window.location.origin}/redefinir-senha`,
        })
        setIsSending(false)
        // The API answers the same whether or not the e-mail has an account, so
        // only a real failure (network, server) is worth showing.
        if (error) {
            console.error("Erro ao pedir redefinição:", error.status, error.code)
            setErrorMsg("Não foi possível enviar agora. Tente de novo em instantes.")
            return
        }
        setSent(true)
    }

    return (
        <main className="flex min-h-screen items-center justify-center px-4 py-10">
            <GlassCard className="glass-strong w-full max-w-md p-8">
                <div className="mb-5 flex justify-center"><Logo className="text-xl" /></div>
                {sent ? (
                    <div className="flex flex-col gap-4 text-center">
                        <h1 className="m-0 font-heading text-2xl font-semibold tracking-tight text-gray-900">Confira seu e-mail</h1>
                        <p className="text-sm text-gray-600">
                            Se existir uma conta com <strong>{email}</strong>, mandamos um link para criar uma senha nova. Ele vale por 1 hora. Olhe também a caixa de spam.
                        </p>
                        <Link to="/login" className="text-sm font-semibold text-[#5c7d00]">Voltar para o login</Link>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                        <div>
                            <h1 className="m-0 font-heading text-2xl font-semibold tracking-tight text-gray-900">Esqueceu a senha?</h1>
                            <p className="mt-1 text-sm text-gray-500">Digite o e-mail da sua conta e enviamos um link para você criar outra.</p>
                        </div>
                        <Field label="E-mail" htmlFor="email" icon={Mail}>
                            <Input
                                id="email"
                                type="email"
                                required
                                placeholder="Endereço de Email"
                                className="pl-11"
                                value={email}
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
                            />
                        </Field>
                        {errorMsg && <p className="text-center text-sm text-red-500">{errorMsg}</p>}
                        <Button type="submit" className="w-full" disabled={isSending}>
                            {isSending ? "Enviando..." : "Enviar link"}
                        </Button>
                        <p className="text-center text-sm text-gray-600">
                            Lembrou? <Link to="/login" className="font-semibold text-[#5c7d00]">Entrar</Link>
                        </p>
                    </form>
                )}
            </GlassCard>
        </main>
    )
}
