"use client";
 
import { useEffect, useState } from "react";

import { parseLooseJson } from "@/lib/tolerant-json";
import type { SiteContent } from "@/lib/site-content";

type SiteContentResponse = {
  content: SiteContent;
  updatedAt: string | null;
};

type JsonEditors = {
  nav: string;
  socials: string;
  heroCarouselTexts: string;
  projects: string;
  experience: string;
  awards: string;
  talks: string;
};

type JsonKey = keyof JsonEditors;

const JSON_FIELDS: { key: JsonKey; label: string }[] = [
  { key: "nav", label: "导航" },
  { key: "socials", label: "社交链接" },
  { key: "heroCarouselTexts", label: "Hero 轮播文案" },
  { key: "projects", label: "项目列表" },
  { key: "experience", label: "履历列表" },
  { key: "awards", label: "荣誉列表" },
  { key: "talks", label: "报告列表" },
];

const inputClass = "input";
const textareaClass = "textarea min-h-[160px] font-mono";

function prettyJson(value: unknown) {
  return JSON.stringify(value, null, 2);
}

function buildJsonEditors(content: SiteContent): JsonEditors {
  return {
    nav: prettyJson(content.nav),
    socials: prettyJson(content.socials),
    heroCarouselTexts: prettyJson(content.hero.carouselTexts),
    projects: prettyJson(content.projects),
    experience: prettyJson(content.experience),
    awards: prettyJson(content.awards),
    talks: prettyJson(content.talks),
  };
}

function formatError(e: unknown) {
  return e instanceof Error ? e.message : "Unknown error";
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}

