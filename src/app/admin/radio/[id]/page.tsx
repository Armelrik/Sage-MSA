import { notFound } from "next/navigation";
import { pageSession } from "@/lib/admin/guard";
import { radioAdmin } from "@/lib/radio-server";
import { AdminForm } from "@/components/admin/AdminForm";
import { EditHeader } from "@/components/admin/AdminList";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { NotAllowed } from "@/components/admin/NotAllowed";
import { RadioTrackFields } from "@/components/admin/RadioTrackFields";
import { deleteTrackAction, saveTrackAction } from "../actions";

export const metadata = { title: "Piste de la radio — Administration" };

export default async function RadioTrackAdmin({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await pageSession("radio.manage", `/admin/radio/${id}`);
  if (!session) return <NotAllowed />;
  const { tracks, clips } = await radioAdmin(session.userId);
  const t = tracks.find((x) => x.id === id);
  if (!t) notFound();
  return (
    <div className="container-page max-w-3xl py-8">
      <EditHeader back="/admin/radio" backLabel="Webradio" title={t.title} />
      <AdminForm action={saveTrackAction} className="card mt-6 p-5 sm:p-6"
        extra={<DeleteButton action={deleteTrackAction} id={t.id} confirm={`Retirer « ${t.title} » de la grille ?`} label="Retirer de la grille" />}>
        <RadioTrackFields track={t} clips={clips} />
      </AdminForm>
    </div>
  );
}
