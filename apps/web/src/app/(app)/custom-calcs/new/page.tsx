import { PageHeader } from "@/components/layout/PageHeader";
import { CustomCalcBuilder } from "@/components/custom-calcs/CustomCalcBuilder";
import { SAMPLE_CUSTOM_DEFINITION } from "@/lib/compute/custom-formula";

export const dynamic = "force-dynamic";

/** New custom calculation — the builder starts from the sample definition. */
export default function NewCustomCalcPage() {
  return (
    <>
      <PageHeader
        title="New custom calculation"
        subtitle="Your own formula, run by the engine. Start from the sample and make it yours."
      />
      <CustomCalcBuilder
        initialName=""
        initialDescription=""
        initialDefinition={SAMPLE_CUSTOM_DEFINITION}
      />
    </>
  );
}
