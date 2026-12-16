"use client";

import React, { useEffect, useState } from "react";
import Prism from "prismjs";
import "prismjs/components/prism-typescript";
import "prismjs/components/prism-javascript";
import "prismjs/components/prism-css";
import "prismjs/components/prism-json";
import "prismjs/components/prism-bash";
import "prismjs/components/prism-markdown";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CodeBlockProps {
  code: string;
  language?: string;
  className?: string;
}

export function CodeBlock({ code, language = "typescript", className }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 0);
    Prism.highlightAll();
    return () => clearTimeout(timer);
  }, [code, language]);

  const onCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[6px] border border-[color:var(--border)] bg-[color:var(--surface)] text-[13px]",
        className
      )}
    >
      <div className="flex items-center justify-between border-b border-[color:var(--border)] px-4 py-2">
        <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-[color:var(--muted)]">
          {language}
        </span>
        <button
          onClick={onCopy}
          className="text-[color:var(--muted)] transition-colors hover:text-[color:var(--text)]"
          aria-label="Copy code"
        >
          {copied ? <Check size={13} /> : <Copy size={13} />}
        </button>
      </div>
      <div className="overflow-x-auto p-4">
        {mounted ? (
          <pre className={cn(`language-${language}`, "m-0 bg-transparent p-0 font-mono text-[12.5px] leading-relaxed text-[color:var(--text)]")}>
            <code className={`language-${language}`}>{code}</code>
          </pre>
        ) : (
          <pre className="m-0 bg-transparent p-0 font-mono text-[12.5px] leading-relaxed text-[color:var(--text)]">
            <code>{code}</code>
          </pre>
        )}
      </div>
    </div>
  );
}
