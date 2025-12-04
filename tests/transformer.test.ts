import { expect, test } from "bun:test";
import { transformPayload } from "../src/transformer";
import type { CoderWebhook } from "../src/types";

test("transforms enriched coder webhook to ntfy payload", () => {
  const coderPayload: CoderWebhook = {
    _version: "1.0",
    msg_id: "uuid",
    title: "Workspace \"my-workspace\" deleted",
    body: "Hi danny\n\nYour workspace my-workspace was deleted.\nThe specified reason was \"initiated by user (danny)\".",
    payload: {
      _version: "1.0",
      notification_name: "Workspace Deleted",
      user_email: "danny@coder.com",
      user_username: "danny",
      actions: [{ label: "View workspaces", url: "https://coder.example.com" }],
      labels: {
        initiator: "danny",
        reason: "initiated by user"
      }
    }
  };
  
  const result = transformPayload(coderPayload, "my-topic");
  
  expect(result.topic).toBe("my-topic");
  expect(result.tags).toContain("wastebasket");
  expect(result.click).toBe("https://coder.example.com");
  expect(result.markdown).toBe(false);
  expect(result.tags).toContain("initiated_by_user");
  expect(result.icon).toInclude("gravatar.com/avatar/");
  expect(result.priority).toBe(3);
});

test("sets high priority and cache control for passcode notifications", () => {
  const coderPayload: CoderWebhook = {
    _version: "1.0",
    msg_id: "uuid",
    title: "One-time passcode",
    body: "Your passcode is 123456",
    payload: {
      _version: "1.0",
      notification_name: "User Requested One Time Passcode",
    }
  };
  
  const result = transformPayload(coderPayload, "my-topic");
  expect(result.priority).toBe(5);
  expect(result.cache).toBe("no");
  expect(result.tags).toContain("key");
});

test("uses markdown body when provided", () => {
  const coderPayload: CoderWebhook = {
    _version: "1.0",
    msg_id: "uuid",
    title: "Workspace 'bobby-workspace' has been created",
    title_markdown: "Workspace 'bobby-workspace' has been created",
    body: "fallback",
    body_markdown: "The workspace **bobby-workspace** has been created",
    payload: {
      _version: "1.2",
      notification_name: "Workspace Created",
      user_email: "bobby@coder.com",
      labels: {
        workspace: "bobby-workspace",
        template: "bobby-template"
      },
      actions: [{ label: "View workspace", url: "http://test.com/@mrbobby/bobby-workspace" }]
    }
  };

  const result = transformPayload(coderPayload, "my-topic");
  expect(result.markdown).toBe(true);
  expect(result.message).toContain("**bobby-workspace**");
  expect(result.tags).toContain("rocket");
  expect(result.tags).toContain("desktop_computer");
  expect(result.tags).toContain("bookmark_tabs");
});
