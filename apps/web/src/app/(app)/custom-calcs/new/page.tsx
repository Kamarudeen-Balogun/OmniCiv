import { PageHeader } from "@/components/layout/PageHeader";
import { CustomCalcBuilder } from "@/components/custom-calcs/CustomCalcBuilder";
import { EMPTY_CUSTOM_DEFINITION } from "@/lib/compute/custom-formula";

export const dynamic = "force-dynamic";

/** New custom calculation — the builder starts blank; the sample is an
 *  explicit "Load sample" action in the builder, never pre-loaded, so
 *  "Save & run" can never save the sample as the user's own. */
export default function NewCustomCalcPage() {
  return (
    <>
      <PageHeader
        title="New custom calculation"
        subtitle="Your own formula, run by the engine. Start blank, or load the sample from the builder below and make it yours."
      />
      <CustomCalcBuilder
        initialName=""
        initialDescription=""
        initialDefinition={EMPTY_CUSTOM_DEFINITION}
      />
    </>
  );
}
