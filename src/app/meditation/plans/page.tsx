import { getReadingPlans } from "@/lib/data";
import { ReadingPlans } from "@/components/meditation/ReadingPlans";
import { CustomPlanForm } from "@/components/meditation/CustomPlanForm";

export const metadata = { title: "Plans de lecture" };

export default function PlansPage() {
  const plans = getReadingPlans();
  return (
    <div className="container-page py-8">
      <h1 className="section-title">Plans de lecture</h1>
      <p className="mt-1 text-slate-600">Rejoignez un parcours, cochez les passages lus et reprenez là où vous vous êtes arrêté.</p>
      <CustomPlanForm />
      <ReadingPlans plans={plans} />
    </div>
  );
}
