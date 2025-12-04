# Coder to Ntfy Webhook Adapter Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task.

**Goal:** Create a standalone Bun HTTP server that adapts Coder webhook events into Ntfy notifications, packaged as a Docker container with CI/CD.

**Architecture:** Simple HTTP server receiving POST requests. Parses Coder JSON payload, maps fields to Ntfy JSON format (including actions), and sends POST to Ntfy server using Basic Auth.

**Tech Stack:** Bun (Runtime & Test Runner), TypeScript, Docker, GitHub Actions.

---

### Task 1: Project Skeleton & Types

**Files:**
- Create: `tsconfig.json`
- Create: `src/types.ts`
- Create: `.gitignore`

**Step 1: Create tsconfig.json**
```json
{
  "compilerOptions": {
    "lib": ["ESNext"],
    "module": "esnext",
    "target": "esnext",
    "moduleResolution": "bundler",
    "moduleDetection": "force",
    "allowImportingTsExtensions": true,
    "noEmit": true,
    "strict": true,
    "skipLibCheck": true,
    "types": ["bun-types"]
  }
}
```

**Step 2: Create .gitignore**
```text
node_modules
dist
.env
.DS_Store
```

**Step 3: Define Interfaces in src/types.ts**
Define `CoderWebhookPayload` and `NtfyPublishPayload` based on documentation.

```typescript
export interface CoderWebhook {
  msg_id: string;
  payload: {
    notification_name: string;
    actions?: Array<{ label: string; url: string }>;
    labels?: Record<string, string>;
  };
  title: string;
  body: string;
}

export interface NtfyPayload {
  topic: string;
  title: string;
  message: string;
  actions?: Array<{
    action: 'view';
    label: string;
    url: string;
  }>;
  tags?: string[];
  priority?: number;
}
```

**Step 4: Verify setup**
Run: `bun --version`
Expected: Version output (e.g., 1.x.x)

**Step 5: Commit**
```bash
git add tsconfig.json .gitignore src/types.ts
git commit -m "chore: setup project skeleton and types"
```

---

### Task 2: Transformation Logic

**Files:**
- Create: `src/transformer.ts`
- Create: `tests/transformer.test.ts`

**Step 1: Write the failing test**

```typescript
import { expect, test } from "bun:test";
import { transformPayload } from "../src/transformer";
import type { CoderWebhook } from "../src/types";

test("transforms coder webhook to ntfy payload", () => {
  const coderPayload: CoderWebhook = {
    msg_id: "123",
    title: "Workspace Created",
    body: "Your workspace is ready",
    payload: {
      notification_name: "Workspace Created",
      actions: [{ label: "Open", url: "https://coder.com" }]
    }
  };
  
  const result = transformPayload(coderPayload, "my-topic");
  
  expect(result.topic).toBe("my-topic");
  expect(result.title).toBe("Workspace Created");
  expect(result.message).toBe("Your workspace is ready");
  expect(result.actions).toHaveLength(1);
  expect(result.actions?.[0].label).toBe("Open");
  expect(result.tags).toContain("rocket"); // Example tag mapping
});
```

**Step 2: Run test to verify it fails**
Run: `bun test`
Expected: FAIL (Module not found or function not defined)

**Step 3: Implement transformation logic**

```typescript
import type { CoderWebhook, NtfyPayload } from "./types";

export function transformPayload(coder: CoderWebhook, topic: string): NtfyPayload {
  const actions = coder.payload.actions?.map(a => ({
    action: 'view' as const,
    label: a.label,
    url: a.url
  }));

  // Simple tag mapping based on notification name keywords
  const tags: string[] = [];
  const name = coder.payload.notification_name.toLowerCase();
  if (name.includes('created') || name.includes('ready')) tags.push('rocket');
  if (name.includes('deleted')) tags.push('wastebasket');
  if (name.includes('failed')) tags.push('rotating_light');

  return {
    topic,
    title: coder.title,
    message: coder.body,
    actions,
    tags: tags.length > 0 ? tags : undefined
  };
}
```

**Step 4: Run test to verify it passes**
Run: `bun test`
Expected: PASS

**Step 5: Commit**
```bash
git add src/transformer.ts tests/transformer.test.ts
git commit -m "feat: implement payload transformation logic"
```

---

### Task 3: HTTP Server & Ntfy Integration

**Files:**
- Create: `src/index.ts`
- Create: `tests/server.test.ts`

**Step 1: Write the failing test (Integration)**
Note: We'll mock `fetch` for this test.

