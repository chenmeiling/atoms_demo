import { ProjectListSkeleton } from "@/components/common/loading-state";

export default function Loading() {
  return (
    <main className="container pt-28">
      <div className="mb-8 h-8 w-64 animate-pulse rounded-lg bg-slate-200/80" />
      <ProjectListSkeleton />
    </main>
  );
}
