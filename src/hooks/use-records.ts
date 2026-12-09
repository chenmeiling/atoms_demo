"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ClientApiError, patchJson, postJson, request } from "@/lib/client-api";
import type { AppRecordDTO } from "@/types/dto";

export function useRecords(projectId: string, entityKey: string | null, refreshKey = 0) {
  const [records, setRecords] = useState<AppRecordDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!projectId || !entityKey) {
      setRecords([]);
      setLoading(false);
      return [];
    }
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({ entityKey });
    return request<AppRecordDTO[]>(`/api/projects/${projectId}/records?${params}`)
      .then((data) => {
        setRecords(data);
        return data;
      })
      .catch((reason: unknown) => {
        setError(reason instanceof ClientApiError ? reason.message : "记录加载失败");
        return [];
      })
      .finally(() => setLoading(false));
  }, [projectId, entityKey, refreshKey]);

  useEffect(() => {
    void load();
  }, [load]);

  const create = useCallback(
    async (data: Record<string, unknown>) => {
      if (!entityKey) return null;
      const record = await postJson<AppRecordDTO>(`/api/projects/${projectId}/records`, { entityKey, data });
      setRecords((current) => [record, ...current]);
      toast.success("记录已新增");
      return record;
    },
    [projectId, entityKey],
  );

  const update = useCallback(
    async (recordId: string, patch: { data?: Record<string, unknown>; status?: string }) => {
      const record = await patchJson<AppRecordDTO>(`/api/records/${recordId}`, patch);
      setRecords((current) => current.map((item) => (item.id === recordId ? record : item)));
      toast.success("记录已更新");
      return record;
    },
    [],
  );

  const remove = useCallback(async (recordId: string) => {
    await request<{ success: true }>(`/api/records/${recordId}`, { method: "DELETE" });
    setRecords((current) => current.filter((item) => item.id !== recordId));
    toast.success("记录已删除");
  }, []);

  return { records, loading, error, load, create, update, remove };
}
