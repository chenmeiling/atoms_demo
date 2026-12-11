import type { AppSchema, AppField } from "@/schemas/app-schema";
import { isExplicitAppRename } from "@/server/ai/schema-update-guard";
import { extractAddedFieldSpec, extractAppRenameTarget, stripRenameClause, toSnakeCaseKey } from "@/server/ai/instruction-parser";

type TemplateName = "task" | "customer" | "order" | "note" | "generic";

function detectTemplate(prompt: string): TemplateName {
  const text = prompt.toLowerCase();
  if (/任务|待办|todo|task|项目计划/.test(text)) return "task";
  if (/客户|线索|customer|lead|联系人/.test(text)) return "customer";
  if (/订单|order|支付|交易/.test(text)) return "order";
  if (/笔记|note|文章|记录/.test(text)) return "note";
  return "generic";
}

function statusField(key: string, label: string, options: [string, string][], required = true): AppField {
  return {
    type: "select",
    key,
    label,
    required,
    options: options.map(([value, optionLabel]) => ({ value, label: optionLabel })),
  };
}

function createTemplate(name: TemplateName): AppSchema {
  if (name === "task") {
    return {
      version: 1,
      app: { title: "任务管理", description: "用清晰的状态流转管理日常任务" },
      entities: [{
        key: "task",
        name: "任务",
        primaryField: "title",
        statusField: "status",
        fields: [
          { type: "text", key: "title", label: "任务标题", placeholder: "例如：完成笔试 Demo", required: true },
          { type: "textarea", key: "description", label: "任务说明", placeholder: "补充任务背景和验收标准", required: false },
          { type: "date", key: "due_date", label: "截止日期", required: false },
          { type: "select", key: "priority", label: "优先级", required: false, options: [
            { value: "high", label: "高" }, { value: "medium", label: "中" }, { value: "low", label: "低" },
          ] },
          statusField("status", "状态", [["todo", "待开始"], ["doing", "进行中"], ["done", "已完成"]]),
        ],
      }],
      views: [{ type: "crudList", entityKey: "task", title: "任务列表", columns: ["title", "status", "due_date", "priority"] }],
    };
  }

  if (name === "customer") {
    return {
      version: 1,
      app: { title: "客户线索管理", description: "跟踪潜在客户从接触到成交的全过程" },
      entities: [{
        key: "customer",
        name: "客户",
        primaryField: "name",
        statusField: "status",
        fields: [
          { type: "text", key: "name", label: "客户姓名", placeholder: "例如：张明", required: true },
          { type: "text", key: "company", label: "所属公司", placeholder: "例如：星河科技", required: false },
          { type: "text", key: "email", label: "联系邮箱", placeholder: "name@example.com", required: false },
          statusField("status", "跟进状态", [["lead", "新线索"], ["contacted", "已联系"], ["won", "已成交"]]),
        ],
      }],
      views: [{ type: "crudList", entityKey: "customer", title: "客户列表", columns: ["name", "company", "email", "status"] }],
    };
  }

  if (name === "order") {
    return {
      version: 1,
      app: { title: "订单管理", description: "查看订单金额与履约状态" },
      entities: [{
        key: "order",
        name: "订单",
        primaryField: "title",
        statusField: "status",
        fields: [
          { type: "text", key: "title", label: "订单名称", placeholder: "例如：企业版年付订单", required: true },
          { type: "number", key: "amount", label: "订单金额", required: true, min: 0 },
          { type: "text", key: "customer", label: "客户", placeholder: "例如：星河科技", required: false },
          statusField("status", "订单状态", [["pending", "待支付"], ["paid", "已支付"], ["shipped", "已发货"]]),
        ],
      }],
      views: [{ type: "crudList", entityKey: "order", title: "订单列表", columns: ["title", "amount", "status"] }],
    };
  }

  if (name === "note") {
    return {
      version: 1,
      app: { title: "知识笔记", description: "记录灵感并按照发布状态管理" },
      entities: [{
        key: "note",
        name: "笔记",
        primaryField: "title",
        statusField: "status",
        fields: [
          { type: "text", key: "title", label: "笔记标题", placeholder: "例如：AI Native 面试复盘", required: true },
          { type: "textarea", key: "content", label: "正文", placeholder: "记录核心观点与行动项", required: false },
          statusField("status", "发布状态", [["draft", "草稿"], ["published", "已发布"], ["archived", "已归档"]]),
        ],
      }],
      views: [{ type: "crudList", entityKey: "note", title: "笔记列表", columns: ["title", "status"] }],
    };
  }

  return {
    version: 1,
    app: { title: "轻量数据台", description: "用最少字段快速搭建可交互的数据列表" },
    entities: [{
      key: "item",
      name: "条目",
      primaryField: "title",
      statusField: "status",
      fields: [
        { type: "text", key: "title", label: "名称", placeholder: "例如：季度目标", required: true },
        { type: "textarea", key: "description", label: "描述", placeholder: "补充关键信息", required: false },
        statusField("status", "状态", [["active", "进行中"], ["paused", "已暂停"], ["done", "已完成"]]),
      ],
    }],
    views: [{ type: "crudList", entityKey: "item", title: "数据列表", columns: ["title", "status"] }],
  };
}

