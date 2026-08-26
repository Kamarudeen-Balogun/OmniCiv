import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { MaterialsExplorer } from "@/components/materials/MaterialsExplorer";
import { fetchMaterials } from "@/lib/db/materials";

export const dynamic = "force-dynamic";

export default async function MaterialsPage() {
  const materials = await fetchMaterials();
  return (
    <>
      <PageHeader
        eyebrow="Library"
        title="Materials"
        subtitle="Reusable soil, rock, and structural material definitions — each parameter tied to a source standard, ready to drop into any analysis."
        actions={
          <Link href="/materials/new" className="btn btn-primary h-10">
            <Icon name="plus" size={17} />
            New material
          </Link>
        }
      />
      <MaterialsExplorer materials={materials} />
    </>
  );
}
