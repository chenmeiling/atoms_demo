"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CircleDot, GitBranch, MessageSquareText } from "lucide-react";
import { ChatPanel } from "@/components/chat/chat-panel";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { LoadingState } from "@/components/common/loading-state";
import { SchemaPreview } from "@/components/preview/schema-preview";
import { SchemaInspector } from "@/components/schema/schema-inspector";
import { VersionHistory } from "@/components/schema/version-history";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useChat } from "@/hooks/use-chat";
import { useProject } from "@/hooks/use-project";
import { cn } from "@/lib/utils";
import type { ActivateVersionResponseDTO } from "@/types/dto";

type Tab = "chat" | "schema";

export default function StudioPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;
  const { project, loading, error, load } = useProject(projectId);
  const chat = useChat(projectId, project?.messages ?? []);
  const [tab, setTab] = useState<Tab>("chat");
  const [refreshKey, setRefreshKey] = useState(0);
  const [recordCount, setRecordCount] = useState(0);

  useEffect(() => {
    if (project) chat.syncMessages(project.messages);
  }, [project, chat.syncMessages]);

  useEffect(() => {
    if (project) setRecordCount(project.recordCount);
  }, [project?.id, project?.recordCount]);

  const handleSend = (content: string) => {
    const mode = project?.schema ? "modify" : "generate";
    chat
      .send(content, mode)
      .then((result) => {
        if (!result) return;
        void load();
        setRefreshKey((key) => key + 1);
      });
  };

  const handleActivated = (_response: ActivateVersionResponseDTO) => {
    void load();
    setRefreshKey((key) => key + 1);
  };

  if (loading) {
    return (
      <main className="container flex h-[100dvh] items-center justify-center">
        <LoadingState title="正在打开工作台" description="读取项目对话、Schema 版本和业务数据。" />
      </main>
    );
  }

  if (error || !project) {
    return (
      <main className="container flex h-[100dvh] items-center justify-center">
        <ErrorState
          title="工作台加载失败"
          message={error ?? "项目不存在或已被删除"}
          onRetry={() => void load()}
        />
      </main>
    );
  }

  const activeVersion = project.schemaVersions.find((version) => version.status === "ACTIVE") ?? null;

  return (
    <div className="fixed inset-0 flex h-screen h-[100dvh] w-full flex-col overflow-hidden bg-[radial-gradient(circle_at_80%_0%,#ede9fe_0%,transparent_32%)]">
      <header className="flex h-16 min-w-0 shrink-0 items-center border-b border-white/60 bg-white/75 backdrop-blur-xl">
        <div className="container flex h-full min-w-0 items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <Button asChild size="icon" variant="ghost">
              <Link href="/" aria-label="返回项目列表">
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{project.name}</p>
              <p className="truncate text-[11px] text-muted-foreground">
                {project.description || "用自然语言持续迭代这个应用"}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Badge variant={project.schema ? "success" : "warning"}>
              <CircleDot className="mr-1 h-3 w-3" />
              {project.schema ? `v${activeVersion?.version ?? 0} 可预览` : "等待生成"}
            </Badge>
            <Badge variant="outline" className="hidden sm:inline-flex">
              {recordCount} 条数据
            </Badge>
          </div>
        </div>
      </header>

      <main className="container grid min-h-0 min-w-0 flex-1 grid-cols-1 grid-rows-2 gap-4 overflow-hidden pb-4 pt-4 lg:grid-cols-12 lg:grid-rows-1">
        <section className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-white/80 shadow-card lg:col-span-5">
          <div className="flex h-12 min-w-0 shrink-0 items-center gap-1 border-b border-slate-100 bg-white/70 px-2">
            <TabButton active={tab === "chat"} onClick={() => setTab("chat")} icon={<MessageSquareText className="h-4 w-4" />}>
              对话构建
            </TabButton>
            <TabButton active={tab === "schema"} onClick={() => setTab("schema")} icon={<GitBranch className="h-4 w-4" />}>
              结构与历史
            </TabButton>
          </div>
          <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
            {tab === "chat" ? (
              <ChatPanel
                messages={chat.messages}
                sending={chat.sending}
                error={chat.error}
                hasSchema={Boolean(project.schema)}
                onSend={handleSend}
              />
            ) : (
              <div className="scrollbar-thin h-full min-h-0 min-w-0 overflow-y-auto overflow-x-hidden">
                <SchemaInspector schema={project.schema} version={activeVersion?.version ?? null} />
                <div className="border-t border-slate-100 px-4 py-3">
                  <p className="text-xs font-semibold text-slate-700">版本历史</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">失败尝试会保留错误原因，历史版本可随时启用。</p>
                </div>
                <VersionHistory
                  projectId={projectId}
                  versions={project.schemaVersions}
                  activeVersionId={activeVersion?.id ?? null}
                  onActivated={handleActivated}
                />
              </div>
            )}
          </div>
        </section>

        <section className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-white/50 shadow-card lg:col-span-7">
          <div className="scrollbar-thin min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden p-4">
            <SchemaPreview
              schema={project.schema}
              version={activeVersion?.version ?? null}
              projectId={projectId}
              refreshKey={refreshKey}
              onRecordsChange={setRecordCount}
            />
          </div>
        </section>
      </main>

      <footer className="flex h-10 min-w-0 shrink-0 items-center border-t border-white/60 bg-white/80 backdrop-blur-xl">
        <div className="container flex h-full min-w-0 items-center justify-between text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className={cn("status-dot", chat.sending ? "animate-soft-pulse bg-indigo-500" : "bg-emerald-500")} />
            {chat.sending ? "正在生成 Schema" : chat.error ? "上次生成未通过校验，已保留旧版本" : "工作台已就绪"}
          </span>
          <span className="hidden sm:inline">所有数据保存在服务端 SQLite，刷新页面后仍可继续编辑</span>
        </div>
      </footer>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors",
        active
          ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm"
          : "text-slate-500 hover:bg-slate-100 hover:text-slate-800",
      )}
    >
      {icon}
      {children}
    </button>
  );
}
