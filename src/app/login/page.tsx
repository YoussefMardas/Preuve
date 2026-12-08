import { redirect } from "next/navigation";
import { LoginForm } from "@/components/ui/LoginForm";
import { getProfile } from "@/lib/auth/session";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ refus?: string }> }) {
  if (await getProfile()) redirect("/");
  const { refus } = await searchParams;
  const name = process.env.NEXT_PUBLIC_APP_NAME || "Preuves Glovo";
  const [first, ...rest] = name.split(" ");

  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="card w-full max-w-md px-6 py-10 shadow-xl sm:px-12">
        <img src="/logo.svg" alt="Logo de l'établissement" className="mx-auto h-18 w-18" />
        <h1 className="mt-6 text-center text-3xl font-extrabold tracking-tight">
          {first} <span className="text-accent">{rest.join(" ")}</span>
        </h1>
        <p className="mt-2 text-center text-muted">Connectez-vous pour accéder à l'outil.</p>
        {refus && (
          <p className="mt-6 rounded-2xl bg-brand-soft p-3 text-sm">
            Session expirée ou compte désactivé. Connectez-vous ou contactez l'administrateur.
          </p>
        )}
        <LoginForm />
        <p className="mt-8 text-center text-xs font-semibold tracking-widest text-muted uppercase">© {name}</p>
      </div>
    </main>
  );
}
