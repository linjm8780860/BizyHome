# ComfyUI Iframe Boot Handshake Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add an early iframe boot signal so BizyHome can distinguish "iframe is alive but ComfyUI is still initializing" from a real unavailable instance, while preserving the existing `iframeReady` signal for workflow operations.

**Architecture:** Use a two-phase handshake. BizyDraft sends an early `bridgeInit` before `/api/object_info`, and keeps the current `iframeReady` after ComfyUI can safely accept canvas commands. BizyHome clears only the short fallback timer on `bridgeInit`, and loads workflows only after `iframeReady`.

**Tech Stack:** Next.js React host page, ComfyUI Vue frontend, ComfyUI custom node frontend extension, browser `postMessage`.

---

## Context

Current flow:

1. BizyHome renders the ComfyUI iframe in `src/app/pc/comfy-ui/page.tsx`.
2. The iframe loads the ComfyUI frontend.
3. ComfyUI waits for settings, i18n, workflow sync, extensions, node definitions, and extension setup.
4. BizyDraft sends `iframeReady` from `postEvent.js`.
5. BizyHome receives `iframeReady`, clears safety timers, and starts `clearCanvas` / `loadWorkflow`.

Important files:

- Host page: `/Users/linjm/Desktop/work/allWork/BizyHome/src/app/pc/comfy-ui/page.tsx`
- Host message sender: `/Users/linjm/Desktop/work/allWork/BizyHome/src/store/taskStore.ts`
- Host error page: `/Users/linjm/Desktop/work/allWork/BizyHome/src/app/pc/comfy-ui/ErrorPage.tsx`
- ComfyUI app startup: `/Users/linjm/Desktop/work/allWork/ComfyUI_frontend_BizyAir/src/scripts/app.ts`
- Graph canvas startup: `/Users/linjm/Desktop/work/allWork/ComfyUI_frontend_BizyAir/src/components/graph/GraphCanvas.vue`
- BizyDraft bridge: `/Users/linjm/Desktop/work/allWork/ComfyUI/custom_nodes/BizyDraft.disabled/src/bizydraft/static/js/postEvent.js`
- BizyDraft handlers: `/Users/linjm/Desktop/work/allWork/ComfyUI/custom_nodes/BizyDraft.disabled/src/bizydraft/static/js/postEvent/handlers.js`
- BizyDraft package init: `/Users/linjm/Desktop/work/allWork/ComfyUI/custom_nodes/BizyDraft.disabled/bizydraft/__init__.py`

## Problem Statement

`iframeReady` currently means "ComfyUI can receive canvas commands." BizyHome is also using absence of that message as a proxy for "iframe address may be 404/unavailable."

That proxy is too coarse. If ComfyUI is still initializing, or is blocked before BizyDraft `setup()`, BizyHome can show the error fallback even though the iframe address is not a real 404.

There is a second issue: opening the iframe URL directly can also hang, although at lower probability. That means the root cause is not only the parent page's `postMessage` strategy. The fallback plan should improve user handling, but root-cause investigation must also cover standalone ComfyUI startup.

## Current Startup Ordering

In `ComfyUI_frontend_BizyAir/src/scripts/app.ts`, the relevant order is:

```ts
await useExtensionService().loadExtensions()
// graph/canvas initialization happens before init
await useExtensionService().invokeExtensionsAsync('init')
await this.registerNodes() // calls /api/object_info
await useExtensionService().invokeExtensionsAsync('setup')
```

BizyDraft currently sends `iframeReady` inside its `setup()` method. That is after `/api/object_info`.

BizyDraft `init()` runs before `/api/object_info`, after the extension is loaded and enabled. This is the safest place to send an early "bridge is alive" message.

## Design

Introduce two separate signals:

- `bridgeInit`: BizyDraft extension is loaded, enabled, and has entered `init()`. This proves the iframe is alive and the bridge extension exists, but it does not mean workflow operations are safe.
- `iframeReady`: ComfyUI has reached BizyDraft `setup()` and can safely receive canvas commands such as `clearCanvas`, `loadWorkflow`, `fitView`, and `getWorkflowNotSave`.

Host-side state should also be split:

- `iframeAlive`: received a low-level boot or bridge signal.
- `iframeReady`: received the final readiness signal.

Do not reuse `iframeReady.current` for both concepts.

## Non-Goals

