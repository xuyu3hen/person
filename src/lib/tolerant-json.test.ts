import { describe, expect, it } from "vitest";

import { parseLooseJson } from "./tolerant-json";

describe("parseLooseJson", () => {
  it("接受尾逗号并归一化为标准 JSON", () => {
    const result = parseLooseJson<string[]>('["真生活。",]');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toEqual(["真生活。"]);
      expect(result.normalized).toBe('[\n  "真生活。"\n]');
    }
  });

  it("接受注释、单引号与未加引号的键", () => {
    const result = parseLooseJson<{ title: string; count: number }>(
      "{\n  // 站点标题\n  title: '迷亭桑',\n  count: 3, /* 数量 */\n}"
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toEqual({ title: "迷亭桑", count: 3 });
      expect(JSON.parse(result.normalized)).toEqual({ title: "迷亭桑", count: 3 });
    }
  });

  it("结构错误时给出行列位置和可读原因", () => {
    const result = parseLooseJson('[\n  "a",,\n  "b"\n]');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.line).toBe(2);
      expect(result.column).toBe(7);
      expect(result.message).toContain("第 2 行第 7 列");
    }
  });

  it("空内容给出明确提示", () => {
    const result = parseLooseJson("   ");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toContain("第 1 行第 1 列");
      expect(result.reason).toContain("内容为空");
    }
  });
});
