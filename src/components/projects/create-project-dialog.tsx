"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ClientApiError } from "@/lib/client-api";
import type { CreateProjectInput } from "@/schemas/api";
import type { ProjectSummaryDTO } from "@/types/dto";

export function CreateProjectDialog({
  onCreate,
  open,
  onOpenChange,
}: {
  onCreate: (input: CreateProjectInput) => Promise<ProjectSummaryDTO>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) {
      setError("请输入项目名称");
      return;
    }

    setSubmitting(true);
    setError(null);
    onCreate({ name: name.trim(), description: description.trim() || undefined })
      .then(() => {
        toast.success("项目已创建");
        setName("");
        setDescription("");
        onOpenChange(false);
      })
      .catch((reason: unknown) => {
        setError(reason instanceof ClientApiError ? reason.message : "创建失败，请稍后重试");
      })
      .finally(() => setSubmitting(false));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="gradient">
          <Plus className="h-4 w-4" />
          新建项目
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>创建应用项目</DialogTitle>
          <DialogDescription>项目会独立保存对话、Schema 版本和业务数据，便于反复迭代。</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="project-name">项目名称</Label>
            <Input
              id="project-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="例如：销售线索管理"
              maxLength={60}
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="project-description">项目描述</Label>
            <Textarea
              id="project-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="例如：跟踪销售线索从进入到成交的状态"
              maxLength={200}
            />
          </div>
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              取消
            </Button>
            <Button type="submit" variant="gradient" disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              创建项目
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
