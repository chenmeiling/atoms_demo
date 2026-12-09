import { FileJson2, Layers3 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/common/empty-state";
import { getEntity, getStatusOptions, type AppSchema } from "@/schemas/app-schema";

export function SchemaInspector({
  schema,
  version,
}: {
  schema: AppSchema | null;
  version: number | null;
}) {
  if (!schema) {
    return (
      <EmptyState
        className="border-0 bg-transparent py-10"
        icon={<FileJson2 className="h-5 w-5" />}
        title="尚未生成 Schema"
        description="在左侧输入需求后，这里会展示应用标题、实体字段、状态选项和当前版本。"
      />
    );
  }

  const entity = getEntity(schema);
  const statuses = getStatusOptions(schema);

  return (
    <div className="space-y-4 p-4">
      <div className="rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50/80 to-white p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-900">{schema.app.title}</p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              {schema.app.description || "暂无应用描述"}
            </p>
          </div>
          <Badge variant="default">v{version ?? schema.version}</Badge>
        </div>
      </div>

      <div>
        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
          <Layers3 className="h-3.5 w-3.5 text-indigo-600" />
          实体：{entity.name}（{entity.key}）
        </p>
        <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 bg-white">
          {entity.fields.map((field) => (
            <div key={field.key} className="flex items-center justify-between gap-3 px-3 py-2.5 text-xs">
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-700">{field.label}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{field.key}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {field.key === entity.primaryField ? <Badge variant="default">主字段</Badge> : null}
                {field.key === entity.statusField ? <Badge variant="success">状态</Badge> : null}
                <Badge variant="outline">{field.type}</Badge>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold text-slate-700">状态选项</p>
        <div className="flex flex-wrap gap-1.5">
          {statuses.length ? (
            statuses.map((status) => (
              <Badge key={status.value} variant="outline">
                {status.label}
              </Badge>
            ))
          ) : (
            <span className="text-xs text-muted-foreground">当前 Schema 未定义状态字段</span>
          )}
        </div>
      </div>
    </div>
  );
}
