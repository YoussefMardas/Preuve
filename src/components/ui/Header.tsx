import Link from "next/link";
import { signOut } from "@/lib/auth/actions";
import type { Profile } from "@/types/database";

export function Header({ profile }: { profile: Profile }) {
  const links =
    profile.role === "admin"
      ? [
          ["/admin", "Tableau de bord"],
          ["/orders", "Commandes"],
          ["/dashboard", "Préparer"],
          ["/admin/users", "Utilisateurs"],
          ["/admin/audit", "Journal"],
        ]
      : [
          ["/dashboard", "Accueil"],
          ["/orders", "Mes commandes"],
        ];
  return (
    <header className="rounded-b-3xl bg-brand">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 pt-4 pb-3">
        <div className="min-w-0">
          <p className="text-sm">Bonjour,</p>
          <p className="truncate text-xl font-extrabold">{profile.full_name}</p>
        </div>
        <form action={signOut}>
          <button className="rounded-full bg-white px-4 py-2 text-sm font-bold">Déconnexion</button>
        </form>
      </div>
      <nav className="mx-auto flex max-w-5xl gap-2 overflow-x-auto px-4 pb-4 text-sm font-semibold">
        {links.map(([href, label]) => (
          <Link key={href} href={href} className="whitespace-nowrap rounded-full bg-white/60 px-4 py-2">{label}</Link>
        ))}
      </nav>
    </header>
  );
}
