import JSON5 from "json5";

export type LooseJsonSuccess<T> = {
  ok: true;
  value: T;
  /** 归一化后的标准 JSON，用于回填编辑器与入库 */
  normalized: string;
};

export type LooseJsonFailure = {
  ok: false;
  /** 1 起算的行号；无法定位时为 0 */
  line: number;
  column: number;
  /** 可直接展示给用户的原因，不含行号 */
  reason: string;
  /** 带行号列号的完整提示 */
  message: string;
};

export type LooseJsonResult<T> = LooseJsonSuccess<T> | LooseJsonFailure;

const REASON_RULES: { pattern: RegExp; reason: (match: RegExpMatchArray) => string }[] = [
  {
    pattern: /invalid character '(.+?)' in string/,
    reason: (m) => `字符串里出现了非法字符 “${m[1]}”，请检查换行或转义`,
  },
  {
    pattern: /invalid character '(.+?)'/,
    reason: (m) =>
      `出现了无法识别的字符 “${m[1]}”，常见原因是缺少逗号、引号或括号`,
  },
  {
    pattern: /invalid end of input/,
    reason: () => "内容意外结束，可能缺少结尾的 } 或 ]",
  },
  {
    pattern: /property name must be a string/,
    reason: () => "属性名必须用引号包裹",
  },
  {
    pattern: /unexpected end of input/i,
    reason: () => "内容意外结束，可能缺少结尾的 } 或 ]",
  },
];

function buildFailure(rawMessage: string): LooseJsonFailure {
  const location = rawMessage.match(/at (\d+):(\d+)\s*$/);
  const line = location ? Number(location[1]) : 0;
  const column = location ? Number(location[2]) : 0;
  const stripped = rawMessage.replace(/^JSON5:\s*/, "").replace(/\s*at \d+:\d+\s*$/, "");

  let reason = stripped || "JSON 格式不正确";
  for (const rule of REASON_RULES) {
    const match = stripped.match(rule.pattern);
    if (match) {
      reason = rule.reason(match);
      break;
    }
  }

  const message = line > 0 ? `第 ${line} 行第 ${column} 列：${reason}` : reason;
  return { ok: false, line, column, reason, message };
}

/**
 * 容错解析站点内容里的 JSON 字段：
 * 允许尾逗号、注释、单引号与未加引号的键等常见手写写法，解析成功后输出标准 JSON。
 * 失败时给出行/列位置和可读原因，不抛异常，便于保留用户输入。
 */
export function parseLooseJson<T = unknown>(raw: string): LooseJsonResult<T> {
  if (!raw.trim()) {
    return {
      ok: false,
      line: 1,
      column: 1,
      reason: "内容为空，至少需要写 [] 或 {}",
      message: "第 1 行第 1 列：内容为空，至少需要写 [] 或 {}",
    };
  }

  try {
    const value = JSON5.parse(raw) as T;
    return { ok: true, value, normalized: JSON.stringify(value, null, 2) };
  } catch (e: unknown) {
    return buildFailure(e instanceof Error ? e.message : "JSON 格式不正确");
  }
}
