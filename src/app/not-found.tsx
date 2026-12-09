import Link from "next/link";
import { Compass } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="container flex min-h-screen items-center justify-center">
      <EmptyState
        icon={<Compass className="h-5 w-5" />}
        title="页面不存在"
        description="你访问的项目可能已被删除，返回项目列表继续创建或选择其他应用。"
        action={
          <Button asChild variant="gradient">
            <Link href="/">返回项目列表</Link>
          </Button>
        }
      />
    </main>
  );
}
