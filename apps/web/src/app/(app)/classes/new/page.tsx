import { PageHeader } from "@/components/layout/PageHeader";
import { CreateClassForm } from "@/components/classes/CreateClassForm";

export const dynamic = "force-dynamic";

/** Create a class. The lecturer shares the join code it gets. */
export default function NewClassPage() {
  return (
    <>
      <PageHeader title="New class" subtitle="A group that learns together — you are its lecturer." />
      <CreateClassForm />
    </>
  );
}