```typescript
import { expect, test, beforeAll, afterAll, mock } from "bun:test";
import { server } from "../src/index"; // We'll export the server instance

const BASE_URL = `http://localhost:${server.port}`;

test("server receives coder webhook and posts to ntfy", async () => {
  // Mock global fetch to capture Ntfy request
  const originalFetch = global.fetch;
  const mockFetch = mock(() => Promise.resolve(new Response("OK")));
  global.fetch = mockFetch;

  const payload = {
    msg_id: "test",
    title: "Test",
    body: "Body",
    payload: { notification_name: "Test" }
  };

  const res = await originalFetch(BASE_URL, {
    method: "POST",
    body: JSON.stringify(payload),
    headers: { "Content-Type": "application/json" }
  });

  expect(res.status).toBe(200);
  expect(mockFetch).toHaveBeenCalled();
  
  // Restore
  global.fetch = originalFetch;
});

afterAll(() => {
  server.stop();
});
```

**Step 2: Run test to verify it fails**
Run: `bun test`
Expected: FAIL (File not found)

**Step 3: Implement Server in src/index.ts**

```typescript
import { transformPayload } from "./transformer";
import type { CoderWebhook } from "./types";

const NTFY_URL = process.env.NTFY_URL || "https://ntfy.sh";
const NTFY_TOPIC = process.env.NTFY_TOPIC || "coder-alerts";
const NTFY_USER = process.env.NTFY_USERNAME;
const NTFY_PASS = process.env.NTFY_PASSWORD;

export const server = Bun.serve({
  port: 3000,
  async fetch(req) {
    if (req.method !== "POST") {
      return new Response("Method not allowed", { status: 405 });
    }

    try {
      const coderPayload = await req.json() as CoderWebhook;
      const ntfyPayload = transformPayload(coderPayload, NTFY_TOPIC);

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      if (NTFY_USER && NTFY_PASS) {
        const auth = Buffer.from(`${NTFY_USER}:${NTFY_PASS}`).toString("base64");
        headers["Authorization"] = `Basic ${auth}`;
      }

      // Post to Ntfy
      const ntfyRes = await fetch(NTFY_URL, {
        method: "POST",
        headers,
        body: JSON.stringify(ntfyPayload),
      });

      if (!ntfyRes.ok) {
        console.error("Ntfy error:", await ntfyRes.text());
        return new Response("Error sending to Ntfy", { status: 502 });
      }

      return new Response("OK");
    } catch (e) {
      console.error(e);
      return new Response("Bad Request", { status: 400 });
    }
  },
});

console.log(`Listening on port ${server.port}`);
```

**Step 4: Run test to verify it passes**
Run: `bun test`
Expected: PASS

**Step 5: Commit**
```bash
git add src/index.ts tests/server.test.ts
git commit -m "feat: implement http server and ntfy integration"
```

---

### Task 4: Docker Packaging

**Files:**
- Create: `Dockerfile`
- Create: `.dockerignore`

**Step 1: Create Dockerfile**

```dockerfile
FROM oven/bun:1-alpine as base
WORKDIR /app

# Install dependencies (if any, currently none external)
COPY tsconfig.json .
COPY src ./src

# Build/Run
# Since we are using Bun, we can run ts directly or compile.
# Running directly is simpler for this scope.
CMD ["bun", "run", "src/index.ts"]
```

**Step 2: Create .dockerignore**
```text
node_modules
.git
.github
tests
docs
```

**Step 3: Verify build**
Run: `docker build -t coder-ntfy-webhook .`
Expected: SUCCESS

**Step 4: Commit**
```bash
git add Dockerfile .dockerignore
git commit -m "build: add Dockerfile"
```

---

### Task 5: CI/CD Pipeline

**Files:**
- Create: `.github/workflows/ci.yml`

**Step 1: Create Workflow**

```yaml
name: CI/CD

on:
  push:
    branches: [main]
  pull_request:

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v1
        with:
          bun-version: latest
      - run: bun test

  build-and-push:
    needs: test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    permissions:
      packages: write
      contents: read
    steps:
      - uses: actions/checkout@v4
      - name: Log in to the Container registry
        uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      
      - name: Extract metadata (tags, labels) for Docker
        id: meta
        uses: docker/metadata-action@v5
        with:
          images: ghcr.io/${{ github.repository }}

      - name: Build and push Docker image
        uses: docker/build-push-action@v5
        with:
          context: .
          push: true
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
```

**Step 2: Commit**
```bash
git add .github/workflows/ci.yml
git commit -m "ci: add github actions workflow"
```
