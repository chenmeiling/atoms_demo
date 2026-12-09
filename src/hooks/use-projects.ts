"use client";

import { useCallback, useEffect, useState } from "react";
import { ClientApiError, postJson, request } from "@/lib/client-api";
import type { CreateProjectInput } from "@/schemas/api";
import type { ProjectSummaryDTO } from "@/types/dto";

export function useProjects() {
  const [projects, setProjects] = useState<ProjectSummaryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    return request<ProjectSummaryDTO[]>("/api/projects")
      .then((data) => {
        setProjects(data);
        return data;
      })
      .catch((reason: unknown) => {
        setError(reason instanceof ClientApiError ? reason.message : "项目列表加载失败");
        return [];
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const create = useCallback(async (input: CreateProjectInput) => {
    const project = await postJson<ProjectSummaryDTO>("/api/projects", input);
    setProjects((current) => [project, ...current]);
    return project;
  }, []);

  return { projects, loading, error, load, create };
}
