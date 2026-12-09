"use client";

import { useState } from "react";
import { ArrowRight, Bot, Layers3, Sparkles } from "lucide-react";
import { CreateProjectDialog } from "@/components/projects/create-project-dialog";
import { ProjectList } from "@/components/projects/project-list";
import { Badge } from "@/components/ui/badge";
import { useProjects } from "@/hooks/use-projects";

export default function HomePage() {
  const { projects, loading, error, load, create } = useProjects();
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_15%_0%,#e0e7ff_0%,transparent_35%),radial-gradient(circle_at_85%_5%,#ede9fe_0%,transparent_35%)]">
      <header className="fixed inset-x-0 top-0 z-40 h-16 border-b border-white/60 bg-white/70 backdrop-blur-xl">
        <div className="container flex h-full items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-soft">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold leading-tight text-slate-900">AI App Builder Studio</p>
              <p className="text-[11px] text-muted-foreground">AI Native 全栈笔试 Demo</p>
            </div>
          </div>
          <Badge variant="outline" className="hidden sm:inline-flex">
            Next.js · Prisma · SQLite
          </Badge>
        </div>
      </header>

      <main className="container pb-16 pt-28">
        <section className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white/70 px-3 py-1 text-xs font-medium text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" />
              自然语言 → 结构化 Schema → 可交互应用
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              把想法快速变成<span className="gradient-text">可运行的应用</span>
            </h1>
            <p className="mt-3 text-sm leading-7 text-muted-foreground sm:text-base">
              创建项目后直接用中文描述需求，系统会生成受约束的应用结构，并在右侧实时渲染通用 CRUD 预览。
              多轮修改会保留版本历史，所有对话、Schema 和业务数据都会持久化。
            </p>
          </div>
          <div className="flex items-center gap-3">
            <CreateProjectDialog onCreate={create} open={dialogOpen} onOpenChange={setDialogOpen} />
            <a
              href="/api/health"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-slate-600 transition-colors hover:bg-white hover:text-indigo-700"
            >
              查看服务状态
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </section>

        <section className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-800">
              <Layers3 className="h-4 w-4 text-indigo-600" />
              我的项目
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">共 {projects.length} 个项目，按最近更新排序</p>
          </div>
        </section>

        <ProjectList
          projects={projects}
          loading={loading}
          error={error}
          onRetry={() => void load()}
          onCreate={() => setDialogOpen(true)}
        />
      </main>
    </div>
  );
}