- Do not treat `bridgeInit` as permission to load workflows.
- Do not move the existing `iframeReady` earlier unless all early commands are queued until real canvas readiness.
- Do not classify "no `iframeReady` in 30 seconds" as a real HTTP 404.
- Do not solve standalone ComfyUI startup hangs solely through parent-page fallback logic.

## Task 1: Add Early BizyDraft Bridge Signal

**Files:**

- Modify: `/Users/linjm/Desktop/work/allWork/ComfyUI/custom_nodes/BizyDraft.disabled/src/bizydraft/static/js/postEvent.js`

**Step 1: Add a helper to send boot messages**

Add near the top of `postEvent.js`:

```js
function postBootEvent(phase, extra = {}) {
  if (typeof window === "undefined" || !window.parent) {
    return;
  }

  window.parent.postMessage(
    {
      type: "comfyBoot",
      source: "BizyDraft",
      phase,
      ts: Date.now(),
      ...extra,
    },
    "*"
  );
}
```

**Step 2: Emit from `init()` before `/api/object_info`**

In `app.registerExtension({ name: "comfy.BizyAir.Socket", ... })`, update `init(app)`:

```js
async init(app) {
  postBootEvent("bridgeInit");

  const originalLoadGraphData = app.loadGraphData;
  app.loadGraphData = async function (...args) {
    const result = await originalLoadGraphData.apply(this, args);
    unpackAllSubgraphsWhenReady();
    return result;
  };
}
```

**Step 3: Keep final readiness in `setup()`**

Keep the existing message in `setup()`:

```js
window.parent.postMessage({ type: "iframeReady" }, "*");
```

Optionally replace it with the same helper for consistency, but keep `type: "iframeReady"` for backward compatibility.

**Step 4: Add console diagnostics**

Add minimal logs:

```js
console.info("[BizyDraft] bridgeInit sent");
console.info("[BizyDraft] iframeReady sent");
```

These should be easy to find in the iframe console during manual testing.

## Task 2: Update BizyHome Host Message Handling

**Files:**

- Modify: `/Users/linjm/Desktop/work/allWork/BizyHome/src/app/pc/comfy-ui/page.tsx`

**Step 1: Split refs**

Keep `iframeReady`, and add:

```ts
const iframeAlive = useRef(false);
```

Reset it when `iframeSrc` changes:

```ts
iframeAlive.current = false;
iframeReady.current = false;
iframeLoaded.current = false;
```

**Step 2: Handle early boot message**

Add this before the existing `iframeReady` branch:

```ts
if (event.data?.type === 'comfyBoot') {
  iframeAlive.current = true;

  if (event.data.phase === 'bridgeInit') {
    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  }

  console.log('[ComfyUI iframe boot]', event.data);
  return;
}
```

Important: return early so this message does not accidentally mark `iframeReady.current = true`.

**Step 3: Keep `iframeReady` as the only workflow trigger**

Existing behavior should stay:

```ts
if (event.data?.type === 'iframeReady') {
  iframeReady.current = true;
  clearIframeSafetyTimers();
  setIframeError(false);
  handleIframeLoad();
  ...
}
```

Do not call `handleIframeLoad()` on `comfyBoot`.

**Step 4: Stop marking readiness on any message**

Current logic marks the iframe ready after any message:

```ts
if (!iframeReady.current) {
  iframeReady.current = true;
  ...
}
```

Replace this with a less overloaded state. Use it only for cookie sync or rename the intent:

```ts
if (!iframeAlive.current) {
  iframeAlive.current = true;
}
```

Cookie sync should not depend on calling the iframe "ready for workflow."

## Task 3: Adjust Timeout Semantics

**Files:**

- Modify: `/Users/linjm/Desktop/work/allWork/BizyHome/src/app/pc/comfy-ui/page.tsx`
- Modify if needed: `/Users/linjm/Desktop/work/allWork/BizyHome/src/app/pc/comfy-ui/ErrorPage.tsx`

**Step 1: Replace 30s error fallback**

Do not set `iframeError=true` at 30 seconds if there is no `iframeReady`.

Recommended behavior:

- If no iframe DOM load and no boot message after `LOAD_TIMEOUT_MS`: show unavailable fallback.
- If DOM loaded or `bridgeInit` was received but no `iframeReady`: show "ComfyUI 初始化超时" instead of "404".

