import { Favorites } from "@/components/meditation/Favorites";
export const metadata = { title: "Mes favoris" };
export default function FavoritesPage() {
  return (
    <div className="container-page max-w-4xl py-8">
      <h1 className="section-title">Mes favoris et collections</h1>
      <Favorites />
    </div>
  );
}
