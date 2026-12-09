import Link from "next/link";
import { ArrowUpRight, Database, Layers3, MessagesSquare } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateTime } from "@/lib/utils";
import type { ProjectSummaryDTO } from "@/types/dto";

const statusMap = {
  READY: { label: "可预览", variant: "success" as const },
  EMPTY: { label: "待生成", variant: "warning" as const },
  FAILED: { label: "有失败记录", variant: "danger" as const },
};

export function ProjectCard({ project }: { project: ProjectSummaryDTO }) {
  const status = statusMap[project.status];

  return (
    <Link href={`/projects/${project.id}`} className="group block h-full">
      <Card className="h-full transition-all duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-soft">
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <CardTitle className="text-base">{project.name}</CardTitle>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-indigo-600" />
          </div>
          <p className="line-clamp-2 min-h-[40px] text-sm leading-5 text-muted-foreground">
            {project.description || "暂无项目描述，进入工作台后用一句话描述你的应用需求。"}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Badge variant={status.variant}>{status.label}</Badge>
            <Badge variant="outline">v{project.currentVersion ?? 0}</Badge>
            {project.schemaTitle ? <Badge variant="default">{project.schemaTitle}</Badge> : null}
          </div>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <MessagesSquare className="h-3.5 w-3.5" />
              {project.messageCount} 条对话
            </span>
            <span className="inline-flex items-center gap-1">
              <Database className="h-3.5 w-3.5" />
              {project.recordCount} 条数据
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Layers3 className="h-3.5 w-3.5" />
              {project.schemaTitle || "尚未生成 Schema"}
            </span>
            <span>{formatDateTime(project.updatedAt)}</span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
