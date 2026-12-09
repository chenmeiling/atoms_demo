"use client";

import { useState, type KeyboardEvent } from "react";
import { ArrowUp, Loader2, WandSparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const suggestions = [
  "做一个任务管理应用，包含标题、截止日期和状态",
  "帮我管理客户线索，要有公司、邮箱和跟进状态",
  "在当前应用里增加一个优先级字段",
];

export function ChatComposer({
  onSend,
  sending,
  hasSchema,
}: {
  onSend: (content: string) => void;
  sending: boolean;
  hasSchema: boolean;
}) {
  const [value, setValue] = useState("");

  const submit = () => {
    const content = value.trim();
    if (!content || sending) return;
    onSend(content);
    setValue("");
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      submit();
    }
  };

  return (
    <div className="min-w-0 shrink-0 overflow-hidden border-t border-slate-100 bg-white/80 p-3 lg:p-4">
      <div className="mb-2 hidden flex-wrap gap-1.5 lg:flex">
        {suggestions.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => setValue(suggestion)}
            className="rounded-full border border-indigo-100 bg-indigo-50/70 px-2.5 py-1 text-[11px] text-indigo-700 transition-colors hover:bg-indigo-100"
          >
            {suggestion}
          </button>
        ))}
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-2 shadow-sm transition-colors focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100">
        <Textarea
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={onKeyDown}
          rows={2}
          maxLength={4000}
          className="min-h-[56px] resize-none border-0 bg-transparent p-2 shadow-none focus-visible:ring-0 lg:min-h-[72px]"
          placeholder={hasSchema ? "继续描述你想修改的字段、标题或状态…" : "用一句话描述你想生成的应用…"}
        />
        <div className="flex items-center justify-between px-1 pb-0.5 pt-1">
          <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <WandSparkles className="h-3.5 w-3.5" />
            {hasSchema ? "多轮修改会生成新版本" : "首次输入将生成应用 Schema"}
          </p>
          <Button size="sm" variant="gradient" onClick={submit} disabled={!value.trim() || sending}>
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
            {sending ? "生成中" : "发送"}
          </Button>
        </div>
      </div>
    </div>
  );
}
