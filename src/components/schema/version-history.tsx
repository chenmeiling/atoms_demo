"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Clock3, Loader2, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/empty-state";
import { ClientApiError, postJson } from "@/lib/client-api";
import { formatDateTime } from "@/lib/utils";
import type { ActivateVersionResponseDTO, SchemaVersionDTO } from "@/types/dto";

export function VersionHistory({
  projectId,
  versions,
  activeVersionId,
  onActivated,
}: {
  projectId: string;
  versions: SchemaVersionDTO[];
  activeVersionId: string | null;
  onActivated: (response: ActivateVersionResponseDTO) => void;
}) {
  const [activatingId, setActivatingId] = useState<string | null>(null);

  if (versions.length === 0) {
    return (
      <EmptyState
        className="border-0 bg-transparent py-10"
        icon={<Clock3 className="h-5 w-5" />}
        title="暂无版本记录"
        description="每次生成或修改成功后都会保存一个新版本，失败尝试也会留下可读错误。"
      />
    );
  }

  const activate = (versionId: string) => {
    setActivatingId(versionId);
    postJson<ActivateVersionResponseDTO>(
      `/api/projects/${projectId}/schema-versions/${versionId}/activate`,
      {},
    )
      .then((response) => {
        toast.success(`已切换到 v${response.project.currentVersion ?? versions.find((item) => item.id === versionId)?.version ?? "?"}`);
        onActivated(response);
      })
      .catch((reason: unknown) => {
        toast.error(reason instanceof ClientApiError ? reason.message : "版本切换失败");
      })
      .finally(() => setActivatingId(null));
  };

  return (
    <div className="space-y-2 p-4">
      {versions.map((version) => {
        const isActive = version.id === activeVersionId;
        return (
          <div
            key={version.id}
            className={`rounded-xl border p-3 transition-colors ${
              isActive ? "border-indigo-200 bg-indigo-50/60" : "border-slate-100 bg-white"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-800">v{version.version}</span>
                  <Badge
                    variant={
                      version.status === "ACTIVE"
                        ? "success"
                        : version.status === "FAILED"
                          ? "danger"
                          : "outline"
                    }
                  >
                    {version.status === "ACTIVE" ? "当前" : version.status === "FAILED" ? "失败" : "已归档"}
                  </Badge>
                </div>
                <p className="mt-1 truncate text-xs text-muted-foreground">
                  {version.title ?? version.validationError ?? "未记录标题"}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">{formatDateTime(version.createdAt)}</p>
              </div>
              {!isActive && version.status !== "FAILED" ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => activate(version.id)}
                  disabled={activatingId === version.id}
                >
                  {activatingId === version.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RotateCcw className="h-3.5 w-3.5" />
                  )}
                  启用
                </Button>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
