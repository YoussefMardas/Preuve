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
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <p className="truncate font-semibold">{profile.full_name}</p>
        <form action={signOut}>
          <button className="text-sm font-medium text-slate-600 underline">Déconnexion</button>
        </form>
      </div>
      <nav className="mx-auto flex max-w-5xl gap-4 overflow-x-auto px-4 pb-2 text-sm">
        {links.map(([href, label]) => (
          <Link key={href} href={href} className="whitespace-nowrap py-1 text-emerald-800">{label}</Link>
        ))}
      </nav>
    </header>
  );
}
