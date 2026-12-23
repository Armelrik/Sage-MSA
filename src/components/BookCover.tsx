import Image from "next/image";
import type { Book } from "@/lib/types";

/** Couverture du livre, ou couverture composée aux couleurs Sophos s'il n'y en a pas. */
export function BookCover({ book, sizes = "200px", priority }: { book: Pick<Book, "title" | "cover" | "author">; sizes?: string; priority?: boolean }) {
  return (
    <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-msa-deep shadow-card">
      {book.cover ? (
        <Image src={book.cover} alt={`Couverture : ${book.title}`} fill className="object-cover" sizes={sizes} priority={priority} />
      ) : (
        <div className="flex h-full flex-col justify-between bg-gradient-to-br from-msa-deep via-[#2a1f5c] to-msa-violet p-4 text-white">
          <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-msa-gold">Sophos</span>
          <span className="font-serif text-lg font-bold leading-tight">{book.title}</span>
          <span className="text-xs text-white/75">{book.author}</span>
        </div>
      )}
    </div>
  );
}