function JsonField({
  fieldKey,
  label,
  value,
  error,
  disabled,
  onChange,
  onFormat,
}: {
  fieldKey: JsonKey;
  label: string;
  value: string;
  error?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  onFormat: () => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={`site-json-${fieldKey}`} className="text-sm font-medium">
          {label} JSON
        </label>
        <button
          type="button"
          className="button px-2 py-1 text-[11px]"
          onClick={onFormat}
          disabled={disabled}
        >
          格式化
        </button>
      </div>
      <textarea
        id={`site-json-${fieldKey}`}
        className={`${textareaClass} ${
          error ? "border-[color:var(--danger)]" : ""
        }`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        disabled={disabled}
      />
      {error ? (
        <div className="text-[11.5px] leading-5 text-[color:var(--danger)]">{error}</div>
      ) : null}
    </div>
  );
}

function Panel({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="card p-6">
      <div className="text-[15px] font-semibold tracking-[-0.01em]">{title}</div>
      <div className="mt-1.5 text-[12px] leading-6 text-[color:var(--muted)]">
        {description}
      </div>
      <div className="mt-5 flex flex-col gap-4">{children}</div>
    </div>
  );
}

export function SiteContentTab({ active }: { active: boolean }) {
  const [draft, setDraft] = useState<SiteContent | null>(null);
  const [jsonEditors, setJsonEditors] = useState<JsonEditors | null>(null);
  const [jsonErrors, setJsonErrors] = useState<Partial<Record<JsonKey, string>>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setStatus("正在读取站点内容...");
    try {
      const res = await fetch("/api/admin/site-content/", {
        credentials: "include",
      });
      const data = (await res.json().catch(() => null)) as
        | SiteContentResponse
        | { error?: string }
        | null;
      if (!res.ok) {
        throw new Error(
          data && typeof data === "object" && "error" in data
            ? String(data.error)
            : `HTTP ${res.status}`
        );
      }
      const payload = data as SiteContentResponse;
      setDraft(payload.content);
      setJsonEditors(buildJsonEditors(payload.content));
      setUpdatedAt(payload.updatedAt);
      setStatus("站点内容已同步");
    } catch (e: unknown) {
      setStatus(`读取失败：${formatError(e)}`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!active || draft) return;
    void load();
  }, [active, draft]);

  if (!active) return null;

  if (loading && !draft) {
    return <div className="card p-6">正在加载站点内容...</div>;
  }

  if (!draft || !jsonEditors) {
    return (
      <div className="card p-6 flex flex-col gap-4">
        <div className="text-base font-semibold tracking-tight">站点内容</div>
        <div className="text-sm text-[color:var(--muted)]">
          还没有加载到站点资料。
        </div>
        <button className="button w-fit" onClick={() => void load()}>
          重试
        </button>
      </div>
    );
  }

  function setFieldError(key: JsonKey, message?: string) {
    setJsonErrors((prev) => {
      const next = { ...prev };
      if (message) next[key] = message;
      else delete next[key];
      return next;
    });
  }

  function formatField(key: JsonKey) {
    if (!jsonEditors) return;
    const label = JSON_FIELDS.find((field) => field.key === key)?.label ?? key;
    const result = parseLooseJson(jsonEditors[key]);
    if (!result.ok) {
      setFieldError(key, `${label}：${result.message}`);
      setStatus(`格式化失败：${label} ${result.message}`);
      return;
    }
    setJsonEditors((prev) => (prev ? { ...prev, [key]: result.normalized } : prev));
    setFieldError(key);
    setStatus(`${label} 已格式化为标准 JSON`);
  }

  function formatAllFields() {
    if (!jsonEditors) return;
    const nextEditors = { ...jsonEditors };
    const errors: Partial<Record<JsonKey, string>> = {};
    let formatted = 0;
    for (const field of JSON_FIELDS) {
      const result = parseLooseJson(nextEditors[field.key]);
      if (result.ok) {
        nextEditors[field.key] = result.normalized;
        formatted += 1;
      } else {
        errors[field.key] = `${field.label}：${result.message}`;
      }
    }
    setJsonEditors(nextEditors);
    setJsonErrors(errors);
    const failed = Object.keys(errors).length;
    setStatus(
      failed
        ? `已格式化 ${formatted} 个字段，还有 ${failed} 处需要修正，原输入已保留`
        : `已格式化 ${formatted} 个 JSON 字段`
    );
  }

  async function save() {
    const currentDraft = draft;
    const currentJsonEditors = jsonEditors;
    if (!currentDraft || !currentJsonEditors) {
      setStatus("站点内容尚未加载完成");
      return;
    }
    setSaving(true);
    setStatus("正在保存站点内容...");
    try {
      const parsed: Partial<Record<JsonKey, unknown>> = {};
      const normalized: Partial<Record<JsonKey, string>> = {};
      const errors: Partial<Record<JsonKey, string>> = {};

      for (const field of JSON_FIELDS) {
        const result = parseLooseJson(currentJsonEditors[field.key]);
        if (result.ok) {
          parsed[field.key] = result.value;
          normalized[field.key] = result.normalized;
        } else {
          errors[field.key] = `${field.label}：${result.message}`;
        }
      }

      const failedKeys = Object.keys(errors) as JsonKey[];
      if (failedKeys.length > 0) {
        setJsonErrors(errors);
        setStatus(
          `保存失败：${failedKeys.length} 处 JSON 需要修正，已保留当前输入，按提示调整后再保存`
        );
        const first = document.getElementById(`site-json-${failedKeys[0]}`);
        first?.scrollIntoView({ block: "center", behavior: "smooth" });
        first?.focus();
        return;
      }

      setJsonErrors({});
      setJsonEditors((prev) =>
        prev ? ({ ...prev, ...normalized } as JsonEditors) : prev
      );

      const next: SiteContent = {
        ...currentDraft,
        nav: parsed.nav as SiteContent["nav"],
        socials: parsed.socials as SiteContent["socials"],
        hero: {
          ...currentDraft.hero,
          carouselTexts: parsed.heroCarouselTexts as string[],
        },
        projects: parsed.projects as SiteContent["projects"],
        experience: parsed.experience as SiteContent["experience"],
        awards: parsed.awards as SiteContent["awards"],
        talks: parsed.talks as SiteContent["talks"],
      };

      const res = await fetch("/api/admin/site-content/", {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ content: next }),
      });
      const data = (await res.json().catch(() => null)) as
        | SiteContentResponse
        | { error?: string }
        | null;
      if (!res.ok) {
        throw new Error(
          data && typeof data === "object" && "error" in data
            ? String(data.error)
            : `HTTP ${res.status}`
        );
      }
      const payload = data as SiteContentResponse;
      setDraft(payload.content);
      setJsonEditors(buildJsonEditors(payload.content));
      setUpdatedAt(payload.updatedAt);
      setStatus("站点内容已保存");
    } catch (e: unknown) {
      setStatus(`保存失败：${formatError(e)}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="card p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="text-[15px] font-semibold tracking-[-0.01em]">站点内容总控</div>
            <div className="mt-1.5 max-w-3xl text-[12px] leading-6 text-[color:var(--muted)]">
              前台首页的名称、导航、Hero、项目、履历、联系方式和页脚统一从这里读取。
              数组类内容使用 JSON 编辑，支持尾逗号与注释，保存时会自动转成标准 JSON。
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
            <button className="button" onClick={() => void load()} disabled={loading || saving}>
              重新拉取
            </button>
            <button
              className="button"
              onClick={formatAllFields}
              disabled={saving || !jsonEditors}
            >
              格式化 JSON
            </button>
            <button
              className="button buttonPrimary"
              onClick={() => void save()}
              disabled={saving}
            >
              {saving ? "保存中..." : "保存站点内容"}
            </button>
          </div>
        </div>
        <div className="mt-4 text-xs uppercase tracking-[0.18em] text-[color:var(--muted)]">
          {updatedAt ? `最近更新：${new Date(updatedAt).toLocaleString()}` : "最近更新：尚未写入"}
        </div>
        <div className="mt-2 text-sm text-[color:var(--muted)]">{status}</div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Panel title="基础资料" description="站点名称、头衔、联系方式等基础信息。">
          <Field label="站点名称">
            <input
              className={inputClass}
              value={draft.profile.name}
              onChange={(e) =>
                setDraft((prev) =>
                  prev
                    ? {
                        ...prev,
                        profile: { ...prev.profile, name: e.target.value },
                      }
                    : prev
                )
              }
            />
          </Field>
          <Field label="站点标题">
            <input
              className={inputClass}
              value={draft.profile.title}
              onChange={(e) =>
                setDraft((prev) =>
                  prev
                    ? {
                        ...prev,
                        profile: { ...prev.profile, title: e.target.value },
                      }
                    : prev
                )
              }
            />
          </Field>
          <Field label="Tagline">
            <input
              className={inputClass}
              value={draft.profile.tagline}
              onChange={(e) =>
                setDraft((prev) =>
                  prev
                    ? {
                        ...prev,
                        profile: { ...prev.profile, tagline: e.target.value },
                      }
                    : prev
                )
              }
            />
          </Field>
          <Field label="站点简介">
            <textarea
              className={textareaClass}
              value={draft.profile.intro}
              onChange={(e) =>
                setDraft((prev) =>
                  prev
                    ? {
                        ...prev,
                        profile: { ...prev.profile, intro: e.target.value },
                      }
                    : prev
                )
              }
            />
          </Field>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="邮箱">
              <input
                className={inputClass}
                value={draft.profile.email}
                onChange={(e) =>
                  setDraft((prev) =>
                    prev
                      ? {
                          ...prev,
                          profile: { ...prev.profile, email: e.target.value },
                        }
                      : prev
                  )
                }
              />
            </Field>
            <Field label="地点">
              <input
                className={inputClass}
                value={draft.profile.location}
                onChange={(e) =>
                  setDraft((prev) =>
                    prev
                      ? {
                          ...prev,
                          profile: { ...prev.profile, location: e.target.value },
                        }
                      : prev
                  )
                }
              />
            </Field>
            <Field label="时区">
              <input
                className={inputClass}
                value={draft.profile.timezone}
                onChange={(e) =>
                  setDraft((prev) =>
                    prev
                      ? {
                          ...prev,
                          profile: { ...prev.profile, timezone: e.target.value },
                        }
                      : prev
                  )
                }
              />
            </Field>
            <Field label="CV 链接">
              <input
                className={inputClass}
                value={draft.profile.cvUrl}
                onChange={(e) =>
                  setDraft((prev) =>
                    prev
                      ? {
                          ...prev,
                          profile: { ...prev.profile, cvUrl: e.target.value },
                        }
                      : prev
                  )
                }
              />
            </Field>
          </div>
          <JsonField
            fieldKey="nav"
            label="导航"
            value={jsonEditors.nav}
            error={jsonErrors.nav}
            disabled={saving}
            onChange={(value) =>
              setJsonEditors((prev) => (prev ? { ...prev, nav: value } : prev))
            }
            onFormat={() => formatField("nav")}
          />
          <JsonField
            fieldKey="socials"
            label="社交链接"
            value={jsonEditors.socials}
            error={jsonErrors.socials}
            disabled={saving}
            onChange={(value) =>
              setJsonEditors((prev) => (prev ? { ...prev, socials: value } : prev))
            }
            onFormat={() => formatField("socials")}
          />
        </Panel>

        <Panel title="Hero 与 About" description="首页首屏和关于我模块的文本。">
          <Field label="Hero 描述">
            <textarea
              className={textareaClass}
              value={draft.hero.description}
              onChange={(e) =>
                setDraft((prev) =>
                  prev
                    ? { ...prev, hero: { ...prev.hero, description: e.target.value } }
                    : prev
                )
              }
            />
          </Field>
          <Field label="Hero Badge">
            <input
              className={inputClass}
              value={draft.hero.badgeLabel}
              onChange={(e) =>
                setDraft((prev) =>
                  prev
                    ? { ...prev, hero: { ...prev.hero, badgeLabel: e.target.value } }
                    : prev
                )
              }
            />
          </Field>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Focus 标题">
              <input
                className={inputClass}
                value={draft.hero.focus.label}
                onChange={(e) =>
                  setDraft((prev) =>
                    prev
                      ? {
                          ...prev,
                          hero: {
                            ...prev.hero,
                            focus: { ...prev.hero.focus, label: e.target.value },
                          },
                        }
                      : prev
                  )
                }
              />
            </Field>
            <Field label="Focus 内容">
              <input
                className={inputClass}
                value={draft.hero.focus.value}
                onChange={(e) =>
                  setDraft((prev) =>
                    prev
                      ? {
                          ...prev,
                          hero: {
                            ...prev.hero,
                            focus: { ...prev.hero.focus, value: e.target.value },
                          },
                        }
                      : prev
                  )
                }
              />
            </Field>
            <Field label="Mode 标题">
              <input
                className={inputClass}
                value={draft.hero.mode.label}
                onChange={(e) =>
                  setDraft((prev) =>
                    prev
                      ? {
                          ...prev,
                          hero: {
                            ...prev.hero,
                            mode: { ...prev.hero.mode, label: e.target.value },
                          },
                        }
                      : prev
                  )
                }
              />
            </Field>
            <Field label="Mode 内容">
              <input
                className={inputClass}
                value={draft.hero.mode.value}
                onChange={(e) =>
                  setDraft((prev) =>
                    prev
                      ? {
                          ...prev,
                          hero: {
                            ...prev.hero,
                            mode: { ...prev.hero.mode, value: e.target.value },
                          },
                        }
                      : prev
                  )
                }
              />
            </Field>
            <Field label="Stack 标题">
              <input
                className={inputClass}
                value={draft.hero.stack.label}
                onChange={(e) =>
                  setDraft((prev) =>
                    prev
                      ? {
                          ...prev,
                          hero: {
                            ...prev.hero,
                            stack: { ...prev.hero.stack, label: e.target.value },
                          },
                        }
                      : prev
                  )
                }
              />
            </Field>
            <Field label="Stack 内容">
              <input
                className={inputClass}
                value={draft.hero.stack.value}
                onChange={(e) =>
                  setDraft((prev) =>
                    prev
                      ? {
                          ...prev,
                          hero: {
                            ...prev.hero,
                            stack: { ...prev.hero.stack, value: e.target.value },
                          },
                        }
                      : prev
                  )
                }
              />
            </Field>
          </div>
          <JsonField
            fieldKey="heroCarouselTexts"
            label="Hero 轮播文案"
            value={jsonEditors.heroCarouselTexts}
            error={jsonErrors.heroCarouselTexts}
            disabled={saving}
            onChange={(value) =>
              setJsonEditors((prev) =>
                prev ? { ...prev, heroCarouselTexts: value } : prev
              )
            }
            onFormat={() => formatField("heroCarouselTexts")}
          />
          <Field label="MBTI">
            <input
              className={inputClass}
              value={draft.about.mbti}
              onChange={(e) =>
                setDraft((prev) =>
                  prev
                    ? { ...prev, about: { ...prev.about, mbti: e.target.value } }
                    : prev
                )
              }
            />
          </Field>
          <Field label="MBTI 副标题">
            <input
              className={inputClass}
              value={draft.about.mbtiLabel}
              onChange={(e) =>
                setDraft((prev) =>
                  prev
                    ? { ...prev, about: { ...prev.about, mbtiLabel: e.target.value } }
                    : prev
                )
              }
            />
          </Field>
        </Panel>

        <Panel title="项目" description="项目卡片与列表配置。">
          <Field label="项目模块说明">
            <textarea
              className={textareaClass}
              value={draft.projectsSection.description}
              onChange={(e) =>
                setDraft((prev) =>
                  prev
                    ? {
                        ...prev,
                        projectsSection: {
                          ...prev.projectsSection,
                          description: e.target.value,
                        },
                      }
                    : prev
                )
              }
            />
          </Field>
          <Field label="项目模块底部文案">
            <input
              className={inputClass}
              value={draft.projectsSection.ctaText}
              onChange={(e) =>
                setDraft((prev) =>
                  prev
                    ? {
                        ...prev,
                        projectsSection: {
                          ...prev.projectsSection,
                          ctaText: e.target.value,
                        },
                      }
                    : prev
                )
              }
            />
          </Field>
          <JsonField
            fieldKey="projects"
            label="项目列表"
            value={jsonEditors.projects}
            error={jsonErrors.projects}
            disabled={saving}
            onChange={(value) =>
              setJsonEditors((prev) => (prev ? { ...prev, projects: value } : prev))
            }
            onFormat={() => formatField("projects")}
          />
        </Panel>

        <Panel title="履历、联系与页脚" description="履历时间线、荣誉、联系方式和页脚信息。">
          <Field label="履历模块说明">
            <textarea
              className={textareaClass}
              value={draft.experienceSection.description}
              onChange={(e) =>
                setDraft((prev) =>
                  prev
                    ? {
                        ...prev,
                        experienceSection: {
                          ...prev.experienceSection,
                          description: e.target.value,
                        },
                      }
                    : prev
                )
              }
            />
          </Field>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="荣誉标题">
              <input
                className={inputClass}
                value={draft.experienceSection.awardsTitle}
                onChange={(e) =>
                  setDraft((prev) =>
                    prev
                      ? {
                          ...prev,
                          experienceSection: {
                            ...prev.experienceSection,
                            awardsTitle: e.target.value,
                          },
                        }
                      : prev
                  )
                }
              />
            </Field>
            <Field label="报告标题">
              <input
                className={inputClass}
                value={draft.experienceSection.talksTitle}
                onChange={(e) =>
                  setDraft((prev) =>
                    prev
                      ? {
                          ...prev,
                          experienceSection: {
                            ...prev.experienceSection,
                            talksTitle: e.target.value,
                          },
                        }
                      : prev
                  )
                }
              />
            </Field>
          </div>
          <JsonField
            fieldKey="experience"
            label="履历列表"
            value={jsonEditors.experience}
            error={jsonErrors.experience}
            disabled={saving}
            onChange={(value) =>
              setJsonEditors((prev) => (prev ? { ...prev, experience: value } : prev))
            }
            onFormat={() => formatField("experience")}
          />
          <JsonField
            fieldKey="awards"
            label="荣誉列表"
            value={jsonEditors.awards}
            error={jsonErrors.awards}
            disabled={saving}
            onChange={(value) =>
              setJsonEditors((prev) => (prev ? { ...prev, awards: value } : prev))
            }
            onFormat={() => formatField("awards")}
          />
          <JsonField
            fieldKey="talks"
            label="报告列表"
            value={jsonEditors.talks}
            error={jsonErrors.talks}
            disabled={saving}
            onChange={(value) =>
              setJsonEditors((prev) => (prev ? { ...prev, talks: value } : prev))
            }
            onFormat={() => formatField("talks")}
          />
          <Field label="页脚描述">
            <textarea
              className={textareaClass}
              value={draft.footer.description}
              onChange={(e) =>
                setDraft((prev) =>
                  prev
                    ? {
                        ...prev,
                        footer: { ...prev.footer, description: e.target.value },
                      }
                    : prev
                )
              }
            />
          </Field>
          <Field label="页脚 Source 链接">
            <input
              className={inputClass}
              value={draft.footer.sourceUrl}
              onChange={(e) =>
                setDraft((prev) =>
                  prev
                    ? {
                        ...prev,
                        footer: { ...prev.footer, sourceUrl: e.target.value },
                      }
                    : prev
                )
              }
            />
          </Field>
        </Panel>
      </div>
    </div>
  );
}
