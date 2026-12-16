"use client";

import React from "react";

import { Navbar } from "@/components/ui/Navbar";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { CodeBlock } from "@/components/ui/CodeBlock";

export default function DesignSystemPage() {
  return (
    <div className="min-h-screen bg-[color:var(--bg)] font-sans text-[color:var(--text)]">
      <Navbar>
        <Button variant="outline" size="sm" onClick={() => alert("Logged in!")}>
          Login
        </Button>
      </Navbar>

      <main className="container max-w-4xl pb-20 pt-24">
        <header className="pageHeader">
          <div className="pageMeta">Reference</div>
          <h1 className="pageTitle">AI Design System</h1>
          <p className="pageLead">
            A comprehensive, accessible, and themeable UI library inspired by
            Anthropic and OpenAI. Designed for building next-generation AI
            interfaces.
          </p>
        </header>

        <div className="mt-12 flex flex-col gap-14">
          <section className="flex flex-col gap-5">
            <h2 className="border-b border-[color:var(--border)] pb-2 text-[17px] font-semibold tracking-tight">
              Typography
            </h2>
            <div className="flex flex-col gap-3">
              <div className="text-[32px] font-semibold leading-tight tracking-[-0.03em]">
                Heading 1
              </div>
              <div className="text-[24px] font-semibold leading-tight tracking-[-0.02em]">
                Heading 2
              </div>
              <div className="text-[18px] font-medium leading-snug">Heading 3</div>
              <p className="max-w-2xl text-[14px] leading-7 text-[color:var(--muted)]">
                This is a paragraph of text. It uses the muted color variable to
                provide high contrast while reducing eye strain. The font stack
                defaults to system-ui for optimal performance and legibility.
              </p>
            </div>
          </section>

          <section className="flex flex-col gap-5">
            <h2 className="border-b border-[color:var(--border)] pb-2 text-[17px] font-semibold tracking-tight">
              Buttons
            </h2>
            <div className="flex flex-wrap items-center gap-2.5">
              <Button variant="default">Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="default" disabled>
                Disabled
              </Button>
            </div>
          </section>

          <section className="flex flex-col gap-5">
            <h2 className="border-b border-[color:var(--border)] pb-2 text-[17px] font-semibold tracking-tight">
              Forms
            </h2>
            <div className="flex max-w-sm flex-col gap-4">
              <div className="field">
                <label htmlFor="email" className="label">
                  Email address
                </label>
                <Input id="email" type="email" placeholder="name@example.com" />
              </div>
              <div className="field">
                <label htmlFor="password" className="label">
                  Password
                </label>
                <Input id="password" type="password" placeholder="••••••••" />
              </div>
              <Button className="w-full">Sign In</Button>
            </div>
          </section>

          <section className="flex flex-col gap-5">
            <h2 className="border-b border-[color:var(--border)] pb-2 text-[17px] font-semibold tracking-tight">
              Cards
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Anthropic Claude</CardTitle>
                  <CardDescription>Next-generation AI assistant</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-[13.5px] leading-6 text-[color:var(--muted)]">
                    Claude is a family of foundational AI models that can be used
                    in a variety of applications.
                  </p>
                </CardContent>
                <CardFooter>
                  <Button variant="secondary" className="w-full">
                    Read Paper
                  </Button>
                </CardFooter>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>OpenAI GPT-4</CardTitle>
                  <CardDescription>Advanced reasoning capabilities</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-[13.5px] leading-6 text-[color:var(--muted)]">
                    GPT-4 is a large multimodal model (accepting text or image
                    inputs, emitting text outputs).
                  </p>
                </CardContent>
                <CardFooter>
                  <Button variant="secondary" className="w-full">
                    Try ChatGPT
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </section>

          <section className="flex flex-col gap-5">
            <h2 className="border-b border-[color:var(--border)] pb-2 text-[17px] font-semibold tracking-tight">
              Code Block
            </h2>
            <CodeBlock
              language="typescript"
              code={`import { Anthropic } from '@anthropic-ai/sdk';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

async function main() {
  const msg = await anthropic.messages.create({
    model: "claude-3-opus-20240229",
    max_tokens: 1000,
    temperature: 0,
    system: "Respond only in JSON.",
    messages: [
      { "role": "user", "content": "Extract the names." }
    ]
  });
  console.log(msg);
}`}
            />
          </section>
        </div>
      </main>
    </div>
  );
}
