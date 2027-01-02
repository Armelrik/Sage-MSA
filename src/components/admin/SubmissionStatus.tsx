import { SUBMISSION_STATUS, type Submission } from "@/lib/church-space-types";

const TONE: Record<Submission["status"], string> = {
  soumis: "bg-amber-50 text-amber-800", publie: "bg-emerald-50 text-emerald-700", refuse: "bg-red-50 text-red-700", retire: "bg-slate-100 text-slate-600",
};
export function SubmissionStatus({ s }: { s: Submission["status"] }) {
  return <span className={`chip text-xs ${TONE[s]}`}>{SUBMISSION_STATUS[s]}</span>;
}
