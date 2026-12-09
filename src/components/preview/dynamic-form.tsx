"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { getEntity, type AppSchema } from "@/schemas/app-schema";

type Values = Record<string, string | number>;

function initialValues(schema: AppSchema): Values {
  const values: Values = {};
  for (const field of getEntity(schema).fields) {
    if (field.type === "select") values[field.key] = field.required ? field.options[0].value : "";
    else if (field.type === "number") values[field.key] = "";
    else values[field.key] = "";
  }
  return values;
}

export function DynamicForm({
  schema,
  initialData,
  submitLabel = "新增记录",
  submitting = false,
  onSubmit,
  onCancel,
}: {
  schema: AppSchema;
  initialData?: Record<string, unknown>;
  submitLabel?: string;
  submitting?: boolean;
  onSubmit: (data: Record<string, unknown>) => void;
  onCancel?: () => void;
}) {
  const [values, setValues] = useState<Values>(() => initialValues(schema));
  const fields = useMemo(() => getEntity(schema).fields, [schema]);

  useEffect(() => {
    const next: Values = { ...initialValues(schema) };
    for (const field of fields) {
      const value = initialData?.[field.key];
      if (value !== undefined && value !== null) next[field.key] = value as string | number;
    }
    setValues(next);
  }, [schema, fields, initialData]);

  const setValue = (key: string, value: string | number) =>
    setValues((current) => ({ ...current, [key]: value }));

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload: Record<string, unknown> = {};
    for (const field of fields) {
      const value = values[field.key];
      if (value === "" || value === undefined) {
        if (field.required) return;
        continue;
      }
      payload[field.key] = field.type === "number" ? Number(value) : value;
    }
    onSubmit(payload);
  };

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      {fields.map((field) => (
        <div key={field.key} className={field.type === "textarea" ? "sm:col-span-2" : ""}>
          <Label htmlFor={`field-${field.key}`} className="mb-1.5 block">
            {field.label}
            {field.required ? <span className="ml-1 text-rose-500">*</span> : null}
          </Label>

          {field.type === "textarea" ? (
            <Textarea
              id={`field-${field.key}`}
              value={String(values[field.key] ?? "")}
              onChange={(event) => setValue(field.key, event.target.value)}
              placeholder={field.placeholder}
              rows={2}
            />
          ) : field.type === "select" ? (
            <Select
              value={String(values[field.key] ?? "")}
              onValueChange={(value) => setValue(field.key, value)}
            >
              <SelectTrigger id={`field-${field.key}`}>
                <SelectValue placeholder={`请选择${field.label}`} />
              </SelectTrigger>
              <SelectContent>
                {field.options.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <Input
              id={`field-${field.key}`}
              type={field.type === "date" ? "date" : field.type === "number" ? "number" : "text"}
              value={String(values[field.key] ?? "")}
              onChange={(event) => setValue(field.key, event.target.value)}
              placeholder={field.placeholder}
              min={field.type === "number" ? field.min : undefined}
              max={field.type === "number" ? field.max : undefined}
            />
          )}
        </div>
      ))}

      <div className="flex items-center justify-end gap-2 sm:col-span-2">
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel}>
            取消
          </Button>
        ) : null}
        <Button type="submit" variant="gradient" disabled={submitting}>
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
