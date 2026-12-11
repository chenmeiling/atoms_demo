export interface AddedFieldSpec {
  label: string;
  multiline: boolean;
  optional: boolean;
}

const QUOTE_PAIRS: readonly [string, string][] = [
  ["“", "”"],
  ["‘", "’"],
  ['"', '"'],
  ["'", "'"],
  ["《", "》"],
  ["「", "」"],
];

const RENAME_KEYWORD =
  /(?:(?:把|将|给)?\s*(?:(?:应用|项目)(?:名称|名字|标题)?|(?:名称|名字|标题))\s*(?:改成|改为|修改为|重命名为|命名为|设为|叫|为))|(?:重命名|改名)(?:应用|项目)(?:名称|名字)?\s*(?:为|成)/;

const ADD_KEYWORD = /(?:新增|增加|添加|加上)\s*(?:一个|个|一条)?/;

const KEY_WORDS: [RegExp, string][] = [
  [/验收|复核/, "acceptance"],
  [/备注|remark|note/i, "remark"],
  [/优先级|priority/i, "priority"],
  [/负责人|owner/i, "owner"],
  [/金额|价格|amount/i, "amount"],
  [/公司|company/i, "company"],
  [/邮箱|email/i, "email"],
  [/状态|status/i, "status"],
  [/日期|时间|date/i, "date"],
  [/描述|说明|description/i, "description"],
  [/客户|customer/i, "customer"],
  [/任务|task/i, "task"],
  [/电话|手机|phone/i, "phone"],
  [/地址|address/i, "address"],
  [/订单|order/i, "order"],
];

function valueFromRest(rest: string): string | null {
  let best: { index: number; value: string } | null = null;
  for (const [open, close] of QUOTE_PAIRS) {
    const start = rest.indexOf(open);
    if (start < 0) continue;
    const contentStart = start + open.length;
    const end = rest.indexOf(close, contentStart);
    if (end <= contentStart) continue;
    const value = rest.slice(contentStart, end).trim();
    if (value && (!best || start < best.index)) best = { index: start, value };
  }
  if (best) return best.value;

  const plain = rest.split(/[，。；,.;]|并(?:且|增加|新增)?|同时|保留/)[0].trim();
  return plain || null;
}

function valueAfterKeyword(prompt: string, keyword: RegExp): string | null {
  const match = prompt.match(keyword);
  if (!match || match.index === undefined) return null;
  return valueFromRest(prompt.slice(match.index + match[0].length));
}

function cleanFieldLabel(label: string): string {
  const cleaned = label.match(/^(.*?)\s*(?:多行文本|长文本|文本|textarea|字段|属性|列).*$/i)?.[1]?.trim();
  return cleaned || label;
}

export function hasRenameIntent(prompt: string): boolean {
  return RENAME_KEYWORD.test(prompt);
}

export function extractAppRenameTarget(prompt: string): string | null {
  return valueAfterKeyword(prompt, RENAME_KEYWORD);
}

export function stripRenameClause(prompt: string): string {
  const match = prompt.match(RENAME_KEYWORD);
  if (!match || match.index === undefined) return prompt;
  const start = match.index;
  const rest = prompt.slice(start + match[0].length);
  const leading = rest.match(/^\s*/)?.[0].length ?? 0;
  const compact = rest.slice(leading);

  for (const [open, close] of QUOTE_PAIRS) {
    if (compact.startsWith(open)) {
      const end = compact.indexOf(close, open.length);
      if (end > open.length) {
        const consumed = leading + end + close.length;
        return prompt.slice(0, start) + rest.slice(consumed);
      }
    }
  }

  const plain = valueFromRest(rest);
  const index = plain ? rest.indexOf(plain) : -1;
  const consumed = plain && index >= 0 ? index + plain.length : leading;
  return prompt.slice(0, start) + rest.slice(consumed);
}

export function extractAddedFieldSpec(prompt: string): AddedFieldSpec | null {
  const searchable = stripRenameClause(prompt);
  if (!ADD_KEYWORD.test(searchable)) return null;

  const label = cleanFieldLabel(valueAfterKeyword(searchable, ADD_KEYWORD) ?? "");
  if (!label) return null;

  return {
    label,
    multiline: /多行文本|多行|长文本|textarea/i.test(prompt),
    optional: !/必填/.test(prompt) || /非必填|选填|不必填|不必须|可以为空|可选/.test(prompt),
  };
}

export function extractAllAddedFieldLabels(prompt: string): string[] {
  const searchable = stripRenameClause(prompt);
  const labels: string[] = [];
  const addPattern = /(?:新增|增加|添加|加上)\s*(?:一个|个|一条)?/g;
  for (const match of searchable.matchAll(addPattern)) {
    const rest = searchable.slice((match.index ?? 0) + match[0].length);
    const label = cleanFieldLabel(valueFromRest(rest) ?? "");
    if (label) labels.push(label);
  }
  return Array.from(new Set(labels));
}

export function toSnakeCaseKey(label: string): string {
  const words: string[] = [];
  let rest = label;
  for (const [pattern, word] of KEY_WORDS) {
    if (pattern.test(rest)) {
      words.push(word);
      rest = rest.replace(pattern, "");
    }
  }
  if (words.length === 0) {
    const ascii = label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
    return ascii ? ascii.slice(0, 30) : "extra_info";
  }
  return words.join("_").toLowerCase().slice(0, 30);
}
