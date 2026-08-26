import { PageHeader } from "@/components/layout/PageHeader";
import { MaterialForm } from "@/components/materials/MaterialForm";
import { fetchMaterial } from "@/lib/db/materials";

export const dynamic = "force-dynamic";
export const metadata = { title: "New material · OmniCiv" };

export default async function NewMaterialPage({
  searchParams,
}: {
  searchParams: { from?: string };
}) {
  // ?from=<slug> duplicates an existing material (e.g. a shared Library entry)
  // into an editable workspace copy — the original is never touched.
  const origin = searchParams?.from ? await fetchMaterial(searchParams.from) : null;
  const initial = origin ? { ...origin, name: `${origin.name} copy`, source: "Custom" as const } : undefined;

  return (
    <>
      <PageHeader
        eyebrow="Library"
        title={origin ? "Duplicate material" : "New material"}
        subtitle={
          origin
            ? `Start from ${origin.name} and tailor it — the copy is saved to your workspace, leaving the original untouched.`
            : "Define a reusable material with its characteristic parameters. Save it to your workspace and drop it into any analysis."
        }
      />
      <MaterialForm initial={initial} />
    </>
  );
}