**Step 2: Track timeout reason**

Add state:

```ts
const [iframeErrorReason, setIframeErrorReason] = useState<
  'navigation-timeout' | 'handshake-timeout' | 'workflow-timeout' | null
>(null);
```

Use it to render clearer copy.

**Step 3: Suggested copy**

For handshake timeout:

```text
ComfyUI 已启动但画布桥接未就绪，可能是节点信息或扩展初始化耗时较长。
```

For navigation timeout:

```text
实例地址暂时不可用，请刷新或切换队列。
```

Avoid saying "可能返回 404" unless there is a server-side status probe.

## Task 4: Add Boot Timing Diagnostics

**Files:**

- Modify: `/Users/linjm/Desktop/work/allWork/ComfyUI_frontend_BizyAir/src/components/graph/GraphCanvas.vue`
- Modify: `/Users/linjm/Desktop/work/allWork/ComfyUI_frontend_BizyAir/src/scripts/app.ts`
- Modify: `/Users/linjm/Desktop/work/allWork/ComfyUI/custom_nodes/BizyDraft.disabled/src/bizydraft/static/js/postEvent.js`

**Step 1: Add a lightweight parent-post helper**

Use a safe helper in ComfyUI frontend code:

```ts
function postComfyBoot(phase: string, extra: Record<string, unknown> = {}) {
  if (typeof window === 'undefined' || window.parent === window) return;

  window.parent.postMessage(
    {
      type: 'comfyBoot',
      source: 'ComfyUI',
      phase,
      ts: Date.now(),
      ...extra,
    },
    '*'
  );
}
```

**Step 2: Emit important phases**

Recommended phases:

- `graph-mounted`
- `settings-ready`
- `i18n-ready`
- `app-setup-start`
- `load-extensions-start`
- `load-extensions-end`
- `before-object-info`
- `after-object-info`
- `before-extension-setup`
- `after-extension-setup`
- `bizydraft-bridge-init`
- `iframe-ready-sent`

**Step 3: Include elapsed time**

Record a start timestamp:

```ts
const bootStartedAt = performance.now();
```

Send:

```ts
elapsedMs: Math.round(performance.now() - bootStartedAt)
```

This makes production reports actionable.

## Task 5: Investigate Standalone Iframe Hangs

The early handshake is a fallback and observability improvement. It does not fully explain why opening the iframe URL directly can also hang.

Primary standalone hypotheses:

1. `/api/object_info` is slow, stuck, or returning malformed data.
2. `/api/extensions` is slow or returns an extension that fails during dynamic import.
3. A third-party extension blocks during module evaluation, `init`, `addCustomNodeDefs`, `registerCustomNodes`, or `setup`.
4. `syncWorkflows()` is slow or stuck on `/api/userdata/workflows`.
5. i18n/custom node translation loading is slow or stuck.
6. Direct-open iframe lacks cookies or query params normally set by BizyHome, such as `config_url`, auth-related cookies, or user metadata.
7. Frontend throws before or during `GraphCanvas` setup and leaves the loading overlay visible.
8. Main-thread blocking during node definition translation or node registration causes the page to appear frozen.

**Files to inspect when implementing diagnostics:**

- `/Users/linjm/Desktop/work/allWork/ComfyUI_frontend_BizyAir/src/components/graph/GraphCanvas.vue`
- `/Users/linjm/Desktop/work/allWork/ComfyUI_frontend_BizyAir/src/scripts/app.ts`
- `/Users/linjm/Desktop/work/allWork/ComfyUI_frontend_BizyAir/src/scripts/api.ts`
- `/Users/linjm/Desktop/work/allWork/ComfyUI_frontend_BizyAir/src/services/extensionService.ts`
- `/Users/linjm/Desktop/work/allWork/ComfyUI_frontend_BizyAir/src/platform/workflow/management/stores/workflowStore.ts`
- `/Users/linjm/Desktop/work/allWork/ComfyUI_frontend_BizyAir/src/platform/settings/settingStore.ts`

## Task 6: Add Endpoint-Level Timing Logs

**Files:**

- Modify: `/Users/linjm/Desktop/work/allWork/ComfyUI_frontend_BizyAir/src/scripts/api.ts`

**Step 1: Wrap key startup requests**

Track these endpoints:

