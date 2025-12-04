export interface CoderWebhook {
  _version: string;
  msg_id: string;
  title: string;
  title_markdown?: string;
  body: string;
  body_markdown?: string;
  payload: {
    _version: string;
    notification_name: string;
    notification_template_id?: string;
    user_id?: string;
    user_email?: string;
    user_name?: string;
    user_username?: string;
    actions?: Array<{ label: string; url: string }>;
    labels?: Record<string, string | undefined>;
    data?: unknown;
    targets?: string[] | null;
  };
}

export interface NtfyAction {
  action: "view";
  label: string;
  url: string;
}

export interface NtfyPayload {
  topic: string;
  title: string;
  message: string;
  actions?: NtfyAction[];
  tags?: string[];
  priority?: number;
  click?: string;
  icon?: string;
  markdown?: boolean;
  attach?: string;
  filename?: string;
  cache?: "no" | "yes";
}
