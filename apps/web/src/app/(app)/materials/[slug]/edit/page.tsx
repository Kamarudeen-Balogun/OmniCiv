import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { MaterialForm } from "@/components/materials/MaterialForm";
import { fetchMaterialDetail } from "@/lib/db/materials";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit material · OmniCiv" };

export default async function EditMaterialPage({ params }: { params: { slug: string } }) {
  const detail = await fetchMaterialDetail(params.slug);
  if (!detail) notFound();
  // Shared Library canon is read-only — send the user to the detail page, where
  // "Duplicate to customise" makes them an editable workspace copy instead.
  if (!detail.owned) redirect(`/materials/${params.slug}`);

  return (
    <>
      <PageHeader
        eyebrow="Library"
        title="Edit material"
        subtitle={`Update ${detail.material.name} and its characteristic parameters.`}
      />
      <MaterialForm initial={detail.material} editSlug={params.slug} />
    </>
  );
}
