import { AlertCircle, Bot, Sparkles, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn, formatDateTime } from "@/lib/utils";
import type { MessageDTO } from "@/types/dto";

const kindLabel = {
  GENERATE: "生成应用",
  MODIFY: "修改结构",
  CHAT: "对话",
  ERROR: "校验失败",
};

export function MessageBubble({ message }: { message: MessageDTO }) {
  const isUser = message.role === "USER";
  const isError = message.status === "ERROR";

  return (
    <div className={cn("flex min-w-0 gap-3 animate-fade-up", isUser ? "flex-row-reverse" : "flex-row")}>
      <div
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white shadow-sm",
          isUser ? "bg-slate-700" : isError ? "bg-rose-500" : "bg-gradient-to-br from-indigo-600 to-violet-600",
        )}
      >
        {isUser ? <UserRound className="h-4 w-4" /> : isError ? <AlertCircle className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </div>
      <div className={cn("min-w-0 max-w-[85%] space-y-1", isUser ? "items-end text-right" : "items-start")}>
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <span>{isUser ? "你" : isError ? "生成失败" : "AI 构建助手"}</span>
          <span>·</span>
          <span>{formatDateTime(message.createdAt)}</span>
          <Badge variant={isError ? "danger" : isUser ? "outline" : "default"}>{kindLabel[message.kind]}</Badge>
        </div>
        <div
          className={cn(
            "min-w-0 break-words rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm",
            isUser
              ? "rounded-tr-sm bg-slate-800 text-white"
              : isError
                ? "rounded-tl-sm border border-rose-100 bg-rose-50 text-rose-800"
                : "rounded-tl-sm border border-indigo-100 bg-white text-slate-700",
          )}
        >
          {message.content}
        </div>
      </div>
      {!isUser && !isError ? <Sparkles className="mt-9 h-3.5 w-3.5 shrink-0 text-indigo-300" /> : null}
    </div>
  );
}