- `/api/settings`
- `/api/i18n`
- `/api/extensions`
- `/api/object_info`
- `/api/userdata/workflows`

**Step 2: Log slow requests**

Suggested threshold:

```ts
const STARTUP_SLOW_REQUEST_MS = 5000;
```

Log if exceeded:

```ts
console.warn('[ComfyUI startup slow request]', {
  route,
  elapsedMs,
});
```

**Step 3: Surface to parent when embedded**

When inside iframe:

```ts
postComfyBoot('slow-request', {
  route,
  elapsedMs,
});
```

## Task 7: Add Safe Timeout Around Object Info

**Files:**

- Modify: `/Users/linjm/Desktop/work/allWork/ComfyUI_frontend_BizyAir/src/scripts/api.ts`
- Modify or inspect: `/Users/linjm/Desktop/work/allWork/ComfyUI_frontend_BizyAir/src/scripts/app.ts`

**Step 1: Do not silently hang forever**

`/api/object_info` currently has no explicit frontend timeout. Add a timeout or at least diagnostics.

Example timeout helper:

```ts
async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  label: string
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timeout`)), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
```

**Step 2: Start with warning-only if risk is high**

If failing `/object_info` hard would break too many flows, start with warning-only timing logs and parent diagnostics. Add behavior changes after collecting data.

## Task 8: Validate Direct-Open Differences

**Files:**

- Modify if needed: `/Users/linjm/Desktop/work/allWork/BizyHome/src/app/pc/comfy-ui/page.tsx`
- Modify if needed: `/Users/linjm/Desktop/work/allWork/ComfyUI/custom_nodes/BizyDraft.disabled/src/bizydraft/static/js/postEvent.js`

**Step 1: Compare embedded vs direct cookies**

Check whether direct-open has:

- `config_url`
- `auth_token`
- `user_id`
- `abtest`
- any ComfyUI auth/session keys

**Step 2: Compare URL params**

Embedded iframe currently gets:

- `extv`
- `t`

Direct-open testing should use the exact same iframe URL.

**Step 3: Compare network**

For failed standalone loads, record status and duration for:

- document request
- JS chunks
- `/api/settings`
- `/api/extensions`
- `/api/object_info`
- `/api/userdata/workflows`
- every `/extensions/*.js`

## Task 9: Manual Verification Checklist

**Embedded success path:**

1. Open BizyHome ComfyUI page with a valid draft.
2. Confirm host logs `comfyBoot phase=bridgeInit` before `/api/object_info` finishes.
3. Confirm the 30-second fallback does not show an error after `bridgeInit`.
4. Confirm workflow loads only after `iframeReady`.
5. Confirm `loadWorkflow` still succeeds.

**Embedded slow startup path:**

1. Artificially delay `/api/object_info` by 45 seconds.
2. Confirm host does not show 404-style error at 30 seconds.
3. Confirm host shows loading or "ComfyUI 初始化中".
4. Confirm workflow loads after delayed `iframeReady`.

**Bridge missing path:**

1. Disable or remove BizyDraft extension from `/api/extensions`.
2. Confirm no `bridgeInit` arrives.
3. Confirm host eventually shows a bridge/initialization timeout, not a misleading 404.

**Standalone path:**

1. Open the exact iframe URL directly.
2. Capture console and network.
3. Confirm which phase is last emitted before hang.
4. Confirm whether hang correlates with `/api/object_info`, `/api/extensions`, workflow sync, or a specific extension file.

## Open Questions

- Should `bridgeInit` be emitted only by BizyDraft, or should ComfyUI core also emit generic startup phases?
- What timeout should be used for final `iframeReady`: 80 seconds, 120 seconds, or instance-type dependent?
- Should direct-open ComfyUI require parent-provided cookies, or should it be robust without them?
- Should BizyDraft be forced into an always-enabled extension list to prevent accidental disabling?
- Should `/api/object_info` receive a warning-only timeout first, before adding behavior changes?

## Recommended First Implementation

Start with the lowest-risk sequence:

1. Add `comfyBoot phase=bridgeInit` in BizyDraft `init()`.
2. Update BizyHome to clear only the 30-second fallback on `bridgeInit`.
3. Keep existing `iframeReady` behavior unchanged.
4. Add boot timing diagnostics around `/api/object_info`.
5. Use production observations to decide whether `/object_info` needs timeout handling or backend optimization.

