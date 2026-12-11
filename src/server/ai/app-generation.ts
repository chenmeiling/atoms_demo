const APP_GENERATION_PATTERN =
  /(?:帮我|请|麻烦)?\s*(?:管理|生成|创建|搭建|做一个|开发|建立|做)\s*(?:一个)?\s*(?:客户线索|客户|任务|订单|笔记|商品|库存|项目|应用|系统|台账|平台)/i;

const FIELD_CHANGE_PATTERN = /(?:新增|增加|添加|删除|移除|修改|更改|调整|改)\s*(?:一个|个)?\s*(?:字段|属性|列)/;

export function isAppGenerationRequest(prompt: string): boolean {
  return APP_GENERATION_PATTERN.test(prompt.trim()) && !FIELD_CHANGE_PATTERN.test(prompt.trim());
}
