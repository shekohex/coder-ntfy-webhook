import { createHash } from "node:crypto";
import type { CoderWebhook, NtfyPayload } from "./types";

function toTags(name: string, labels?: Record<string, string | undefined>): string[] {
  const tags: string[] = [];
  const lower = name.toLowerCase();
  if (lower.includes("created") || lower.includes("ready")) tags.push("rocket", "white_check_mark");
  if (lower.includes("deleted")) tags.push("wastebasket", "x");
  if (lower.includes("failed")) tags.push("rotating_light", "warning");
  if (lower.includes("passcode") || lower.includes("otp")) tags.push("key");
  if (lower.includes("autobuild")) tags.push("hammer_and_wrench");
  if (lower.includes("auto updated") || lower.includes("auto_updated")) tags.push("repeat");
  if (lower.includes("dormant")) tags.push("sleeping");
  if (lower.includes("suspended")) tags.push("pause_button");
  if (lower.includes("activated") || lower.includes("re-enabled")) tags.push("unlock");
  if (labels?.initiator) tags.push("user");
  if (labels?.workspace) tags.push("desktop_computer");
  if (labels?.template) tags.push("bookmark_tabs");
  return tags;
}

function toPriority(name: string): number {
  const lower = name.toLowerCase();
  if (lower.includes("failed")) return 4;
  if (lower.includes("passcode") || lower.includes("otp")) return 5;
  return 3;
}

function sanitizeTag(value?: string): string | undefined {
  if (!value) return undefined;
  return value.replace(/\s+/g, "_").toLowerCase();
}

export function transformPayload(coder: CoderWebhook, topic: string): NtfyPayload {
  const { payload, title } = coder;
  const name = payload.notification_name;

  const actions = payload.actions?.map((a) => ({
    action: "view" as const,
    label: a.label,
    url: a.url,
  }));

  const click = payload.actions?.[0]?.url;

  const tags = toTags(name, payload.labels);
  const labelTags = [sanitizeTag(payload.labels?.reason), sanitizeTag(payload.labels?.workspace), sanitizeTag(payload.labels?.template)].filter(Boolean) as string[];
  if (labelTags.length) tags.push(...labelTags);

  let icon: string | undefined;
  if (payload.user_email) {
    const hash = createHash("md5").update(payload.user_email.trim().toLowerCase()).digest("hex");
    icon = `https://www.gravatar.com/avatar/${hash}?s=128&d=identicon`;
  }

  let message = coder.body_markdown || coder.body;
  const markdown = Boolean(coder.body_markdown || coder.title_markdown);
  if (payload.labels?.reason && !message.includes(payload.labels.reason)) {
    message += `\nReason: ${payload.labels.reason}`;
  }

  const priority = toPriority(name);
  const cache = name.toLowerCase().includes("passcode") ? "no" : undefined;

  return {
    topic,
    title,
    message,
    actions,
    tags: tags.length ? Array.from(new Set(tags)) : undefined,
    click,
    icon,
    markdown,
    priority,
    cache,
  };
}
