"use client";

import { useCallback, useEffect, useState } from "react";
import { ClientApiError, request } from "@/lib/client-api";
import type { ProjectDetailDTO } from "@/types/dto";

export function useProject(projectId: string) {
  const [project, setProject] = useState<ProjectDetailDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!projectId) return null;
    setLoading(true);
    setError(null);
    return request<ProjectDetailDTO>(`/api/projects/${projectId}`)
      .then((data) => {
        setProject(data);
        return data;
      })
      .catch((reason: unknown) => {
        setError(reason instanceof ClientApiError ? reason.message : "项目详情加载失败");
        return null;
      })
      .finally(() => setLoading(false));
  }, [projectId]);

  useEffect(() => {
    void load();
  }, [load]);

  return { project, loading, error, load, setProject };
}
