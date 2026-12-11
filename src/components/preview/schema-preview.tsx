import { useEffect } from "react";
import { MonitorPlay } from "lucide-react";
import { Game2048 } from "@/components/games/game-2048";
import { CrudRenderer } from "@/components/preview/crud-renderer";
import { EmptyState } from "@/components/common/empty-state";
import { Badge } from "@/components/ui/badge";
import type { AppSchema } from "@/schemas/app-schema";

export function SchemaPreview({
  schema,
  version,
  projectId,
  refreshKey,
  onRecordsChange,
}: {
  schema: AppSchema | null;
  version: number | null;
  projectId: string;
  refreshKey: number;
  onRecordsChange: (count: number) => void;
}) {
  const isGame = schema?.app.pageType === "game_2048";

  useEffect(() => {
    if (isGame) onRecordsChange(0);
  }, [isGame, onRecordsChange]);

  if (!schema) {
    return (
      <EmptyState
        icon={<MonitorPlay className="h-5 w-5" />}
        title="实时预览待生成"
        description="输入第一条自然语言需求后，这里会渲染出可新增、编辑、删除和切换状态的应用。"
        className="min-h-[420px]"
      />
    );
  }

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/70 bg-white/70 p-4 shadow-card backdrop-blur">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-soft">
            <MonitorPlay className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">{schema.app.title}</p>
            <p className="text-xs text-muted-foreground">{schema.app.description || "实时应用预览"}</p>
          </div>
        </div>
        <Badge variant="default">Schema v{version ?? schema.version}</Badge>
      </div>
      {isGame ? (
        <Game2048 />
      ) : (
        <CrudRenderer
          schema={schema}
          projectId={projectId}
          refreshKey={refreshKey}
          onRecordsChange={onRecordsChange}
        />
      )}
    </div>
  );
}
