"use client";

import { useEffect, useRef } from "react";
import { MessageSquareText } from "lucide-react";
import { ChatComposer } from "@/components/chat/chat-composer";
import { MessageBubble } from "@/components/chat/message-bubble";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import type { MessageDTO } from "@/types/dto";

export function ChatPanel({
  messages,
  sending,
  error,
  hasSchema,
  onSend,
}: {
  messages: MessageDTO[];
  sending: boolean;
  error: string | null;
  hasSchema: boolean;
  onSend: (content: string) => void;
}) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending]);

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden">
      <div className="flex min-w-0 shrink-0 items-center gap-2 border-b border-slate-100 px-4 py-3">
        <MessageSquareText className="h-4 w-4 text-indigo-600" />
        <div>
          <p className="text-sm font-semibold text-slate-800">对话构建</p>
          <p className="text-[11px] text-muted-foreground">用自然语言生成或修改应用结构</p>
        </div>
      </div>

      <div className="scrollbar-thin min-h-0 min-w-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden px-4 py-4">
        {messages.length === 0 ? (
          <EmptyState
            className="border-0 bg-transparent py-10"
            title="从一句话开始"
            description="例如：做一个任务管理应用，包含标题、截止日期和状态。助手会生成受约束的 JSON Schema，右侧立即出现可交互预览。"
          />
        ) : (
          messages.map((message) => <MessageBubble key={message.id} message={message} />)
        )}
        {sending ? (
          <div className="flex items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50/60 px-4 py-3 text-sm text-indigo-700">
            <span className="status-dot animate-soft-pulse bg-indigo-500" />
            正在生成应用结构，请稍候…
          </div>
        ) : null}
        {error && !sending ? <ErrorState className="py-6" message={error} /> : null}
        <div ref={endRef} />
      </div>

      <ChatComposer onSend={onSend} sending={sending} hasSchema={hasSchema} />
    </div>
  );
}
