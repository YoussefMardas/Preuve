import Link from "next/link";

/** Bandeau des écrans du parcours préparateur : retour et titre. */
export function PageBar({ href, title }: { href: string; title: string }) {
  return (
    <header className="rounded-b-3xl bg-brand">
      <div className="mx-auto flex max-w-lg items-center gap-3 px-4 py-4">
        <Link href={href} aria-label="Retour" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-xl font-bold">
          ←
        </Link>
        <p className="text-lg font-bold">{title}</p>
      </div>
    </header>
  );
}
