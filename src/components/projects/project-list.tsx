import { FolderPlus } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { ProjectListSkeleton } from "@/components/common/loading-state";
import { Button } from "@/components/ui/button";
import { ProjectCard } from "@/components/projects/project-card";
import type { ProjectSummaryDTO } from "@/types/dto";

export function ProjectList({
  projects,
  loading,
  error,
  onRetry,
  onCreate,
}: {
  projects: ProjectSummaryDTO[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onCreate: () => void;
}) {
  if (loading) return <ProjectListSkeleton />;
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (projects.length === 0) {
    return (
      <EmptyState
        icon={<FolderPlus className="h-5 w-5" />}
        title="还没有任何应用项目"
        description="创建第一个项目，然后用一句话生成任务、客户或订单管理应用。"
        action={
          <Button variant="gradient" onClick={onCreate}>
            创建第一个项目
          </Button>
        }
      />
    );
  }

  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {projects.map((project) => (
        <ProjectCard key={project.id} project={project} />
      ))}
    </div>
  );
}
