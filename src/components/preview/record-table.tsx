"use client";

import { Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatusToggle } from "@/components/preview/status-toggle";
import { getEntity, getStatusOptions, getView, type AppSchema } from "@/schemas/app-schema";
import type { AppRecordDTO } from "@/types/dto";

function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function RecordTable({
  schema,
  records,
  onEdit,
  onDelete,
  onStatusChange,
}: {
  schema: AppSchema;
  records: AppRecordDTO[];
  onEdit: (record: AppRecordDTO) => void;
  onDelete: (record: AppRecordDTO) => void;
  onStatusChange: (record: AppRecordDTO, status: string) => void;
}) {
  const view = getView(schema);
  const entity = getEntity(schema);
  const statusOptions = getStatusOptions(schema);
  const hasStatus = statusOptions.length > 0;
  const columns = view.columns.filter((column) => column !== entity.statusField);

  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-slate-100">
      <table className="w-full table-fixed text-left text-sm">
        <thead className="bg-slate-50/80 text-xs font-medium text-muted-foreground">
          <tr>
            {columns.map((column) => {
              const field = schema.entities[0].fields.find((item) => item.key === column);
              return <th key={column} className="truncate px-3 py-2.5">{field?.label ?? column}</th>;
            })}
            {hasStatus ? <th className="truncate px-3 py-2.5">状态</th> : null}
            <th className="truncate px-3 py-2.5 text-right">操作</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {records.map((record) => (
            <tr key={record.id} className="transition-colors hover:bg-indigo-50/30">
              {columns.map((column) => {
                const field = schema.entities[0].fields.find((item) => item.key === column);
                const raw = record.data[column];
                const option = field?.type === "select"
                  ? field.options.find((item) => item.value === String(raw))
                  : null;
                return (
                  <td key={column} className="max-w-[220px] truncate px-3 py-2.5 text-slate-700">
                    {option ? (
                      <Badge variant={String(raw) === record.status ? "default" : "outline"}>{option.label}</Badge>
                    ) : (
                      displayValue(raw)
                    )}
                  </td>
                );
              })}
              {hasStatus ? (
                <td className="px-3 py-2.5">
                  <StatusToggle
                    value={record.status}
                    options={statusOptions}
                    onChange={(status) => onStatusChange(record, status)}
                  />
                </td>
              ) : null}
              <td className="whitespace-nowrap px-3 py-2.5 text-right">
                <div className="flex justify-end gap-1">
                  <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => onEdit(record)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-rose-500 hover:bg-rose-50 hover:text-rose-700"
                    onClick={() => onDelete(record)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
