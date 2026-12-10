"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import { ClientApiError, postJson } from "@/lib/client-api";
import type { ChatResponseDTO, MessageDTO } from "@/types/dto";

export function useChat(projectId: string, initialMessages: MessageDTO[] = []) {
  const [messages, setMessages] = useState<MessageDTO[]>(initialMessages);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const syncMessages = useCallback((next: MessageDTO[]) => setMessages(next), []);

  const send = useCallback(
    async (content: string, mode: "generate" | "modify" | "chat") => {
      setSending(true);
      setError(null);
      return postJson<ChatResponseDTO>(`/api/projects/${projectId}/messages`, { content, mode })
        .then((result) => {
          setMessages((current) => [...current, result.message]);
          if (result.error) {
            setError(result.error);
            toast.error("操作未完成，当前状态已保留");
          } else {
            const successText = {
              schema_update: "应用结构已更新",
              record_create: "记录已新增",
              record_update: "记录已更新",
              record_delete: "记录已删除",
              query: "查询完成",
              chat: "已回复",
              unsupported_capability: "当前 Demo 暂不支持该能力",
            };
            if (result.action === "unsupported_capability") {
              toast.info(successText[result.action]);
            } else {
              toast.success(successText[result.action] ?? "操作完成");
            }
          }
          return result;
        })
        .catch((reason: unknown) => {
          const message = reason instanceof ClientApiError ? reason.message : "对话请求失败";
          setError(message);
          toast.error(message);
          return null;
        })
        .finally(() => setSending(false));
    },
    [projectId],
  );

  return { messages, sending, error, send, syncMessages, setError };
}
