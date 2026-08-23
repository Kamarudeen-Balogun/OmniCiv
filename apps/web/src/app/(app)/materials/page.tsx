import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { MaterialsExplorer } from "@/components/materials/MaterialsExplorer";

export default function MaterialsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Library"
        title="Materials"
        subtitle="Reusable soil, rock, and structural material definitions — each parameter tied to a source standard, ready to drop into any analysis."
        actions={
          <button type="button" className="btn btn-primary h-10">
            <Icon name="plus" size={17} />
            New material
          </button>
        }
      />
      <MaterialsExplorer />
    </>
  );
}
