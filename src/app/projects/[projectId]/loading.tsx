import { LoadingState } from "@/components/common/loading-state";

export default function StudioLoading() {
  return (
    <main className="container pt-28">
      <LoadingState title="正在打开工作台" description="读取项目对话、Schema 版本和业务数据。" />
    </main>
  );
}