function cloneSchema(schema: AppSchema): AppSchema {
  return JSON.parse(JSON.stringify(schema)) as AppSchema;
}

function extractAppRename(prompt: string): string | null {
  if (!isExplicitAppRename(prompt)) return null;
  return extractAppRenameTarget(prompt);
}

function addField(schema: AppSchema, field: AppField): void {
  const entity = schema.entities[0];
  if (entity.fields.length >= 8 || entity.fields.some((item) => item.key === field.key)) return;
  entity.fields.push(field);
  if (!schema.views[0].columns.includes(field.key)) schema.views[0].columns.push(field.key);
}

function modifySchema(schema: AppSchema, prompt: string): AppSchema {
  const next = cloneSchema(schema);
  const entity = next.entities[0];
  const searchable = stripRenameClause(prompt);
  const fieldOperation = /(?:字段|属性|列)/.test(searchable)
    && /(?:新增|增加|添加|加上|删除|移除|去掉|修改|更改|调整|改)/.test(searchable);
  const title = extractAppRename(prompt);
  if (title) {
    next.app.title = title;
    next.views[0].title = `${title}列表`;
  }

  const descriptionMatch = fieldOperation ? null : prompt.match(/描述(?:改为|改成|为)[：:]?\s*([^\n。；]{2,200})/);
  if (descriptionMatch?.[1]) next.app.description = descriptionMatch[1].trim();

  const wantsAdd = /新增|增加|添加|加一个|加上/.test(searchable);
  const addedSpec = extractAddedFieldSpec(prompt);
  if (wantsAdd) {
    if (!addedSpec && /优先级|priority/.test(prompt)) {
      addField(next, statusField("priority", "优先级", [["high", "高"], ["medium", "中"], ["low", "低"]], false));
    } else if (!addedSpec && /负责人|owner|指派/.test(prompt)) {
      addField(next, { type: "text", key: "owner", label: "负责人", placeholder: "例如：李青", required: false });
    } else if (!addedSpec && /金额|价格|amount/.test(prompt)) {
      addField(next, { type: "number", key: "amount", label: "金额", required: false, min: 0 });
    } else {
      const label = addedSpec?.label ?? "补充信息";
      const key = toSnakeCaseKey(label);
      const placeholder = /备注|remark|note/i.test(label)
        ? "补充额外信息"
        : `请输入${label}`;
      const required = addedSpec ? !addedSpec.optional : false;
      if (addedSpec?.multiline) {
        addField(next, { type: "textarea", key, label, placeholder, required });
      } else {
        addField(next, { type: "text", key, label, placeholder, required });
      }
    }
  }

  const wantsRemove = /删除|去掉|移除|不需要/.test(searchable);
  if (wantsRemove && entity.fields.length > 2) {
    const removable = entity.fields.find(
      (field) => field.key !== entity.primaryField && field.key !== entity.statusField && (
        (/优先级|priority/.test(prompt) && field.key === "priority") ||
        (/负责人|owner/.test(prompt) && field.key === "owner") ||
        (/金额|amount/.test(prompt) && field.key === "amount") ||
        (/备注|remark/.test(prompt) && field.key === "remark") ||
        (/描述|说明|description/.test(prompt) && field.key === "description")
      ),
    ) ?? entity.fields.find((field) => field.key !== entity.primaryField && field.key !== entity.statusField);

    if (removable) {
      entity.fields = entity.fields.filter((field) => field.key !== removable.key);
      next.views[0].columns = next.views[0].columns.filter((key) => key !== removable.key);
      if (next.views[0].columns.length === 0) next.views[0].columns.push(entity.primaryField);
    }
  }

  if (!fieldOperation && !title && !descriptionMatch && !wantsAdd && !wantsRemove) {
    next.app.description = `${next.app.description ?? "应用已更新"}（已按最新需求调整）`.slice(0, 200);
  }

  return next;
}

export function mockGenerateSchema(prompt: string, currentSchema: AppSchema | null): AppSchema {
  if (!currentSchema) return createTemplate(detectTemplate(prompt));
  return modifySchema(currentSchema, prompt);
}
