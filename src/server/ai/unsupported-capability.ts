export const UNSUPPORTED_CAPABILITY_REPLY =
  "当前 Demo 支持结构化数据应用（表单、列表、字段、状态和版本管理），以及内置的 2048 小游戏；暂不支持生成贪吃蛇、自定义网页等其他自定义游戏页面。你可以尝试生成任务管理、客户线索、库存管理等数据应用。";

const UNSUPPORTED_PATTERNS: RegExp[] = [
  /(贪吃蛇|俄罗斯方块|扫雷|连连看|五子棋|象棋|围棋|斗地主|麻将|吃豆人|打砖块|飞机大战|flappy\s*bird|snake|tetris|minesweeper|sudoku|数独)/i,
  /(小游戏|做个游戏|生成一个游戏|开发(一个)?游戏|玩游戏|游戏页面|游戏应用|游戏棋盘)/i,
  /(棋盘|棋盘格|棋牌)/,
  /(canvas|webgl|svg\s*动画|动画效果|粒子特效|css\s*动画)/i,
  /(拖拽|拖动排序|drag\s*and\s*drop|dropzone)/i,
  /(自定义\s*(react\s*)?(组件|页面|界面)|react\s*(组件|页面)|可运行(的)?(react|组件|代码)|可执行(的)?(前端|组件|代码))/i,
  /(完整(的)?(网页|网站|网页应用|web\s*应用)|单页应用|\bspa\b|落地页|官网)/i,
];

export function detectUnsupportedCapability(prompt: string): boolean {
  const text = prompt.trim();
  if (/2048/i.test(text)) return false;
  return UNSUPPORTED_PATTERNS.some((pattern) => pattern.test(text));
}
