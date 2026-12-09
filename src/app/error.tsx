"use client";

import { ErrorState } from "@/components/common/error-state";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="container pt-28">
      <ErrorState title="页面加载失败" message="项目列表暂时无法读取，请检查服务状态后重试。" onRetry={reset} />
    </main>
  );
}
