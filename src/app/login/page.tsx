import { redirect } from "next/navigation";
import { LoginForm } from "@/components/ui/LoginForm";
import { getProfile } from "@/lib/auth/session";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ refus?: string }> }) {
  if (await getProfile()) redirect("/");
  const { refus } = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 p-6">
      <img src="/logo.svg" alt="Logo de l'établissement" className="mx-auto h-20 w-20" />
      <h1 className="text-center text-2xl font-bold">{process.env.NEXT_PUBLIC_APP_NAME || "Preuves Glovo"}</h1>
      {refus && (
        <p className="rounded-xl bg-amber-100 p-3 text-sm">
          Session expirée ou compte désactivé. Connectez-vous ou contactez l'administrateur.
        </p>
      )}
      <LoginForm />
    </main>
  );
}
