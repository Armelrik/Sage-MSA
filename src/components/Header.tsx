import Link from "next/link";
import { Bell, Search, UserRound } from "lucide-react";
import { Logo } from "./Logo";
import { NavLinks } from "./NavLinks";
import { MobileMenu } from "./MobileMenu";
import { getSession } from "@/lib/auth";
import { unreadCount } from "@/lib/notify/server";

export async function Header() {
  const session = await getSession();
  const unread = session?.demo ? 2 : await unreadCount(session).catch(() => 0);
  return (
    <header className="sticky top-0 z-40 bg-msa-deep/95 text-white backdrop-blur">
      <div className="container-page relative flex h-16 items-center gap-3 lg:h-20 lg:gap-6">
        <MobileMenu />
        <Logo />
        <div className="hidden h-8 w-px bg-white/20 lg:block" />
        <NavLinks />
        <div className="ml-auto flex items-center gap-2">
          <Link href="/dons" className="hidden items-center gap-1.5 whitespace-nowrap rounded-full bg-msa-gold px-3.5 py-1.5 text-sm font-semibold text-msa-deep hover:brightness-105 xl:flex">Faire un don</Link>
          <Link href="/recherche" aria-label="Recherche" className="rounded-full p-2 ring-1 ring-white/30 hover:bg-white/10">
            <Search className="h-5 w-5" />
          </Link>
          <Link href="/notifications" aria-label={unread ? `Notifications (${unread} non lues)` : "Notifications"} className="relative rounded-full p-2 hover:bg-white/10">
            <Bell className="h-5 w-5" />
            {unread > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-none">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </Link>
          <Link href={session ? "/mon-espace" : "/connexion"} className="hidden items-center gap-2 rounded-full px-4 py-2 text-sm ring-1 ring-white/40 hover:bg-white/10 sm:flex">
            <UserRound className="h-4 w-4" /> {session ? session.name.split(" ")[0] : "Mon espace"}
          </Link>
        </div>
      </div>
    </header>
  );
}

