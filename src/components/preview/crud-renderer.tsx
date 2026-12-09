"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Database, Loader2, Plus } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { LoadingState } from "@/components/common/loading-state";
import { DynamicForm } from "@/components/preview/dynamic-form";
import { RecordTable } from "@/components/preview/record-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useRecords } from "@/hooks/use-records";
import { ClientApiError } from "@/lib/client-api";
import { getEntity, getView, type AppSchema } from "@/schemas/app-schema";
import type { AppRecordDTO } from "@/types/dto";

export function CrudRenderer({
  schema,
  projectId,
  refreshKey,
  onRecordsChange,
}: {
  schema: AppSchema;
  projectId: string;
  refreshKey: number;
  onRecordsChange: (count: number) => void;
}) {
  const entity = getEntity(schema);
  const view = getView(schema);
  const { records, loading, error, create, update, remove } = useRecords(
    projectId,
    entity.key,
    refreshKey,
  );
  const [submitting, setSubmitting] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [editing, setEditing] = useState<AppRecordDTO | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AppRecordDTO | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!loading && !error) onRecordsChange(records.length);
  }, [records.length, loading, error, onRecordsChange]);

  const handleCreate = (data: Record<string, unknown>) => {
    setSubmitting(true);
    create(data)
      .then(() => setFormKey((key) => key + 1))
      .catch((reason: unknown) =>
        toast.error(reason instanceof ClientApiError ? reason.message : "新增记录失败"),
      )
      .finally(() => setSubmitting(false));
  };

  const handleUpdate = (data: Record<string, unknown>) => {
    if (!editing) return;
    setSubmitting(true);
    update(editing.id, { data })
      .then(() => setEditing(null))
      .catch((reason: unknown) =>
        toast.error(reason instanceof ClientApiError ? reason.message : "更新记录失败"),
      )
      .finally(() => setSubmitting(false));
  };

  const handleStatusChange = (record: AppRecordDTO, status: string) => {
    if (record.status === status) return;
    update(record.id, { status }).catch((reason: unknown) =>
      toast.error(reason instanceof ClientApiError ? reason.message : "状态切换失败"),
    );
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    setDeleting(true);
    remove(deleteTarget.id)
      .then(() => setDeleteTarget(null))
      .catch((reason: unknown) =>
        toast.error(reason instanceof ClientApiError ? reason.message : "删除记录失败"),
      )
      .finally(() => setDeleting(false));
  };

  return (
    <div className="min-w-0 space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">新增{entity.name}</CardTitle>
          <p className="text-xs text-muted-foreground">字段由当前 Schema 动态生成，提交前会再次按结构校验。</p>
        </CardHeader>
        <CardContent>
          <DynamicForm key={formKey} schema={schema} submitting={submitting} onSubmit={handleCreate} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <div>
            <CardTitle className="text-sm">{view.title}</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">共 {records.length} 条数据，修改后会自动持久化</p>
          </div>
          <BadgeLikeCount count={records.length} />
        </CardHeader>
        <CardContent>
          {loading ? (
            <LoadingState title="正在加载记录" description="读取当前应用的持久化业务数据。" className="py-10" />
          ) : error ? (
            <ErrorState message={error} />
          ) : records.length === 0 ? (
            <EmptyState
              icon={<Database className="h-5 w-5" />}
              title="还没有业务数据"
              description="在上方表单中填写第一条记录，即可体验新增、编辑、状态切换和删除的完整闭环。"
              className="py-10"
            />
          ) : (
            <RecordTable
              schema={schema}
              records={records}
              onEdit={setEditing}
              onDelete={setDeleteTarget}
              onStatusChange={handleStatusChange}
            />
          )}
        </CardContent>
      </Card>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>编辑{entity.name}</DialogTitle>
            <DialogDescription>仅展示当前 Schema 中存在的字段，保存后会更新这条记录。</DialogDescription>
          </DialogHeader>
          {editing ? (
            <DynamicForm
              schema={schema}
              initialData={editing.data}
              submitLabel="保存修改"
              submitting={submitting}
              onSubmit={handleUpdate}
              onCancel={() => setEditing(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认删除这条记录？</DialogTitle>
            <DialogDescription>删除后无法恢复，但不会影响应用 Schema 和其他业务数据。</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>取消</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              确认删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function BadgeLikeCount({ count }: { count: number }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
      <Plus className="h-3 w-3" />
      {count} 条
    </span>
  );
}
