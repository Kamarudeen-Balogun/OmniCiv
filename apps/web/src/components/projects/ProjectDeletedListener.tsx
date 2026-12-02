"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/Toast";
import {
  PROJECT_DELETED_EVENT,
  PROJECT_DELETE_FAILED_EVENT,
} from "@/lib/projects/pending-delete";

/**
 * ProjectDeletedListener — mounted on the projects list page. A scheduled
 * project delete (30-second undo window, lib/projects/pending-delete.ts)
 * fires from a module-level timer, not from a component on this page, so
 * nothing here would re-render when it lands. This listener refreshes the
 * list the moment the delete lands — the deleted row disappears at once
 * instead of lingering until the next navigation — and surfaces a failed
 * delete honestly (the project is still there, because the delete
 * genuinely did not happen).
 */
export function ProjectDeletedListener() {
  const router = useRouter();
  const toast = useToast();

  useEffect(() => {
    const onDeleted = () => router.refresh();
    const onFailed = (e: Event) => {
      const detail = (e as CustomEvent<{ slug?: string; error?: string }>).detail;
      toast.error("Could not delete project", detail?.error ?? "The project is still there.");
      router.refresh();
    };
    window.addEventListener(PROJECT_DELETED_EVENT, onDeleted);
    window.addEventListener(PROJECT_DELETE_FAILED_EVENT, onFailed);
    return () => {
      window.removeEventListener(PROJECT_DELETED_EVENT, onDeleted);
      window.removeEventListener(PROJECT_DELETE_FAILED_EVENT, onFailed);
    };
  }, [router, toast]);

  return null;
}
