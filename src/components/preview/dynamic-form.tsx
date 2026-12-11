"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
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
import {
  mapApiDetailsToFormErrors,
  validateFormValues,
  type FormErrors,
  type FormValues,
} from "@/schemas/record-form";
import { ClientApiError } from "@/lib/client-api";

function initialValues(schema: AppSchema): FormValues {
  const values: FormValues = {};
  for (const field of getEntity(schema).fields) {
    if (field.type === "select") values[field.key] = field.required ? field.options[0].value : "";
    else if (field.type === "number") values[field.key] = "";
    else values[field.key] = "";
  }
  return values;
}

function focusFirstError(errors: FormErrors) {
  const firstKey = Object.keys(errors).find((key) => key !== "form");
  if (!firstKey || typeof document === "undefined") return;
  requestAnimationFrame(() => {
    const element = document.getElementById(`field-${firstKey}`);
    if (typeof element?.scrollIntoView === "function") {
      element.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    element?.focus();
  });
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
  onSubmit: (data: Record<string, unknown>) => void | Promise<void>;
  onCancel?: () => void;
}) {
  const [values, setValues] = useState<FormValues>(() => initialValues(schema));
  const [errors, setErrors] = useState<FormErrors>({});
  const fields = useMemo(() => getEntity(schema).fields, [schema]);

  useEffect(() => {
    const next: FormValues = { ...initialValues(schema) };
    for (const field of fields) {
      const value = initialData?.[field.key];
      if (value !== undefined && value !== null) next[field.key] = value as string | number;
    }
    setValues(next);
    setErrors({});
  }, [schema, fields, initialData]);

  const setValue = (key: string, value: string | number) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { errors: nextErrors, payload } = validateFormValues(schema, values);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      focusFirstError(nextErrors);
      return;
    }

    setErrors({});
    try {
      await onSubmit(payload);
    } catch (reason) {
      const apiError = reason instanceof ClientApiError ? reason : null;
      const message = apiError?.message ?? "提交失败，请稍后重试";
      const mapped = mapApiDetailsToFormErrors(apiError?.details);
      if (Object.keys(mapped).length > 0) {
        setErrors(mapped);
        focusFirstError(mapped);
      } else {
        setErrors({ form: message });
      }
      toast.error(message);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2" noValidate>
      {fields.map((field) => {
        const error = errors[field.key];
        const invalidClass = error ? "border-rose-500 focus-visible:ring-rose-500" : "";
        const describedBy = error ? `field-error-${field.key}` : undefined;
        return (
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
                className={invalidClass}
                aria-invalid={Boolean(error)}
                aria-describedby={describedBy}
              />
            ) : field.type === "select" ? (
              <Select
                value={String(values[field.key] ?? "")}
                onValueChange={(value) => setValue(field.key, value)}
              >
                <SelectTrigger
                  id={`field-${field.key}`}
                  className={invalidClass}
                  aria-invalid={Boolean(error)}
                  aria-describedby={describedBy}
                >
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
                className={invalidClass}
                aria-invalid={Boolean(error)}
                aria-describedby={describedBy}
              />
            )}
            {error ? (
              <p id={`field-error-${field.key}`} role="alert" className="mt-1 text-xs text-rose-600">
                {error}
              </p>
            ) : null}
          </div>
        );
      })}

      {errors.form ? (
        <p role="alert" className="text-xs text-rose-600 sm:col-span-2">
          {errors.form}
        </p>
      ) : null}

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
