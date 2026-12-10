# Software Factory — Raspberry Pi 5 infrastructure blueprint

**Version:** 1.0 / research baseline · **Date:** 2026-12-09 · **Audience:** owner + downstream architecture/coding agents · **Status:** proposed implementation plan grounded in interview decisions; not a deployed or hardware-tested system.

## 0. Reading contract and executive decision

This document is the compressed, semantically rich handoff of the 20-question infrastructure interview, including decision rationale and relevant web research. It is not a specification of the factory's internal product-development algorithms. Preserve the owner's settled requirements; challenge implementation hypotheses with evidence. Terms: **LOCKED** = owner decision; **DEFAULT** = recommended implementation, subject to validation; **OPEN** = unresolved design decision; **GATE** = must be demonstrated before autonomous operation; **DEFERRED** = deliberately outside V1. Numerical thresholds are starting hypotheses, not measurements. References `[Sxx]` resolve to primary-source URLs in §12. Prices/quotas are snapshots, not guarantees.

**Recommendation:** Raspberry Pi OS Lite 64-bit (Debian Trixie), wired Ethernet, existing 256 GB microSD, standard Docker Engine/Compose, Tailscale + Serve, trusted host-side TypeScript dispatcher/Hono, independent Herdr TUI servers inside release/milestone containers, independent Claude Code/Codex sessions, GitHub as durable repository/event destination, local SQLite, optional Turso sync after semantics validation, per-project pnpm cache, Doppler Cloud, Pushover, GitHub-hosted CI. Next.js portal on Vercel, browser-to-Pi HTTPS/WSS over tailnet; no public backend or production app hosting. Manual documented provisioning; no Kubernetes/PaaS/IaC framework. Start with one release and one milestone; scale only after resource/security/authentication experiments.

**Three most important corrections to assumptions:** (1) Docker is a trust boundary, not a VM; same-container agents and shared writable caches are mutually trusted and share credentials unless additional enforcement exists. (2) Subscription-only autonomous usage must remain inside each provider's permitted native CLI workflow; technical OAuth success is not a blanket authorization for third-party service/token intermediation. (3) GitHub is not a transactional event database and Turso replication is not necessarily local-first or backup. Use explicit persistence, replay and failure semantics.

## 1. Owner intent, constraints and design history

### 1.1 Product mental model (context, not imposed implementation)

- Single owner, solo developer, personal home infrastructure; automation 75%, interactive remote dev 15%, supporting services 10%. Aspirationally almost zero routine SSH, not zero recovery capability. Mobile-first portal is a control interface, not merely a read-only dashboard. Owner can inspect status, accept decisions, issue actions and receive alerts. Pushover Android already purchased; no need for desktop notifications.
- Ultimate vision: agent understands owner preferences/domain, asks few high-impact questions during initial **One Big Sitting**, then autonomously delivers projects/features from a short natural-language request. Claude/Codex app on phone can conduct the sitting, create/prepare a GitHub repository, import factory skills/knowledge/domain and write specifications. Owner submits repo to factory; dispatcher clones/executes. Factory should abstract technical choices, work intake, organization, planning, decomposition, execution, CI, release, rollback, DevOps/networking. Human input only when ambiguity/risk/blocker exceeds authority; structured decisions through portal; SSH/Herdr attach emergency fallback; browser terminal far-future.
- Request pool contains features, enhancements, bugs, etc. Dispatcher selects items; triage estimates size; release batching obeys size cap (illustration: 10 items score 15, budget 10, defer excess). Whether to use a second triaged pool or state/metadata on one pool is OPEN; prefer status-based queue for simplicity, not a mandated schema. Planning ordinarily autonomous, escalates critical/low-confidence decisions. Composition decomposes release → milestones → tasks with ~3–5 acceptance criteria. Owner's rough estimate: task = 1–2 senior developer days / 1–2 agent hours (not a measured SLA). Exact decomposition timing OPEN. Task types may be contract→tests→implementation; tests→implementation; implementation→tests.
- Manager oversees release (product/project manager concept); team leader owns milestone; engineers execute tasks. ~10 role definitions envisioned; not ten permanently live processes. A release may contain ~3 milestones. Initially one manager, one or up to two concurrent leaders, each with a small number of engineers, globally capped. Typical 1–2 active projects, maximum target 3, not a guarantee of three full hierarchies. Roles may outlive processes; persist state and suspend/resume when appropriate.
- Closed-loop improvement: during release each role reports problems, friction, issues and improvement opportunities into inbox; after release triage and work on improvements. Observability/extensibility are design requirements, not dashboard decoration. Capture actual execution data separately from agent self-reports; learning decisions and preference changes are reviewable, versioned artifacts, not arbitrary self-modification of security policy.
- Golden Path intentionally narrow: TypeScript, Next.js, React, Hono, Node.js, pnpm. Next.js even for static portal (stack consistency > marginal optimization; Vite technically viable but not desired). SQLite/Turso, Postgres/Redis/test DBs as needed. Future: React Native/Expo then desktop Electron or Tauri; no additional language ecosystem planned for ~6 months. No local inference/LLM hosting. Native ARM64; avoid AMD64 emulation; browser/E2E, production builds and mobile/desktop builds remote by default.
- Production deployment external only: Vercel, Netlify, Backblaze B2, Northflank, Neon, Aiven, Turso etc. are examples of desired free-tier providers, not fixed infrastructure dependencies or promises of perpetual free commercial hosting. Check each project's license/terms/quotas. No public consumer application hosted on Pi; frees resources and eliminates public ingress. Factory's own trusted API/services are hosted on Pi.

### 1.2 Decision register (interview answers preserved)

| ID | Settled decision / preference | Rationale / rejected alternative |
|---|---|---|
| Q01 | LOCKED D: autonomous worker dominant, remote dev + personal support secondary | orchestration not NAS/general production host |
| Q02 | LOCKED limited parallelism initially; dynamic later; heavy execution external | desktop queue/manual offload tiring; GitHub Actions primary, paid small allowance possible; seek free alternatives |
| Q03 | LOCKED standard Docker isolation, high agent autonomy within boundary | mature ecosystem + reusable worker images/lifecycle; native sandboxes and Anthropic sandbox-runtime useful fallback/defense in depth; no unrestricted host or microVM-first |
| Q04 | LOCKED existing hardware, €0 incremental spend until results | 8 GB Pi 5, 256 GB microSD, active cooler, Ethernet; verify PSU; SSD/NVMe later |
| Q05 | LOCKED Tailscale + Serve; Vercel Next.js browser→Pi | avoid router changes, public tunnels and server-side connectivity complexity; Pi-hosted same-origin portal fallback; Cloudflare only if necessary |
| Q06 | LOCKED personal Claude and ChatGPT subscriptions only | no per-token billing/API-key fallback; auth/terms/limits are gates |
| Q07 | LOCKED recoverable + simple resilience | GitHub JSONL events intended, SQLite + possible Turso, restart/health/notifications/backup; no HA or strict zero-loss guarantee |
| Q08 | LOCKED minimalist admin + optional lightweight UI tools | Coolify/Dokploy too heavy, no need to duplicate dispatcher; evaluate Beszel/Dozzle/Dockge etc. |
| Q09 | LOCKED manual guide, no IaC | future migration assisted by AI; keep commands/config in version control, no Ansible/Nix obligation |
| Q10 | LOCKED Golden Path + external E2E/builds | predictable ARM64 worker; future mobile/desktop remote |
| Q11 | LOCKED structured portal intervention + SSH fallback | web terminal deferred, maximize automation |
| Q12 | LOCKED Docker-first release/milestone containers, independent sessions, independent repo clones, Herdr for V1; per-project pnpm store | original Herdr-first mapping workspace=manager, tab=team leader, pane=engineer; now container boundary replaces workspace/tab relationship; no native subagents for primary engineering roles; native harness runtime/abstraction and Verdaccio deferred |
| Q13 | LOCKED Doppler Cloud free tier | phone-based credential changes, simple managed API, no self-hosting; Infisical Cloud alternative, SOPS/age local fallback, Vault excessive |
| Q14 | LOCKED Pushover | already owns Android app; simple API and links to portal; Web Push/Telegram/Discord/ntfy/email unnecessary |
| Q15 | LOCKED selective automatic updates | security patches automatically, no auto reboot; controlled Docker/Tailscale and pinned image/harness/Herdr upgrades |
| Q16 | LOCKED resource-aware static caps + admission checks | protect Pi from saturation; dynamic scheduler later |
| Q17 | LOCKED external hosting only for products | Pi resources reserved for factory; free managed tiers preferred |
| Q18 | LOCKED hardware-first OS priority | official support > ecosystem > marginal RAM savings |
| Q19 | LOCKED security baseline + network option B | outbound internet allowed, host/LAN/tailnet/unrelated workloads blocked; future controlled egress proxy possible; no strict domain allowlist in V1 |
| Q20 | LOCKED five deliverables in this handoff | decisions, architecture, installation, validation, operations; compact LLM-readable reasoning, no silent omissions |

## 2. Platform and software decisions

### 2.1 Hardware/OS

Pi 5 BCM2712: quad Cortex-A76, 2.4 GHz, 64-bit ARM, 8 GB owner's SKU. Existing SD described as 256 GB SanDisk Extreme PRO A2/V30, active fan/heatsink case, official-looking Raspberry-branded supply (owner reported 24 W; exact output NOT verified), Ethernet. Pi 5 recommended supply is 5 V/5 A class, official 27 W unit (5.1 V/5 A profile); inspect label and throttling; don't spend unless deficient. Active cooling appropriate but photos cannot establish thermal performance. [S01–S03]

| OS | Decision | Rationale |
|---|---|---|
| Raspberry Pi OS Lite ARM64, current stable Trixie | REQUIRED / DEFAULT | official boot/firmware, hardware utilities/fan support; no GUI; Debian base; Docker Debian ARM64 packages |
| Ubuntu Server LTS ARM64 | fallback | wide ecosystem; consider only if verified hard incompatibility, no reason to switch solely for Docker Sandboxes |
| DietPi | deferred | tuning convenience but extra distribution assumptions; little value vs minimal official OS |
| Debian minimal | deferred | generic clean OS but official Pi integration has priority |
| 32-bit OS, desktop, hypervisor/Kubernetes | reject | compatibility/memory or complexity penalty |

Do not assume 8 GB all available to userspace. Use `MemTotal`/`MemAvailable`, cgroups, real workload metrics. SD capacity fine for MVP but random writes and dependency installs may dominate; A2 rating not endurance guarantee. SSD/NVMe is first future purchase if value demonstrated; UPS next only if outages consequential; cooling only if observed throttling. Avoid blanket noatime/tmpfs/overclock hacks, write caching that compromises durability, excessive swap, and unnecessary GUI. Do not treat 256 GB as actual free space. [S01–S04]

### 2.2 Stack classification and ARM64 matrix

| Component | Placement | V1 status and compatibility |
|---|---|---|
| Docker Engine rootful + Compose v2/Buildx | host | REQUIRED; Debian Trixie arm64 supported; trusted dispatcher only controls daemon [S05] |
| Git, curl, jq, ripgrep, SQLite CLI, diagnostics, SSH, systemd | host | REQUIRED; distro packages; git also worker |
| Node.js | host + worker | REQUIRED; choose pinned supported LTS (24.x as conservative Golden Path default, 26.x also LTS now); validate native modules and Vercel runtime [S06] |
| pnpm | workers, optionally host | REQUIRED; pin exact version matching packageManager/lockfile; per-project store [S07] |
| Herdr **TUI** | each release/milestone worker; optional host CLI for diagnostics | REQUIRED V1; Linux aarch64 binary available, headless server and socket API documented; distinguish new Herdr app/core from original TUI [S08–S10] |
| Claude Code | worker | REQUIRED; Linux ARM64 supported, official binary or pinned npm package [S11] |
| Codex | worker | REQUIRED; Linux aarch64 official release, CLI supports ChatGPT sign-in [S12–S13] |
| Tailscale + Serve | host + owner devices | REQUIRED; Pi OS supported, private HTTPS [S14–S17] |
| Hono/dispatcher | trusted host user | REQUIRED once factory code exists; Node loopback service, no public API; could containerize trusted control plane later but don't mix trust domains |
| SQLite | host | recommended default; no database daemon, single authoritative writer; Turso optional (see §6) |
| PostgreSQL/Redis etc. | dedicated test containers only when project needs | conditional; inspect image manifests for linux/arm64; no always-on Postgres for factory unless justified |
| Doppler | cloud + host CLI/SDK | REQUIRED; config-scoped token, no local secrets server [S18–S20] |
| Pushover | cloud + Android | REQUIRED; API call from trusted dispatcher, no daemon [S21] |
| GitHub Actions | remote | REQUIRED for heavy CI; no self-hosted runner on Pi [S22–S24] |
| Beszel, Dozzle, Dockge | optional trusted admin plane | test one at a time; don't expose socket/GUI to workers; see §9 |
| Coolify/Dokploy, Portainer full management, Kubernetes, Vault | deferred/rejected for V1 | no production self-hosting, duplication and privilege/maintenance overhead |
| Anthropic Sandbox Runtime / native harness sandbox | optional defense in depth/fallback | light, but not primary lifecycle/reproducibility boundary; verify nested namespace/seccomp compatibility; no `--privileged` workaround |
| Docker Sandboxes/microVM | deferred | stronger boundary but KVM/platform/overhead complexity; standard containers sufficient for trusted personal V1, not safe multi-tenant hostile-code execution |
| Verdaccio | deferred | central registry proxy if measured downloads/cache duplication are costly [S25] |

Do not install every optional tool. Verify `docker buildx imagetools inspect IMAGE`, `docker image inspect ...`, `uname -m`, `dpkg --print-architecture`, runtime CLI versions. ARM64 images may still have missing binary dependencies (native npm addons, browser tooling, proprietary tools). Treat compatibility as per image and dependency, not universal.

## 3. Docker-first reference architecture

```mermaid
flowchart TD
  U[Owner phone / laptop / PC] -->|HTTPS download| V[Vercel: Next.js client portal]
  U -->|Tailscale private HTTPS / WSS| T[Tailscale Serve on Pi]
  T -->|127.0.0.1| H[Hono API: identity + commands + events]
  H --> D[Trusted dispatcher: scheduling / state / policy]
  D --> DB[(SQLite / durable outbox)]
  D --> G[GitHub: repos / commits / JSONL / Actions]
  D --> S[Doppler Cloud]
  D --> P[Pushover]
  D -->|Docker control / local Herdr CLI| M[Release container: manager + Herdr]
  D -->|Docker control / local Herdr CLI| A[Milestone A container: leader + independent engineers + Herdr]
  D -->|Docker control / local Herdr CLI| B[Milestone B container: leader + independent engineers + Herdr]
  M -->|scoped request / result protocol| D
  A -->|scoped request / result protocol| D
  B -->|scoped request / result protocol| D
  A -->|per-project trusted cache| C[(pnpm store)]
  B -->|per-project trusted cache| C
  A -->|Git pushes / AI CLI / npm / docs| Internet[Public Internet]
  B --> Internet
  G --> CI[Hosted CI: build / E2E / deployment]
  DB -. optional local-first sync .-> R[Turso]
```

Portal JS executes on owner's device. Vercel never needs tailnet reachability for the chosen architecture. Arrow direction U→V denotes browser fetching static/app shell, not Vercel forwarding factory API traffic. Trusted host/daemon/service accounts vs worker containers vs cloud services are distinct trust boundaries. Public internet allowed for workers, not host/LAN/tailnet/unrelated containers; approved exceptions for dedicated test services. Manager container is less trusted than dispatcher, not a Docker administrator. Worker processes use non-root UID, no daemon socket, no host network, no host root mounts, no privileged mode.

### 3.1 Lifecycle and authority

**Agents decide; dispatcher executes and enforces.** Dispatcher is deterministic trusted application code, not an AI role. Manager chooses work strategy and recommends spawning milestone leads; team leader delegates engineers; dispatcher validates actor/role, release dependency, quotas, image allowlist, network/mount policy, then performs Docker/Herdr operation. Team leader and engineers may collaborate locally but must not be able to create arbitrary host containers. Never concatenate untrusted agent text into shell/Docker arguments; use typed argv, validated IDs, bounded paths/timeouts, no raw command endpoint.

| Logical role | Physical scope | Lifetime / persistence |
|---|---|---|
| Dispatcher | host service (root-equivalent Docker control) | persistent; recover from durable DB/reconciliation |
| Manager | separate release container with Herdr TUI | release; park/resume if idle; independent clone |
| Team leader | milestone container with local Herdr TUI | milestone; independent clone; report to manager |
| Engineer/reviewer | separate Claude/Codex process in separate Herdr pane within milestone container | task/review; may resume explicit native session ID; same container security domain |
| Product deployment | external CI/service | after trusted checks; separate deploy permissions |

**Critical same-container limitation:** Team leader and engineers share process/filesystem/network domain and may see each other's credentials and socket. Do not pass production deploy secrets to manager/leader while engineers can read them. Role-level permission separation requires separate OS identities/containers or a scoped trusted executor, not just prompt instructions. Prefer dispatcher-owned release operations and per-container credentials; enforce role authority at control-plane boundary. A locally callable Herdr socket grants control of every pane of that instance; a malicious worker can spawn extra processes/panes and bypass a logical count if unrestricted. Treat local direct Herdr calls as convenience, not security enforcement. For V1 use a `factory` CLI/request wrapper for tracked spawns; cgroup limits protect host regardless; reconcile actual agent count; if hard per-role quotas needed, remove direct socket access or use a gated local broker / separate containers. No Docker socket or privileged remote shell in worker. [S05,S09,S26]

### 3.2 Repository isolation and branch choreography

Decision: clone independently from GitHub per release/milestone. Do not copy entire manager home, share writable checkout across containers, or use one global mounted git metadata directory. Clones are simple, with predictable trust boundary. Use `git clone --no-checkout ...` and checkout specific known commit/branch; dispatcher records base SHA; `git fetch`/explicit merge or ff-only where appropriate; no unreviewed force pushes. Illustrative branch names `release/<id>`, `milestone/<id>`, `task/<id>`. A release branch integrates milestones only when dependencies/checks met. Parallel milestones can diverge; manager pulls integration state after merge, not arbitrary partial work. Engineers working concurrently in one milestone use separate worktrees from that container's clone (or mutually exclusive task files). A worktree shares Git metadata; not a security boundary. Do not blindly `git pull` over dirty state. Persist task checkpoints/commits/pushes before disposal; don't claim lost uncommitted changes recover automatically. `git clone --reference-if-able`/local mirror is future optimization only if measured; avoid fragile alternate object references or cross-project credential leaks. GitHub is durable code source, not a transactional database.

Physical design: clone into **container writable layer** for simplest PoC (lost on deletion); recommended MVP mount a **dedicated per-release or per-milestone data directory** from `/srv/factory/runs/<validated-id>/workspace` into `/workspace` so a crash/OOM does not erase in-flight code and reports. Independent copies still satisfy owner's proposed B-like disposable milestone design. This is a DEFAULT improvement, not owner mandate. Delete workspace only after verified push/checkpoint and retention interval. Dedicated volume per run is equivalent if preferred. No shared writable repository between milestones. Cache is separate. Workspace disk usage is bounded and labeled; archive only required artifacts.

### 3.3 Host-side directory and state ownership

```text
/srv/factory/                    # owner factory:factory; not agent-readable wholesale
  app/                          # trusted dispatcher + Hono code, versioned
  state/factory.db              # authoritative local scheduler/metadata
  state/outbox/                 # durable export queue (if files used)
  runs/<release-or-milestone-id>/
    workspace/                  # isolated independent clone + worktrees
    exchange/                   # scoped request/report mailbox; untrusted content
    sessions/                   # optional native transcript/state, sensitive
  caches/pnpm/<project-id>/      # only mutually trusted project workers
  backups/                      # consistent DB snapshots; staging only
  ops/                          # documented configs, pin manifests, not secrets
/etc/factory/                   # root-protected service config/bootstrap token
```

UID/mount plan: host trusted service account `factory`; worker UID 1000 (`node`) or dedicated numeric UID. Create each run/cache directory with correct ownership only, no `chmod 777`. Host `factory` must access necessary artifacts through controlled group/ACL or owner-managed `install -d`, not by mounting trusted state. Rootful Docker daemon can create/assign volumes; user in docker group is root-equivalent. Avoid relying on file permissions to contain someone with Docker control. Worker cannot mount arbitrary host path. Validate realpath, no symlink traversal from untrusted exchange; host should not execute scripts or import modules found in worker output. Copy validated regular files, bounded size; parse JSON, do not evaluate it.

### 3.4 Herdr cross-container implementation (verified interfaces, untested composition)

Herdr TUI provides a supervised `herdr server` mode, Unix socket API, CLI and agent detection, prompts, reads, waits, events. `HERDR_SOCKET_PATH` identifies socket; `HERDR_PANE_ID` etc. injected in panes. Linux aarch64 binary supported. Headless dimensions configurable. [S08–S10]

- **Chosen control path:** per-container server; trusted host dispatcher executes `docker exec <known-container-id> herdr ...` as same UID/config as server, or talks to a dedicated per-container control socket accessible only to host dispatcher (not other workers). Socket sharing across containers is technically possible but would grant broad control and weaken separation; no common socket directory, no SSH daemon per container, no raw TCP exposure. Manager sends a request to dispatcher instead of addressing another container directly. Do not conflate logical workspace/tab layout with physical Docker boundary.
- `herdr server` is the documented server command. Make it container main process under `--init` (or supervised entrypoint) and test lifetime/termination. `herdr workspace create --cwd /workspace --label milestone-1`, `herdr pane list`, `herdr pane split <pane-id> --direction right --cwd /workspace/<worktree>`, `herdr agent start engineer-1 --kind claude --pane <pane-id>`, `herdr agent prompt`, `herdr agent get/list/read/wait`, `herdr api snapshot` are documented primitives; see selected version CLI docs for flags/JSON. Start requires existing idle shell pane. Capture actual returned IDs, not inferred order. Use Codex via `--kind codex`. `docker exec -it <container> herdr` emergency attach from host; test attach/detach across headless server. A blocked status is not a successful completion; a terminal idle state is not task acceptance. Herdr wait events are pane/occupant scoped, not guaranteed per-turn correlation. Handle stale IDs, server restart, exit/timeout, unknown/blocked, usage-limit text, and explicit task result artifacts. Use official integrations for session detection, check integration install and manifest updates; freeze update sources when possible or record manifest version separately.
- **Cross-container message protocol:** recommended small typed mailbox or local broker, not general shell. Minimum event/request schema `{schemaVersion, requestId, actorRunId, actorRole, type, target, payload, createdAt, correlationId}`. Actor identity derives from trusted container binding/channel, not self-asserted JSON. `spawnMilestone`, `spawnEngineer`, `sendPrompt`, `reportResult`, `requestDecision`, `requestCI`, `reportFriction`, `cancel` allowlisted; dispatcher validates authority, dependency, budget, idempotency, and target. File outbox per container (host polls, atomic temp→rename, bounded size) avoids opening host network; alternatively a scoped authenticated Unix socket or dedicated isolated API exception. Never expose a general Docker or shell API. Same-container role trust remains explicit. Reports contain artifact refs/SHAs, not raw credentials. Use durable request/response ack and retries; manager refreshes after milestone integration. If agent asks for task beyond policy, escalate instead of inventing authority.
- Herdr is initial runtime/reference oracle, not architecture identity. Native Claude `claude -p ... --output-format stream-json` and Codex `codex exec --json ...`, plus native SDK/app-server where permitted, are future alternatives; provider differences in resume/approval/events and subscription terms must be tested. Do not build generic runtime now just because it seems elegant. Later extract minimal `spawn/prompt/status/read/wait/stop/resume` adapter from observed contracts; use Herdr tests as reference and compare capabilities. [S09–S13]

### 3.5 Resource scheduling (owner Q16 B)

Observation from owner's other environment: ~150–200 MB per Herdr/Claude agent, not measured here; five ~0.75–1.0 GB, ten ~1.5–2.0 GB before Node child tools, filesystem cache, manager/dispatcher and Docker. Agent RSS may vary drastically with model/session/context/child processes; shared pages distort sums, cgroup total includes cache. Bottlenecks likely subscription quota, microSD IOPS, pnpm extraction/native builds, CPU, peak RAM rather than remote inference. No numerical capacity promise.

| Initial hypothesis | Value / reason |
|---|---|
| reserve | >=1.5 GiB available for host/control/peak margin; measure actual |
| manager cap | 768 MiB–1 GiB, 0.5–1 CPU; no builds |
| milestone cap | 2 GiB initially, 1.5–2 CPU, 256 PIDs; adjust after profiling |
| live policy | 1 release + 1 milestone + 1–2 engineers to start; then 2 milestones if stable; 3 projects max owner goal, not simultaneous full teams |
| worker count | dispatcher tracks every actual agent including managers/leads; begin ~4–5 total; increase only by test; local direct spawn can violate logical quota, cgroup is hard fallback |
| admission | require MemAvailable above reserve + estimated incremental need, no sustained PSI/OOM, sufficient disk/inodes, temperature/power healthy, provider quota available; never sum max caps > safe budget without explicit policy |
| disk | warn at <20% free, stop new workloads <10% or <10 GiB whichever stricter; check Docker root partition/inodes; thresholds adjustable |
| thermal | warn ~75°C sustained; pause admissions near 80°C or throttling/undervoltage; not a hardware safety certification [S03] |
| queue | backpressure instead of rejecting jobs, FIFO with dependency/priority checks, jittered retries, per-provider rate-limits, per-project cap, no duplicate spawn |

`docker stats --no-stream`, cgroup memory.current/memory.events, `free -h`, `/proc/pressure/{memory,cpu,io}`, `df -h`, `df -i`, `vcgencmd measure_temp`, `vcgencmd get_throttled`. Limits via `--memory`, `--memory-swap`, `--cpus`, `--pids-limit`, no OOM killer disable; record OOMKilled status; no unlimited host swap. Admission prevents overload, Docker prevents a single container starving machine (not all forms of I/O/CPU contention). Heavy tasks queued for CI. Idle manager may exit/suspend and resume from explicit context; not assume live PTY survives reboot.

## 4. Private networking, identity and threat model

### 4.1 Chosen portal topology

Tailscale is a routed encrypted mesh (not Ethernet LAN), direct WireGuard when possible, encrypted relay when needed. Install on Pi + each owner device; no router forwarding, public IP, exit node, subnet routing or Funnel. Personal plan verified allows six free users; pricing/eligibility subject to terms (personal noncommercial; revisit if factory becomes business infrastructure). MagicDNS + Tailscale Serve HTTPS. [S14–S17]

1. Vercel hosts Next.js static export/client components (ordinary client-rendered shell also fine); frontend loads over HTTPS. Public JS/API URL is not secret. Only browser makes requests to `https://factory.<tailnet>.ts.net` (configured actual URL). No Server Actions, SSR factory fetches, Vercel Functions forwarding private API, hard-coded API tokens, or `NEXT_PUBLIC_*` secrets. Use browser `fetch` REST, WSS/SSE events with reconnect/backoff and event cursor. No always-on mobile background socket; Pushover covers notifications.
2. Hono binds `127.0.0.1:3000` only, Serve proxies locally (not Funnel). Identity headers inserted by Serve, incoming same-name headers stripped; verify `Tailscale-User-Login` equals actual owner identity (tagged source devices may not supply user identity; test). Trusted local callers could forge headers if direct loopback access; workers blocked from host, no untrusted local user; if trust model changes add authenticated proxy-to-app or app-layer credentials. [S16]
3. Tailnet Grants permit only owner devices/user to factory ports 22 and 443 (and optional explicitly chosen admin ports). Remove broad default allow policy; don't accidentally lock out current SSH; use tests. Serve TLS hostname publicly visible in certificate transparency; use non-sensitive name. Tailnet ACL is not a substitute for application authorization. Do not trust `Origin` as identity; enforce it in addition to proxy identity. Allowlist exact production origin (`https://<portal>.vercel.app` or custom domain), no wildcard preview domains, reject missing/mismatched Origin on mutating browser commands and WS handshake (separate authenticated CLI path if needed). CORS preflight OPTIONS returns only allowed origins/methods/headers; apply middleware before auth if needed; actual request always authorized. Restrict command schemas, rate limit, idempotency, request size, CSRF protections, no `GET` mutations; record decisions. CSP on Vercel `connect-src` to exact API/WSS; lock deployment account MFA; compromised public frontend can act as owner, so protect build pipeline/domain. [S16–S17]
4. Local Network Access browser permission (Chrome 142+; newer granular permissions/WebSocket behavior) may prompt/block depending on IP classification (Tailscale CGNAT 100.64/10 is not standard RFC1918), DNS, OS and browser version. Do not assert all browsers work or need permission. Test actual Android Chrome, desktop and laptop, including mobile data, DNS and VPN. HTTPS/WSS not mixed content; CORS still applies. [S27]
5. Fallback order: if browser-to-tailnet cross-origin is unreliable, host static Next export on Pi behind same-origin reverse proxy + Serve; Vercel fallback is public authenticated tunnel ONLY if necessary. Tailscale Funnel exposes public endpoint, beta/limits/auth concerns; Cloudflare Tunnel + Access can authenticate browser/services, no router ports, named tunnel generally needs own domain. ngrok free more limited; zrok alternative; temporary tunnels unsuitable for stable production. No extra tunnel now. A cloud queue could technically support bidirectional commands/status but was rejected by owner as unnecessary intermediary; not inherently read-only. [S28]

### 4.2 Security baseline (all nine owner-approved)

| Control | Implementation intent |
|---|---|
| SSH key only | admin Ed25519 keys, verify second connection before disabling password/kbd-interactive; no shared keys with workers |
| No remote root login | `PermitRootLogin no`; normal admin + sudo |
| Tailnet grants | owner→factory only, least privilege; MFA on identity provider; key expiry plan |
| Host firewall | no WAN/router forwards; allow management via tailnet (temporary trusted LAN recovery optional); deny unintended input and Docker published ports |
| Dedicated service user | dispatcher user separate admin; Docker group is root-equivalent, protect code/dependencies, no untrusted code on host |
| Docker network isolation | outbound public Internet only, isolate each scope, drop host/LAN/tailnet/unrelated network including IPv6; verify not Docker defaults |
| Security updates | unattended OS security updates, no auto reboot, manual controlled runtime upgrades |
| Scoped credentials | no global Doppler token/production secrets in worker; minimal repo scope; native subscription tokens sensitive |
| Log rotation | Docker local driver, journald cap, bounded app logs; redact secrets; retention policy |

Threats: prompt injection via docs/repo/package/test; malicious npm scripts; agent error; secrets exfiltration; compromised Vercel frontend/CI; Docker escape; physical SD theft; quota/DoS; credential refresh races. V1 allows public outbound so secrets accessible to worker can be exfiltrated; no sandbox can make arbitrary code plus visible secret safe. Containers share kernel; use nonroot, default seccomp/AppArmor if available, `cap-drop=ALL`, `no-new-privileges`, no devices/privileged/host PID/IPC/network or untrusted mounts, read-only rootfs later if harness works. Keep worker images/host patched. Limit tokens, use trusted dispatcher for privileged deployments. Not hostile multi-tenant sandbox. Future model-mediated egress approval may suggest policy changes but deterministic policy/owner controls enforcement; no agent self-whitelisting without bounded authorization. [S05,S26]

## 5. Dependency and remote compute strategy

### 5.1 pnpm cache (chosen per project)

Persistent host directory/volume `/srv/factory/caches/pnpm/<project-id>` mounted `/pnpm/store`; `pnpm install --frozen-lockfile --store-dir /pnpm/store --prefer-offline` for repeat installs; intentional lockfile updates use ordinary install, commit resulting lock. `--prefer-offline` allows misses; `--offline` only when intentionally prewarmed. Separate node_modules per checkout/worktree; do not share raw node_modules across unrelated tasks. Cross filesystem hardlink/reflink may fail; pnpm copies/extracts, so warm cache saves network but not all I/O/CPU. Pin pnpm and Node versions per project, keep native side-effect caches compatible (architecture/ABI). Benchmark warm vs cold. [S07]

Security: official pnpm docs state store belongs to trust domain; writable store attacker can alter package and verification metadata. Per-project sharing is owner choice **only if milestones of same project mutually trusted**. Different projects never share writable cache; if milestone boundaries intended to stop malicious cross-milestone contamination, use per-milestone caches or trusted read-only seeded cache (version-specific frozen store, test) or Verdaccio. Do not share worker cache with host dispatcher, release/deployment builds or CI privileged workflow. Clean/prune cache only when no users; avoid aggressive pruning that redownloads everything. BuildKit cache mount is image-build-only, separate from runtime cache; scope to trust domain. Verdaccio caches npm tarballs via local proxy, preserving separate writable stores; extra service and firewall exception, defer until measured. [S07,S25]

### 5.2 CI externalization and cost (updated Dec 2026)

GitHub-hosted standard runners for public repos free; private repo compute included by dollar credit now, Free $12/month, Pro $18/month; example Linux baseline $0.006/min => ~2,000 vs ~3,000 equivalent minutes; arm64 2-core rate $0.005/min => ~2,400 vs ~3,600 if all usage at that rate. Storage 500 MB Free/1 GB Pro; cache separately limited. Verify actual account, SKU and VAT/Pro subscription price before upgrade. Pro's incremental compute value ~$6 at baseline, not unlimited; don't purchase until cost comparison. Configure hard spending budget / stop on limit; no surprise charges. [S22–S24]

| CI option | Current published basis | Decision |
|---|---|---|
| GitHub Actions | $12/$18 monthly included private compute; public standard runners free | primary: already repos, APIs, artifacts/checks; x64 or arm64 appropriate |
| CircleCI Free | 30,000 credits/month, 5 active users; minutes depend on executor and credit rate | credible overflow candidate; calculate workload-specific rates, integration/setup and secret exposure; not directly comparable minute-for-minute [S29] |
| GitLab Free | 400 compute minutes/month, shared namespace | not better for GitHub-first factory generally; extra repo/CI integration [S30] |
| Desktop runner | no hosted bill but manual/on-demand power/availability | owner explicitly rejected as routine dependency |
| Other free build providers | project hosting build pipelines/Expo EAS or specialized providers | future case-by-case; free-tier terms and deployment platform constraints, no guarantee of better quota |

Local Git, installs, lint, typecheck, small tests; defer heavy Next builds, bundling, Playwright/browser E2E, integration matrices, mobile Android/iOS builds (iOS requires macOS runner), desktop multi-platform and native toolchains. Some heavy unit tests also CI. Dispatcher requests workflow with explicit ref/SHA and correlation, polls/receives status via GitHub API (outbound polling avoids public webhook endpoint), retrieves bounded artifacts/logs, records conclusion, retries idempotently; queued workflow is not success. Cache `pnpm` by lockfile, OS/arch; cancel superseded runs; paths filters; retention days; workflow-level concurrency. Untrusted PR/workflow/code can exfiltrate secrets; CI tests use read-only `GITHUB_TOKEN` and no production secrets, pin actions by full SHA, avoid privileged `pull_request_target` checkout of untrusted code; separate trusted deployment workflow/branch protection and secrets. Never rely on Pi ARM64 test success for target x64 production; CI validates target architecture. [S31]

## 6. Persistence, credentials and observability contracts

### 6.1 Event journal and SQLite/Turso

Owner intends single-line JSON/JSONL GitHub event storage plus SQLite for artifacts/state, potentially Turso. Recommendation: local SQLite is authoritative scheduler/state/outbox in V1; export sanitized append-only JSONL batches to private GitHub repository. Don't commit each agent output line or treat Git as lock/queue; one exporter writer, unique IDs, monotonic local sequence, commit/push retries, conflicts handled; shard by date/project/release to avoid giant files, bounded retention, no credentials/prompts containing secrets. A Git commit is durable only after successful push. Local transaction atomically changes state + enqueues event; exporter marks acknowledged after remote commit; if crash between push and ack dedupe by event ID. Avoid remote Git write blocking local scheduling; if remote unavailable retain bounded outbox and notify. Explicit policy if disk full. GitHub repo does not guarantee immutable audit against writer compromise; use branch protection where plan supports, external backups. Artifacts large/binary external storage, DB stores references/hash/metadata. SQLite WAL, busy timeout, short transactions, one logical writer; no database file over network or mount into worker. SQLite `.backup`/online backup API for consistent snapshots (do not copy live DB file without WAL). [S32]

Turso docs distinguish Embedded Replicas (cloud-primary writes by default, local read replica) from newer Turso Sync (local-first explicit push/pull). Do not assume arbitrary SQLite file can upload/sync simply. If offline local-first needed, evaluate current Turso Sync engine/Node ARM64 support and migrations, conflict behavior, recovery, plan and auth; keep standard SQLite initially if integration uncertain. Replication propagates accidental deletes, not independent backup. [S33]

Suggested event contract (not factory business schema): `eventId, schemaVersion, timestampUtc, sequence, projectId, releaseId, milestoneId, taskId, runId, actor, eventType, correlationId, causationId, imageDigest, harnessVersion, outcome, payloadRef`. Record authoritative dispatcher lifecycle, queue timestamps, start/stop/exit/OOM, attempts, provider quota/auth errors, CI refs/check outcomes, commit refs, decision requests/resolution; agent reports separate `friction`/`improvement` events with provenance. Redact secrets and minimize raw conversation logging. Structured result includes acceptance evidence, artifact/commit IDs, outstanding risks. Only validated completion advances state. For retries/reboots use durable state machine with leases/heartbeats, idempotency keys, no assumption `restart` = continue. GitHub replay cannot reconstruct transient dirty work; local run snapshots/checkpoints optional.

### 6.2 Subscription-only authentication: critical go/no-go

**No paid inference API keys.** Claude Code and Codex installed unmodified; owner signs into each personal subscription using official flow. Do not insert `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, alternate gateways, billing fallback or provider credentials accidentally via inherited environment. Detect plan usage/rate-limit, expiry, blocked approvals; persist progress, pause queue for affected provider, notify if action needed; no account rotation or quota bypass. Provider terms/feature restrictions are a separate constraint from technical installation.

Claude official docs support ARM64 and `claude setup-token` for headless scripts/CI for eligible paid subscription; `CLAUDE_CODE_OAUTH_TOKEN` documented, limited features. Legal docs restrict third-party collection/storage/intermediation of Claude subscription credentials, reselling or providing login to other users; explicitly permit users signing into unmodified CLI with own subscription in hosted environments. Personal local CLI use differs from building a service offering model access. **Use native owner `/login` first; do not extract/intercept/collect session tokens into a custom service or put Claude OAuth in Doppler by default.** If long-lived token is genuinely necessary, confirm exact personal unattended use is permitted, then follow provider's own documented flow. If ambiguity remains, contact provider and keep interactive native sessions rather than route requests through unauthorized proxy. [S11,S34]

Codex headless login: official `codex login --device-auth` beta (enable in ChatGPT security settings), or official localhost port-forward/copy auth cache fallback for owner. Official docs describe cached `~/.codex/auth.json` and refresh persistence; recommended API keys for generic automation, which owner excludes. Do not assume indefinitely unattended refresh or unlimited concurrent logins; test actual personal plan. Keep `auth.json` password-equivalent, never commit, paste in logs or store in image. [S12,S13]

**Design candidate:** dedicated per-run/provider auth home/volume or persistent per-provider execution slot, only minimum native state and session dirs mounted; run CLI login interactively inside controlled container with device/browser flow. Do not blindly mount same writable `~/.codex` or `~/.claude` across multiple simultaneous containers (refresh-token race, cross-project transcript and credential leakage). Separate slot credentials/homes by trust domain; prove two simultaneous sessions and token renewal/restart. Manager/team leader may use same container provider state as engineers (explicitly same trust domain). Do not share global host home or provider auth between unrelated projects. Capture native session ID and checkpoint via official resume options; keep sensitive transcripts out of Git/Doppler/telemetry unless explicitly authorized. If per-run login friction excessive or multiple refresh failure, prefer stable authenticated slot reused serially with clean workspace and no cross-project session history; evaluate exact CLI documented support. If compliant subscription-only multi-container login cannot be made reliable, V1 gate fails; reduce concurrency/retain manually authenticated long-lived slot, or revisit architecture with owner; don't silently change billing model.

### 6.3 Doppler, deployment secrets and phone rotation

Doppler Cloud Developer: official limits 10 projects, 4 envs/project, 3 users free (verify current service-token quotas). Infisical cloud flexible/open source but self-hosting irrelevant; Doppler wins simplicity. No Vault. [S18–S20]

Create `factory` project, separate configs e.g. control and notification/deploy per trust needs (within free limits); config-scoped read-only service token on host only. Avoid personal/CLI token in service. Root-protected bootstrap file or systemd credentials (`LoadCredential=`), read by trusted dispatcher. Retrieve at spawn/on auth error from API/CLI, use exact allowlist of keys, not wholesale config. Existing process env does not update when secret changed; restart affected worker or fetch anew on retry, not entire dispatcher. Doppler CLI encrypted fallback can return stale previously fetched values even after token revoked; distinguish fresh vs fallback, avoid stale secrets on auth errors, protect/cache/delete per policy. Never print secrets in shell command line/CI logs; avoid command arguments with values; Docker env values visible to daemon/admin and worker, treat as exposed to code in same trust scope. No Doppler token in worker. GitHub credentials use fine-grained repo-scoped PAT or GitHub App installation token (future lower lifetime), no blanket personal PAT; restrict actions/deployment separate scopes, branch policies as supported. Avoid persistence in remote URLs or `.git/config`/credential store; dispatcher-managed clone/push or ephemeral scoped helper, redact errors. Cloud deployment credentials only trusted deployment executor/CI, not engineers. Pushover tokens dispatcher only. Native OAuth remains distinct (§6.2).

Phone workflow: alert expired GitHub credential → owner uses GitHub web UI to mint replacement (mobile app may not expose PAT settings) → Doppler web update → dispatcher refresh + retry idempotently; if provider requires manual OAuth, portal tells owner how to reauthenticate. Account MFA, recovery codes offline. Never send tokens over Pushover. If Doppler unavailable, pause affected spawns or use explicitly allowed safe last-known config; never switch to metered AI.

### 6.4 Notifications and continuous improvement

Pushover HTTP POST `https://api.pushover.net/1/messages.json`; `token`, `user`, `message`, optional title/url. Free sending quota account-level since May 2026; inspect returned `X-Limit-*`, don't assume per-app allowance. [S21] Info release completion; warning CI/auth/quota/disk; critical human decision/unrecoverable error. Deduplicate by incident id, suppress repeated quota alerts, escalate if prolonged, avoid notifying every task. Link portal page with ID not secrets. Owner phone is primary. Pi outage cannot send its own notifications; optional external heartbeat check (privacy-preserving outbound monitor) later if important; local monitoring cannot detect own total outage remotely.

Capture host metrics (CPU, RSS/cgroup, I/O, temperature, throttled flags, disk/inodes, restart counts), task duration, retry/queue delays, auth/CI failure reasons, image/harness versions, agent status transitions and structured friction reports. Route metrics and agent reports into separate streams; batch export and retention. After release triage inbox, prioritize actual friction, test changes and record rationale. Avoid storing all terminal output indefinitely; bounded scrollback/transcripts may contain secrets. Trust agent reports as claims, verify checks independently.

## 7. Manual installation runbook (deliverable 3)

Commands below are for a fresh Raspberry Pi OS Lite 64-bit installation. They have been checked for consistency against documentation but not executed on owner's Pi. `ADMIN`, owner email, interface/subnet, image tags/digests, repo names and service paths must be adapted. Do not copy placeholders as literal production settings. Do not apply firewall changes over the sole SSH session without recovery access. Start without production credentials. Where a step depends on factory code, it is explicitly a scaffold, not pre-existing software.

### 7.1 Flash and first boot

1. Back up old microSD data: Imager erases selected drive. Download official [Raspberry Pi Imager](https://www.raspberrypi.com/software/) on PC. Select Pi 5 → Raspberry Pi OS (other) → Raspberry Pi OS Lite (64-bit), current stable Trixie → verify correct 256 GB SD.
2. In customization: hostname `factory-pi` (avoid sensitive hostname), non-root admin username, strong unique local password for console recovery, timezone Europe/Athens, locale as desired, SSH enabled **public key authentication**. On PC generate a dedicated key if needed (`ssh-keygen -t ed25519 -a 64 -f ~/.ssh/factory_pi`); import `.pub`, never private key. No Wi-Fi credentials needed. Write/verify; insert SD; attach Ethernet, cooling and PSU, boot.
3. Find Pi via router DHCP leases or `factory-pi.local` (mDNS availability varies); no static IP required for tailnet. SSH `ssh -i ~/.ssh/factory_pi ADMIN@factory-pi.local`. Verify first-use host key by local console if feasible; don't disable known-host checking. Reserve DHCP address optionally for emergency LAN access.

```bash
cat /etc/os-release
uname -m                    # aarch64
dpkg --print-architecture   # arm64
nproc                       # 4
free -h
lsblk -o NAME,SIZE,FSTYPE,MOUNTPOINTS
df -hT
ip -br addr
vcgencmd measure_temp
vcgencmd get_throttled
sudo apt update && sudo apt full-upgrade -y
sudo apt install -y ca-certificates curl git jq ripgrep unzip xz-utils \
  sqlite3 openssh-server unattended-upgrades iptables stress-ng sysstat fio time acl
sudo reboot
```

Reconnect; note hardware/power flags. Verify PSU label 5.1V/5A (official recommendation), fan behavior and absence of undervoltage. Don't overwrite a working boot config for speculative tuning. [S01–S04]

### 7.2 Tailscale + SSH

Official install supports Raspberry Pi OS. Download script, inspect before execution (or use distro-specific signed repo instructions). [S14]

```bash
curl -fsSL https://tailscale.com/install.sh -o /tmp/install-tailscale.sh
less /tmp/install-tailscale.sh
sh /tmp/install-tailscale.sh
sudo tailscale up
sudo systemctl enable --now tailscaled
tailscale status
tailscale ip -4
```

Authenticate URL with owner account. Install Tailscale Android/PC/laptop, sign in, confirm `tailscale ping factory-pi` and new SSH session using tailnet name/IP. No need for Tailscale SSH feature if using OpenSSH keys. Enable MagicDNS and HTTPS in admin console (certificate names publicly logged); label server/tag appropriately; plan auth expiry (tagged unattended server or deliberate key expiry setting, not broadly disabled for clients). Verify grants before deleting old default. Example **policy fragment**, not drop-in full tailnet config; merge into existing policy after replacing identity and confirm no permissive grants/ACL overlap:

```jsonc
{
  "tagOwners": { "tag:factory": ["OWNER_EMAIL"] },
  "grants": [
    { "src": ["OWNER_EMAIL"], "dst": ["tag:factory"], "ip": ["tcp:22", "tcp:443"] }
  ]
}
```

Apply tag using admin console or authorized `tailscale up --advertise-tags=tag:factory` per official docs; do not tag owner devices unnecessarily (Serve user identity behavior). Test on all intended owner devices and a deliberately unauthorized identity/device if available. No Funnel, subnet route or exit node. [S15–S17]

SSH hardening, keep old connection and a console fallback; distro config snippets precedence matters. Choose a lexically early drop-in; validate effective settings.

```bash
sudo tee /etc/ssh/sshd_config.d/00-factory.conf >/dev/null <<'CONF'
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
CONF
sudo sshd -t
sudo sshd -T | grep -E 'permitrootlogin|passwordauthentication|kbdinteractiveauthentication|pubkeyauthentication'
sudo systemctl reload ssh
```

From a second terminal connect via key. Only then close original. Keep admin user for maintenance, no SSH server in workers, no remote root. For LAN restrictions see firewall §7.5. If `Match` rules exist inspect `sshd -T -C ...` as relevant.

### 7.3 Docker Engine (NOT Desktop; use Debian ARM64 repo)

Official Docker explicitly directs 64-bit Raspberry Pi OS to Debian arm64 packages. Ensure `/etc/os-release` codename is `trixie`; if OS changes adapt. Remove conflicting distro docker/containerd packages only if installed and after checking no data dependency. [S05]

```bash
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/debian/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
sudo tee /etc/apt/sources.list.d/docker.sources >/dev/null <<'CONF'
Types: deb
URIs: https://download.docker.com/linux/debian
Suites: trixie
Components: stable
Architectures: arm64
Signed-By: /etc/apt/keyrings/docker.asc
CONF
sudo apt update
apt-cache policy docker-ce
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker containerd
sudo docker version
sudo docker compose version
sudo docker run --rm hello-world
sudo docker info --format '{{json .SecurityOptions}}'
```

Docker logs: inspect existing config and merge (don't overwrite custom settings). For a clean daemon, `/etc/docker/daemon.json`:

```json
{
  "log-driver": "local",
  "log-opts": { "max-size": "10m", "max-file": "3" }
}
```

`sudo dockerd --validate --config-file=/etc/docker/daemon.json`, restart when idle, verify `sudo docker info --format '{{.LoggingDriver}}'`. New containers inherit config, old containers need recreation. Local driver rotates/compresses logs. Docker v29+ may store image snapshots under `/var/lib/containerd` as well as `/var/lib/docker`; monitor both, don't manually delete. No broad prune on live runs. [S35]

Trusted dispatcher identity:

```bash
sudo adduser --system --group --home /srv/factory --shell /usr/sbin/nologin factory
sudo usermod -aG docker factory
sudo install -d -m 0750 -o factory -g factory \
  /srv/factory/app /srv/factory/state /srv/factory/runs \
  /srv/factory/caches/pnpm /srv/factory/backups /srv/factory/ops
sudo install -d -m 0700 /etc/factory
sudo -u factory -H docker ps
```

Do not add workers or routine human user to Docker group; admin can use sudo. `factory` Docker access is root-equivalent, so service code and dependencies must be reviewed/trusted. Rootless Docker/userns-remap could reduce daemon privilege but change networking/cgroup/bind-mount assumptions; defer until concrete need. [S26]

### 7.4 Host Node, Doppler, optional development tools

Node 24 LTS default (24.23.0 was published Nov 30 2026; check newer patched version before install; 26 LTS available). Do not rely on outdated distro Node or interactive shell-only nvm for service. Use pinned official Linux arm64 binary and verify signed checksums from [Node releases](https://nodejs.org/en/download) (verify signatures using official release keys for higher assurance). Example versioned install after choosing exact version:

```bash
NODE_VERSION=v24.23.0  # example, check current patched 24.x
cd /tmp
curl -fSLO "https://nodejs.org/dist/${NODE_VERSION}/node-${NODE_VERSION}-linux-arm64.tar.xz"
curl -fSLO "https://nodejs.org/dist/${NODE_VERSION}/SHASUMS256.txt"
grep " node-${NODE_VERSION}-linux-arm64.tar.xz$" SHASUMS256.txt | sha256sum -c -
sudo tar -xJf "node-${NODE_VERSION}-linux-arm64.tar.xz" -C /opt
sudo ln -sfn "/opt/node-${NODE_VERSION}-linux-arm64" /opt/node-factory
/opt/node-factory/bin/node --version
```

Version/digest recorded in private ops repo. Prefer same Node major as Golden Path and CI. If project needs pnpm on host for trusted app build, install pinned pnpm under dedicated prefix or deploy built app artifact from CI; no project-controlled npm installs on trusted host. Worker pin independent. [S06]

Install Doppler CLI from official [CLI install instructions](https://docs.doppler.com/docs/cli), Debian package repository/signing steps (verify arm64 availability); if CLI unsuitable use official API over HTTPS from host. Create account/project/config(s) and read-only service token, copy once to root-protected `/etc/factory/doppler-token` with `sudoedit` (do not enter token in shell history), `sudo chmod 0600 /etc/factory/doppler-token`. Service uses systemd credential file; no plaintext in Git. Smoke test under trusted service context with a harmless test config, never print real credentials. Verify refresh and revoked token behavior. [S18–S20]

Register Pushover app and user key in Doppler; test a single message from trusted app (no tokens in command line or screenshots). Verify Android notification delivery and portal link. [S21]

### 7.5 Worker network isolation — deploy and test before real agents

**Design target, not a fully certified firewall policy.** Docker's default bridge NAT allows egress including LAN, and published ports bypass ordinary UFW controls. Use the default iptables backend (check `iptables --version`, `sudo iptables -S DOCKER-USER`; do not switch daemon to nftables backend and expect same chain). Use Docker's `DOCKER-USER` for forwarded worker traffic, **INPUT** separately for worker→host traffic. Don't disable Docker's own firewall or flush all chains; Tailscale also installs rules. Worker bridges must use a deterministic name prefix (Linux interface name <=15 chars); reserve `fwk-` exclusively for factory worker scope. No `--network host`, no port publishes, no external bridge attachment, no worker IPv6 by default. Allow same-scope test DB only by explicit same-interface rule; no cross-bridge exceptions by default. Dedicated test DB is in same trust scope and no production data. [S05,S36]

Create example network (Docker picks non-overlapping subnet; check LAN/tailnet routes):

```bash
sudo docker network create \
  --driver bridge \
  --opt com.docker.network.bridge.name=fwk-demo \
  factory-demo
sudo docker network inspect factory-demo
ip route
ip -6 route
```

Reference rule set below: only for new V1 deployment with no worker running, IPv4 public egress, no worker access to local destinations. Review `ip -br addr`, actual LAN/subnet routes, VPN routes and any globally routed addresses of private services. Add those prefixes to deny list; RFC ranges alone cannot identify your entire private infrastructure. It blocks other worker bridges via `-o fwk-+`; block tailnet interface as well. If a necessary local service is required, add a narrowly scoped exception to its actual IP/port before denies and test both directions. IPv6 worker traffic is dropped in both host and forward chains, even if an IPv6 network is mistakenly enabled; verify with tests. Docker DNS stub 127.0.0.11 lives within container network namespace, upstream DNS may be forwarded by daemon; set explicit public DNS to avoid unnecessary LAN resolver, test. DNS is not an exfiltration control. This policy cannot stop access to public services or publicly exposed home systems. Do not run any worker with privileges enabling network namespace changes.

Install `/usr/local/sbin/factory-worker-firewall` as root-owned executable. Example for iptables backend (idempotent chain construction; apply only when no workers are active; if rule installation fails, dispatcher must not admit workloads):

```bash
#!/bin/sh
set -eu
# IPv4 forwarded traffic and worker-to-host traffic
iptables -w -N FACTORY-EGRESS 2>/dev/null || true
iptables -w -F FACTORY-EGRESS
# If a milestone needs its own database, insert a rule for its exact bridge,
# DB IP and port here BEFORE denies. Same-bridge connectivity can also be
# handled at bridge level; test it and don't assume FORWARD sees all L2 traffic.
iptables -w -A FACTORY-EGRESS -o tailscale0 -j DROP
iptables -w -A FACTORY-EGRESS -o fwk-+ -j DROP
for net in 0.0.0.0/8 10.0.0.0/8 100.64.0.0/10 127.0.0.0/8 \
           169.254.0.0/16 172.16.0.0/12 192.168.0.0/16 \
           224.0.0.0/4 240.0.0.0/4; do
  iptables -w -A FACTORY-EGRESS -d "$net" -j DROP
done
# Add actual non-RFC1918 private LAN/VPN/service subnets above RETURN.
iptables -w -A FACTORY-EGRESS -j RETURN
iptables -w -C DOCKER-USER -i fwk-+ -j FACTORY-EGRESS 2>/dev/null || \
  iptables -w -I DOCKER-USER 1 -i fwk-+ -j FACTORY-EGRESS
iptables -w -C INPUT -i fwk-+ -j DROP 2>/dev/null || \
  iptables -w -I INPUT 1 -i fwk-+ -j DROP
# Refuse IPv6 from worker bridges; do not disable IPv6 on the host/tailnet.
ip6tables -w -C INPUT -i fwk-+ -j DROP 2>/dev/null || \
  ip6tables -w -I INPUT 1 -i fwk-+ -j DROP
ip6tables -w -C FORWARD -i fwk-+ -j DROP 2>/dev/null || \
  ip6tables -w -I FORWARD 1 -i fwk-+ -j DROP
```

The wildcard `fwk-+` is iptables interface prefix match. Validate the rule ordering after Tailscale/Docker restart; avoid an earlier ACCEPT bypass. Some Docker bridge-local packets may bypass IP forwarding or be processed by bridge netfilter; per-scope network is the primary L2 boundary, test actual cross-container paths. Do not put unrelated scopes on same bridge. The host can still control workers via Docker exec without inbound network. Do not put a public listener on worker. If worker→host messaging needed choose mailbox first rather than opening host ports. If IPv6 backend/iptables rules unsupported or Docker uses different implementation, stop and adapt rather than claiming secure isolation. Never disable iptables to fix connectivity.

Persist/reapply worker rules after Docker startup using `/etc/systemd/system/factory-worker-firewall.service`:

```ini
[Unit]
Description=Factory worker network boundaries
Requires=docker.service
After=docker.service tailscaled.service
Before=factory-dispatcher.service
PartOf=docker.service

[Service]
Type=oneshot
ExecStart=/usr/local/sbin/factory-worker-firewall
RemainAfterExit=yes

[Install]
WantedBy=docker.service
```

`sudo chmod 0755 /usr/local/sbin/factory-worker-firewall`; `sudo systemctl daemon-reload`; `sudo systemctl enable --now factory-worker-firewall.service`. Ensure dispatcher Requires/After unit, and verify policy on every admission or health check; workers do not auto-restart blindly before policy. `PartOf` + service dependency is not a continuous proof of rule enforcement; repeat tests after daemon/OS updates and on reboot. If rules are rewritten after startup, detect counters/order and stop worker admission. Avoid reloading chain while active workers can use it; quiesce first.

Host firewall: start with service bind restrictions; apply explicit administrative INPUT policy only after tested tailnet SSH, local console available. Use a separate reviewed chain (or equivalent firewall manager) for host services, don't overwrite Docker/Tailscale chains. Recommended rules: worker drop first; allow established/related, loopback, necessary DHCP/ICMP/ICMPv6 and Tailscale daemon traffic as documented; allow SSH only over tailscale0 (or temporary management LAN from exact admin IP), Serve HTTPS only via tailnet; deny other unsolicited input; preserve essential networking and Tailscale NAT traversal (UDP 41641 optionally to improve direct paths). Apply IPv4 and IPv6; don't rely on UFW for published Docker ports. A host-wide drop policy is topology-dependent and is intentionally not automated here; run from local console and inspect `ss -lntup`, `iptables -S`, `ip6tables -S`, `nft list ruleset`, `tailscale netcheck`. Test LAN connection denied, owner tailnet works. No router forwards. [S14,S36]

### 7.6 Worker image and disposable runs

Pin tested versions explicitly; image building is a trusted host/CI activity, not an agent command. Download Herdr TUI `herdr-linux-aarch64` from official release linked in [S08], verify available checksums/signatures and record SHA256; if no signed checksum offered, pin release asset and hash obtained from trusted release channel (hash alone not origin authentication). Place in trusted build context `vendor/herdr-linux-aarch64`. No production credentials in context; `.dockerignore` excludes `.env`, auth caches, repos, logs. Check latest pinned Claude/Codex versions from official release/package registry before building. Dockerfile scaffold below is deliberately parameterized; no fake fixed versions/digests.

```dockerfile
ARG NODE_BASE=node:24-bookworm-slim
FROM ${NODE_BASE}
ARG PNPM_VERSION
ARG CLAUDE_VERSION
ARG CODEX_VERSION
ARG HERDR_SHA256
RUN test -n "$PNPM_VERSION" && test -n "$CLAUDE_VERSION" \
 && test -n "$CODEX_VERSION" && test -n "$HERDR_SHA256" \
 && apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates git curl jq ripgrep bash tini python3 make g++ \
 && rm -rf /var/lib/apt/lists/*
# Global tool installs happen during trusted image build, not in agent shell.
RUN npm install -g "pnpm@${PNPM_VERSION}" \
    "@anthropic-ai/claude-code@${CLAUDE_VERSION}" \
    "@openai/codex@${CODEX_VERSION}" \
 && npm cache clean --force
COPY vendor/herdr-linux-aarch64 /usr/local/bin/herdr
RUN echo "${HERDR_SHA256}  /usr/local/bin/herdr" | sha256sum -c - \
 && chmod 0755 /usr/local/bin/herdr \
 && mkdir -p /workspace /pnpm/store /exchange \
 && chown -R node:node /workspace /pnpm /exchange
ENV HOME=/home/node TERM=xterm-256color DISABLE_AUTOUPDATER=1
USER node
WORKDIR /workspace
CMD ["herdr", "server"]
```

Prefer Node base pinned by digest rather than floating major before declaring production-ready. Install `bubblewrap socat` only if testing native sandbox; default Docker seccomp/cap drop may conflict with nested sandbox. Do not disable seccomp or run privileged to fix; choose supported permissions/config or defer. `tini` is optional since `--init` below supplies init; can remove package. Verify each CLI actually launches, not just version. Official Claude docs explicitly support pinned npm native binary on ARM64; Codex official npm/ARM64 release alternatives; Herdr binary is original TUI. [S08,S11,S12]

Build after setting exact verified versions/hash (use controlled ARM64 CI builder if local image build expensive):

```bash
# Set these shell variables from trusted version manifest first:
: "${PNPM_VERSION:?set exact version}" "${CLAUDE_VERSION:?set exact version}"
: "${CODEX_VERSION:?set exact version}" "${HERDR_SHA256:?set verified hash}"
sudo docker buildx build --platform linux/arm64 --load \
  --build-arg PNPM_VERSION="$PNPM_VERSION" \
  --build-arg CLAUDE_VERSION="$CLAUDE_VERSION" \
  --build-arg CODEX_VERSION="$CODEX_VERSION" \
  --build-arg HERDR_SHA256="$HERDR_SHA256" \
  -t factory-worker:v1.0 .
sudo docker image inspect factory-worker:v1.0 --format '{{.Architecture}} {{.Id}}'
sudo docker run --rm --entrypoint bash factory-worker:v1.0 -lc \
 'id; node -v; pnpm -v; git --version; herdr --version; claude --version; codex --version'
```

Set controlled run path and project cache; example uses UID/GID 1000 of official Node image (verify with `id`); avoid arbitrary IDs from agent input. A user who owns UID 1000 on host may access files, acceptable owner trust but explicitly record. Use ACL/group policy if host service needs direct read. Docker bind mounts are dedicated; never mount `/srv/factory` parent. Prepare empty demo paths and run only after firewall validation:

```bash
sudo install -d -m 0750 -o 1000 -g 1000 \
 /srv/factory/runs/demo/workspace /srv/factory/runs/demo/exchange \
 /srv/factory/caches/pnpm/demo
sudo docker run -d --name factory-demo-run --init \
 --label factory.managed=true --label factory.run=demo \
 --network factory-demo --dns 1.1.1.1 --dns 9.9.9.9 \
 --user 1000:1000 --cap-drop ALL --security-opt no-new-privileges=true \
 --memory 2g --memory-swap 2g --cpus 1.5 --pids-limit 256 \
 --mount type=bind,src=/srv/factory/runs/demo/workspace,dst=/workspace \
 --mount type=bind,src=/srv/factory/runs/demo/exchange,dst=/exchange \
 --mount type=bind,src=/srv/factory/caches/pnpm/demo,dst=/pnpm/store \
 factory-worker:v1.0
sudo docker exec factory-demo-run herdr api snapshot
sudo docker exec factory-demo-run herdr workspace create --cwd /workspace --label demo
sudo docker exec factory-demo-run herdr pane list
```

If Herdr server exits/does not initialize, inspect logs and use documented supervised mode for pinned version; don't use `tail -f /dev/null` as permanent PID1 merely to mask failures. Add per-run protected native auth persistence after authentication validation; demo without auth intentionally. No `--restart=always` for task containers; dispatcher reconciles and recreates after security readiness. Use `docker stop` then `docker rm` only after saved work; avoid `--rm` during debugging for exit metadata. Never expose Docker socket even read-only mount (`:ro` does not restrict API methods). [S26,S36]

Smoke test workspace/Herdr: clone harmless scratch repo into `/workspace` with minimally scoped temporary credentials; install pnpm frozen lockfile using `/pnpm/store`; create a pane and run `herdr agent start demo-claude --kind claude --pane <returned-id>`; owner authenticate natively; do the same for Codex using official device auth (`codex login --device-auth` in its own protected environment) and official integration. Attach via `sudo docker exec -it factory-demo-run herdr`; detach without killing; send prompt, wait/inspect status; record structured result/commit; restart server/container and test native resume. Create second independent run/network, repeat cross-container `docker exec` only through host. Verify no shared socket/credential state except explicitly approved per-project cache. Do not pass real deployment credentials to demos. Full tests §8.

### 7.7 Hono/dispatcher service and private portal PoC

Factory business code not yet implemented. First create minimal trusted Hono PoC with endpoints `/health`, authenticated `GET /api/whoami`, authenticated `POST /api/test-action` (harmless counter), WSS or SSE `/api/events` (echo/counter only). Host bind `127.0.0.1:3000`. Apply exact Origin CORS/auth checks from §4 before state mutation, validate WS Origin/identity at upgrade, cap message size/connection count, handle reconnect/replay; use TLS via Serve. Hono Node adapter and CORS/WS docs [S37]. Deploy trusted built code into `/srv/factory/app`; dependencies pinned and reviewed. Example unit (only after `dist/server.js` exists):

```ini
# /etc/systemd/system/factory-dispatcher.service
[Unit]
Description=Software Factory trusted dispatcher and private Hono API
Requires=docker.service factory-worker-firewall.service
After=network-online.target docker.service factory-worker-firewall.service tailscaled.service
Wants=network-online.target
StartLimitIntervalSec=300
StartLimitBurst=5

[Service]
Type=simple
User=factory
Group=factory
SupplementaryGroups=docker
WorkingDirectory=/srv/factory/app
Environment=NODE_ENV=production
Environment=PATH=/opt/node-factory/bin:/usr/local/bin:/usr/bin:/bin
LoadCredential=doppler-token:/etc/factory/doppler-token
ExecStart=/opt/node-factory/bin/node /srv/factory/app/dist/server.js
Restart=on-failure
RestartSec=10
TimeoutStopSec=45
UMask=0077
NoNewPrivileges=yes
PrivateTmp=yes
ProtectSystem=full
ProtectHome=yes

[Install]
WantedBy=multi-user.target
```

This unit is a template, not a security containment claim: Docker access defeats ordinary service hardening against a compromised dispatcher. Application reads `$CREDENTIALS_DIRECTORY/doppler-token`, not entire Doppler env from every child. Test service restrictions against actual implementation. Remove `LoadCredential` for no-secret PoC or create required file before start. Graceful shutdown: stop admissions, checkpoint/reconcile, flush bounded outbox; no forced loss. `sudo systemctl daemon-reload && sudo systemctl enable --now factory-dispatcher`; `journalctl -u factory-dispatcher -n 100 --no-pager`; `curl http://127.0.0.1:3000/health` (local diagnostics only). Then:

```bash
sudo tailscale serve --bg 3000
sudo tailscale serve status
ss -lntup
```

Use returned HTTPS hostname. Confirm `tailscale funnel status` shows no active Funnel or inspect Serve config. Enable private endpoint only after auth middleware. [S16]

Vercel client-side PoC (conceptual TypeScript, actual endpoint/origin from deployment):

```ts
const base = process.env.NEXT_PUBLIC_FACTORY_URL!; // public URL, never secret
// Run in a client component/event handler; not server-side render or Server Action.
const who = await fetch(`${base}/api/whoami`, { mode: 'cors' });
if (!who.ok) throw new Error('Factory unavailable or unauthorized');
const result = await fetch(`${base}/api/test-action`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ action: 'increment', requestId: crypto.randomUUID() }),
});
const socket = new WebSocket(`${base.replace(/^https:/, 'wss:')}/api/events`);
```

Test production origin, Android cellular and desktop away from home, permission prompt, unauthorized origin, Tailscale off, WSS reconnect, duplicate request and Pi reboot. If browser cannot reliably access tailnet from public Vercel origin, switch to same-origin Pi-hosted static export through Serve (private); don't add public tunnel silently. For Vercel static export see Next docs [S38].

### 7.8 Security updates, storage tuning, reboot recovery

```bash
sudo dpkg-reconfigure -plow unattended-upgrades
sudo tee /etc/apt/apt.conf.d/52factory-no-reboot >/dev/null <<'CONF'
Unattended-Upgrade::Automatic-Reboot "false";
CONF
sudo unattended-upgrade --dry-run --debug
systemctl list-timers 'apt-*'
```

Review unattended-upgrades allowed origins against actual Raspberry Pi OS apt metadata; ensure Debian security origin is included; determine how Pi firmware/kernel security fixes are distributed (some Pi-specific fixes may require regular reviewed manual upgrade), don't blindly allow Docker/Tailscale repos. Review installed origin/versions and apt logs. Manual `apt full-upgrade` during idle maintenance; don't freeze security updates indefinitely. Controlled image rebuilds; no auto-reboot. [S39]

Journald cap via `/etc/systemd/journald.conf.d/factory.conf` (example):

```ini
[Journal]
SystemMaxUse=200M
RuntimeMaxUse=64M
MaxRetentionSec=14day
```

`sudo systemctl restart systemd-journald`; `journalctl --disk-usage`. Application logs structured, bounded, rotated; avoid disk-heavy verbose terminal logs. Docker local rotation already configured. Test logging UI supports chosen driver. Inspect swap before tuning (`swapon --show; zramctl; free -h; systemctl list-units '*swap*'`). Pi OS version may already configure zram/swap; do not install overlapping zram managers. If none and measurements justify, Debian `zram-tools` available: install one manager, inspect config (`/etc/default/zramswap` if package uses it), start modest ~1–2 GiB logical zram size / compression (actual RAM dynamically consumed), compare pressure/CPU, avoid excessive SD swap. Don't blindly `swapoff` under load or claim zram increases physical memory. Worker `--memory-swap` equal to memory disables its swap; adjust only after measurement. [S40]

Backups: dispatcher SQLite online backup to staging with restrictive perms; export event batches GitHub and push; copy consistent encrypted backup to existing private cloud/object storage if desired (owner agreed simple off-device backup, not specific provider). `sqlite3 /srv/factory/state/factory.db '.backup /srv/factory/backups/factory-YYYYMMDD.db'`; `sqlite3 <snapshot> 'PRAGMA integrity_check;'`. Execute as trusted user, ensure paths unique, archive only necessary configuration/state. Encrypt with age/restic before external upload, key stored offline separate; never back up raw OAuth/session credentials unless explicitly necessary and protected; re-login acceptable. Example timer daily if app mature; define recovery point objective best-effort 24h plus pushed code/events, not guaranteed. Restore drill before reliance. No UPS initially.

## 8. Validation, benchmarks and acceptance gates (deliverable 4)

No benchmark has been run on owner's device. Values below are acceptance targets/hypotheses. Run on empty or scratch workspaces, not live production. Record date, OS/kernel, `docker info`, image digest, harness/Herdr versions, PSU/cooling, ambient temp, disk capacity, network type, provider plan, concurrency; baseline vs cold/warm runs; report median and p95 when sample count sufficient, otherwise raw observations. Avoid stress while any real release is active.

| Gate | Test | Success criterion / failure action |
|---|---|---|
| G0 hardware | `uname -m`, `nproc`, memory/disk, PSU label, `vcgencmd get_throttled`; active cooling stress | ARM64/4 cores, healthy storage and no new undervoltage/thermal throttle; investigate before load |
| G1 OS & boot | reboot twice, SSH/tailnet reconnect, `systemctl --failed`, time sync | no manual local intervention other than intended login, OS/daemon starts |
| G2 ARM64 image | CLI versions and launch both native tools, inspect base/db image manifest | no AMD64 emulation, no unresolved shared libs, CLI actual starts |
| G3 isolation | worker network test matrix below, filesystem/privilege inspect | all forbidden paths fail, internet succeeds, no socket/root mounts; failure blocks autonomous runs |
| G4 auth/terms | owner native subscription sign-in both CLIs, concurrent separate slots, restart/refresh and limit handling | permitted native workflows, no metered key, no auth cross-contamination; fail = reduce concurrency or stop/review, not paid API |
| G5 Herdr | headless server, two independent instances, pane spawn/read/prompt/wait/blocked, attach/detach, crash/restart | correct target and correlation, no cross-socket exposure, no missing result; native resume explicit |
| G6 repo/cache | clone same repo twice at SHA, modify independent branches/worktrees, warm cache reinstall, cleanup | no cross-workspace writes, reproducible commits/lockfile, warm cache benefit quantified, scoped cache |
| G7 mobile portal | Android cellular tailnet, Chrome/actual browser GET/POST/WSS or SSE, Vercel exact Origin, Tailscale off and spoofed header | owner can perform action; denied off tailnet and wrong origin/user; reconnect works; otherwise same-origin fallback |
| G8 CI | scratch workflow dispatch by exact ref, retrieve status/artifact, cancellation/failure, budget cutoff | no heavy jobs on Pi; trusted result tied to commit; no privilege escalation through CI |
| G9 durability | process crash, forced worker stop, power-safe reboot simulation, GitHub/Doppler outage, backup restore | no duplicated release/task, known last commit/outbox, retry without silent loss; Pushover informs owner |
| G10 resources | ramp real workload 1→3→5→more live agents only if safe; 2 milestones later | reserve preserved, no OOM/throttle, control API responsive, queue pauses before pressure, acceptable SD I/O |
| G11 operations | rotate test secret, controlled image rollback, logs fill simulation with small bounded file | correct retry/fallback, old digest available, bounded logs/caches and warning notifications |

### 8.1 Measurements

```bash
# Collect baseline before Docker workloads
free -h; df -h; df -i; swapon --show
vcgencmd measure_temp; vcgencmd get_throttled
uptime; systemctl --failed
sudo docker system df
cat /proc/pressure/{cpu,memory,io}
# Run separate terminals for measurements, stop with Ctrl-C
vmstat 2
iostat -xz 2
# CPU stress in idle setup only, monitor temp/power during run:
stress-ng --cpu 4 --timeout 5m --metrics-brief
# Scratch-file benchmark, never use raw block device or fill SD:
fio --name=sd-scratch --filename=/tmp/factory-fio-test \
 --size=128M --rw=randrw --rwmixread=70 --bs=4k --iodepth=1 \
 --ioengine=sync --direct=1 --runtime=30 --time_based --group_reporting
rm -f /tmp/factory-fio-test
```

Check `/tmp` is on SD (`findmnt -T /tmp`); if tmpfs, use dedicated disposable file under target data partition instead. If direct I/O unsupported adapt; no repeated unnecessary write benchmarks. Monitor `vcgencmd get_throttled` before/after; distinguish current vs historical flags per official docs. If thermals approach throttling, stop stress and inspect cooler/fan/power. [S03] For warm install compare `/usr/bin/time -v pnpm install ...` in identical fresh clones, same lockfile, empty vs prewarmed store (no production lockfile mutation), disk bytes/network transfer/peak RAM. Real test tasks: manager idle + leader + engineer implementation with npm install, lint/test; then two engineers and remote CI; then 2 milestones. Sample `docker stats --no-stream`, container memory and OOM (`docker inspect --format '{{.State.OOMKilled}} {{.State.ExitCode}}'`), process CPU, queue latency, thermal flags, total disk. Test 1–2 concurrent `pnpm install` only when headroom; one install/build at a time may be faster overall on SD. Model tokens/context differ; measure session growth after long task. Track API health response latency (suggest <1 s local/over tailnet for simple command, not rigid SLA), avoid heavy dashboard polling.

### 8.2 Security tests (controlled endpoints only)

From worker using `docker exec ... curl --connect-timeout 3 --max-time 5 ...`, verify public `https://registry.npmjs.org` and `https://github.com` work. Test TCP connection to **known owner-controlled** reachable endpoints on host bridge gateway (e.g. admin SSH port), Pi LAN IP, Pi tailnet IP, owner's router administration IP, other owned device and other worker bridge. Use actual running known service so refusal/timeouts aren't false proof due to absent listener. For host test temporarily run harmless listener on selected interface/port from trusted host, tear down afterward; check counters in `FACTORY-EGRESS` and INPUT. Never scan public/unrelated hosts. Check IPv6 private/link-local/global routes cannot bypass worker policy. Check host loopback Hono unreachable via worker and spoofed Serve identity from LAN fails. Verify other project cache path absent, no `/var/run/docker.sock`, no host mounts, non-root `id`, no `sudo` privilege, cgroup limits correct, default seccomp. Ensure legitimate same-scope DB exception works only for expected endpoint. Repeat after Docker/Tailscale restart and full reboot. If not demonstrably isolated, don't run autonomous arbitrary code.

Browser security: test unauthorized Origin with browser/mock curl through owner tailnet, missing/malformed Origin on POST/WS, fake `Tailscale-User-Login`, no auth, tagged device behavior, oversized requests, replay. CORS is not authorization. Test exact API origin and dynamic Vercel previews blocked. Turn Tailscale off on cellular: frontend still loads but API must not be reachable; clear UI unavailable state. WebSocket disconnect/reconnect, resume event cursor without losing/replaying commands. No public backend scan required; check Serve/Funnel status, router config, bound addresses.

### 8.3 Failure/recovery experiment

Use scratch release and harmless test credentials. During task, kill agent pane then worker container, observe persisted state and explicit lost-progress policy. Recreate worker at same SHA and session ID if available; check no duplicate spawns. Restart dispatcher while CI running: recover CI run ID/outcome. Temporarily simulate unavailable GitHub/Doppler by controlled test stub (don't cut off SSH); observe outbox retry and no metered AI fallback. Replace scratch Doppler token and fetch again; inspect no secret in logs. Backup/restore to separate temp DB and verify state/event IDs before replacing active DB. Simulate low disk by threshold config not actually filling SD. Validate firewall after reboot, then only admit workers when ready.

## 9. Operations handbook (deliverable 5)

### 9.1 Daily / weekly workflow

Routine owner interaction is portal and Pushover; no SSH required unless maintenance/recovery. Factory reports progress and blocker decisions. Daily automated checks: dispatcher health, worker state, disk/inode, memory pressure/temp/power, pending CI/quota, outbox age; notification only on actionable state changes. Weekly or idle maintenance: review disk/log/cache, pending security/kernel updates, image vulnerability updates and backup health; review CI spend/allowance and provider auth status. No requirement for manual daily administration. Reboot only during idle, unless urgent security issue demands controlled interruption; document checkpoint and recovery. No automatic reboot. Record all interventions as events/friction.

Useful commands (admin via SSH):

```bash
sudo systemctl status factory-dispatcher docker tailscaled factory-worker-firewall
sudo journalctl -u factory-dispatcher -n 100 --no-pager
sudo docker ps -a --filter label=factory.managed=true
sudo docker stats --no-stream
sudo docker system df -v
sudo docker logs --tail 100 CONTAINER
sudo docker exec -it CONTAINER herdr
sudo tailscale status
sudo tailscale serve status
vcgencmd measure_temp; vcgencmd get_throttled
free -h; df -h; df -i; swapon --show
```

### 9.2 Optional management tools evaluation

| Tool | Purpose / trade-off | Decision |
|---|---|---|
| Beszel | host/container metrics, history, alerts; hub + agent; evaluate ARM64 artifacts and retention | first optional trial after baseline; useful for measured resource admission tuning |
| Dozzle | live Docker logs, search/monitoring; avoid exposing logs or Docker socket | second optional; validate chosen logging driver and read-only API proxy/auth |
| Dockge | Compose stack management; ARM64 build; full daemon access and can alter static stacks | only if actually maintaining multiple long-lived Compose services; not worker orchestrator |
| Portainer | broad full Docker admin with more features/privilege | skip unless clear need; duplicates dispatcher/Dockge |
| Uptime Kuma | service checks/alerts; local monitor can't report total Pi failure; possible external monitoring | defer until needed; Pushover already exists |
| Cockpit | Linux web admin | optional, mostly duplicate SSH + metrics; avoid admin UI surface by default |
| Glances | CLI/web resource diagnostics | optional on demand; `htop`, `vmstat`, `docker stats` simpler baseline |
| Coolify/Dokploy | self-hosted application deployment platforms | rejected V1; external hosting only |

Install one optional tool at a time, inspect official image manifests/digests and measure incremental CPU/RAM/write I/O for at least representative load; keep only distinct value. No measured comparative RAM data here. Restrict admin UIs to localhost + separate tailnet Serve path/port/grants, strong authentication, no published LAN ports, no agent access. A read-only Docker socket *file mount* is not a read-only Docker API; use read-only endpoint proxy/limited telemetry agent where supported, otherwise classify tool as trusted root-equivalent and accept explicitly. Dozzle docs warn about this; Dockge compose mounts daemon socket. Beszel agent may require socket for container metrics, treat accordingly. Avoid configuring all services simply because they fit. [S41–S43]

### 9.3 Update and rollback policy

OS: unattended security origin, no automatic reboots, monthly/urgent reviewed upgrades including Pi-specific patches. Docker/Tailscale controlled updates during idle; don't indefinitely hold vulnerable version. Preserve package versions, test firewall after restart. Worker images immutable: pin base digest/tool versions, disable automatic harness background updates (`DISABLE_AUTOUPDATER=1` for Claude; verify `claude doctor`; check Codex/Herdr update mechanisms and disable where supported), pin pnpm and lockfiles, record Herdr detection manifests and integration versions; retain previous known-good digest; rebuild and run smoke gates G2–G7 before promotion; release started on digest X keeps X unless deliberate migration. Avoid pulling `latest` per job; dispatcher selects newest **approved** digest. Keep at least current and previous image within disk budget; cleanup unreferenced images deliberately; no `docker system prune -a --volumes` in automation. If schema changes, migration backup and documented downgrade/forward recovery. [S11,S35]

### 9.4 Troubleshooting map

| Symptom | First checks / action |
|---|---|
| Pi inaccessible | Ethernet link, router DHCP, PSU, local console, `tailscaled` status; avoid reflash before diagnosing |
| Portal loads but API fails | Tailscale connected, MagicDNS, Serve status, cert/URL, browser LNA, CORS/Origin, loopback app health; test direct tailnet URL; same-origin fallback |
| Agent blocked | Herdr agent read/explain/status, provider usage/auth/approval, task error; do not treat idle as pass; structured decision or reauth |
| Herdr session mismatch | target container ID, UID/socket path, pane/current occupant, server/client versions; rebuild integration only after checkpoint |
| Docker OOM | `docker inspect`, memory pressure, actual children; pause queue, reduce concurrency/test scope, adjust limits only if reserve |
| Slow pnpm/build | I/O wait, cold cache, disk/inodes, architecture/native build; sequential installs/remote CI, not random OS tuning |
| SD fills | identify `/var/lib/docker`, `/var/lib/containerd`, caches/workspaces/logs; stop admissions, prune only owned completed artifacts after verified push/backup |
| CPU throttling/voltage | `vcgencmd` flags and temps, inspect cooler/PSU; halt stress, upgrade only if required |
| CI budget exhausted | pause CI-heavy tasks; review workflow cache/filtering, Free vs Pro/alternative; no surprise paid usage |
| Doppler/GitHub auth fails | notify, fresh read not stale fallback, replace token, retry scoped job, never leak secret |
| Turso unavailable | local SQLite continues if chosen; sync later with conflict policy, not write-loss assumption |
| Factory process crash | systemd restart, reconcile DB + actual containers/CI and image labels, idempotent retry; don't blindly spawn duplicate |

### 9.5 Recovery / migration

Keep private GitHub ops repository or README with installation steps, versions/digests, host-specific network assumptions, grant policy (no secrets), firewall rules, backup/restore steps, environment schema. Manual guide preferred over Ansible/Nix; shell scripts optional after repetition, not prerequisite. Restore: new SD/SSD → flash same supported OS → repeat §7 → authenticate Tailscale/Doppler/CLIs via official flow → clone trusted dispatcher repo → restore verified DB snapshot and reconcile pushed JSONL/repositories → verify firewall before restoring workers → rerun acceptance tests. If backup stale, reconstruct known commits/events and request owner decision for uncertain state; don't fabricate job completion. Fresh auth and dirty workspace loss acceptable V1 if explicitly recorded. SSD migration later via fresh install + restore preferred over copying unknown SD corruption; hardware power budget verify. No HA, no redundant host, no UPS spend before proven value.

## 10. Implementation sequence (minimal viable progression)

| Stage | Goal | Exit condition |
|---|---|---|
| 0 | Existing hardware, Lite ARM64, Ethernet, SSH, Tailscale | G0–G1 |
| 1 | Docker, minimal security updates/logs/firewall and no exposed services | G2–G3 basic; no untrusted work |
| 2 | One pinned worker image and two native subscription CLI sessions, Herdr headless integration | G4–G5; subscription-only viability established |
| 3 | Independent clones, scoped cache, one release/one milestone, dispatcher prototype controls lifecycle | G6; scoped mailbox and durable state |
| 4 | Hono/Vercel portal, Tailscale Serve, Pushover, Doppler | G7 + token rotation; phone command proof |
| 5 | CI workflow dispatch/results, simple durable backup/event export and crash recovery | G8–G9; no duplicate/lost acknowledged operations |
| 6 | Benchmark, increase concurrency cautiously, optional monitoring experiment | G10–G11; measure actual bottlenecks |
| 7 | Integrate factory's actual manager/leader/engineer model and continuous improvement loop | first end-to-end release producing real result; then revisit hardware/upgrades |

Phases may overlap; G3/G4/G5 are go/no-go before unattended workers with real credentials. Do not spend weeks building all infrastructure before first scratch release. Prefer simplest implementation that preserves trust boundaries; no custom abstraction until Herdr data supports it. Dispatcher code, portal, workflows and business logic remain future implementation work, not provided or executed by this research.

## 11. Open questions and explicit decisions made by this blueprint

**Owner requirements vs recommendations:** all LOCKED in §1.2 are interview decisions. The following are assistant-proposed defaults needing integration with separate factory design: host-side authoritative SQLite/outbox; one dispatcher with Hono initially; per-run persistent bind-mounted clone rather than purely disposable filesystem; mailbox as first cross-container protocol; exact branch names/events schema; Node 24 LTS, rootful Docker, numeric resource caps, admission thresholds, journald cap, optional backup encryption/timer, firewall example, optional monitoring order. None are owner-approved implementation mandates yet. Evaluate actual factory mental model before adopting.

**Unresolved / highest priority validation:** exact PSU rating and cooling, actual SD performance/endurance, Herdr TUI multi-container behavior and detection/restore, provider-specific subscription automation permitted use and concurrency/refresh, browser local-network behavior on owner's Android + Tailscale (including identity/Origin/WS), exact Docker firewall with actual LAN/IPv6 routes, per-project cache cross-milestone trust, agent quota enforcement despite local Herdr access, durable event/state authority and Turso local-first compatibility, CI costs with real workloads, availability of individual image dependencies, admin tool real overhead. No physical hardware testing, no actual credentials or cloud accounts accessed. Source docs current on research date; future tool releases/free tiers can change. Some optional candidates only screened, not exhaustively benchmarked or priced. The firewall script is a template requiring review/test; it is not a proof of complete host hardening. The worker Dockerfile requires selected exact versions, verified binary and digest; the Hono/systemd code depends on future app. This is intentionally a manual, agent-friendly runbook, not turnkey installer.

**Deferred optimization backlog:** SSD/NVMe, UPS, dynamic scheduling, local registry proxy Verdaccio, cache partition/refined native ABI, trusted Git object mirror, native harness adapters after Herdr reference validation, browser terminal, optional outbound policy proxy/domain allowlist with deterministic approval, GitHub App short-lived credentials, rootless/userns/microVM isolation if risk changes, external heartbeat, mobile/desktop Golden Path expansion, full IaC, optional Turso local-first synchronization, optional extra CI provider. Production self-hosting, local LLMs, routine desktop runner, public tunnel, Coolify/Dokploy, heavyweight observability and enterprise security tools excluded V1 unless owner explicitly revises.

## 12. Sources and verification map (primary documentation, researched 2026-12-09)

Sources below link directly to official docs/repositories/pricing pages; several are living documents. Reference groups support factual platform/interface/plan claims, not resource estimates or untested combined architecture. Recheck before installation. Some historical options from interview listed as deferred without fresh plan-limit promises.

- **S01** Raspberry Pi hardware spec, power/cooling and OS support: https://www.raspberrypi.com/products/raspberry-pi-5/
- **S02** Pi OS editions, Trixie/64-bit and Imager: https://www.raspberrypi.com/documentation/computers/os.html ; headless setup https://www.raspberrypi.com/documentation/computers/getting-started.html
- **S03** Thermal/diagnostics: https://www.raspberrypi.com/documentation/computers/raspberry-pi.html ; https://www.raspberrypi.com/documentation/computers/config_txt.html ; `vcgencmd` in S02.
- **S04** Raspberry Pi Imager: https://www.raspberrypi.com/software/
- **S05** Docker Raspberry Pi OS 64-bit direction https://docs.docker.com/engine/install/raspberry-pi-os/ ; Debian arm64 install https://docs.docker.com/engine/install/debian/ ; resource constraints https://docs.docker.com/engine/containers/resource_constraints
- **S06** Node LTS https://nodejs.org/en/about/previous-releases ; https://nodejs.org/en/download ; https://nodejs.org/en/blog/release/v24.23.0 ; https://nodejs.org/en/blog/release/v26.13.0/
- **S07** pnpm Docker/cache https://pnpm.io/docker ; store trust warning https://github.com/pnpm/pnpm/blob/main/pnpm/docs/settings/store.md
- **S08** Herdr TUI Linux aarch64 install https://herdr.dev/tui/docs/install/ ; official repo https://github.com/herdrdev/herdr ; product distinction https://herdr.dev/
- **S09** Herdr CLI/server/panes/status https://herdr.dev/tui/docs/cli-reference/ ; Unix socket https://herdr.dev/tui/docs/socket-api/
- **S10** Herdr configuration/headless terminal https://herdr.dev/tui/docs/configuration/ ; remote use https://herdr.dev/tui/docs/how-to-work/
- **S11** Claude Code ARM64 installation/pinning/updates https://code.claude.com/docs/en/setup ; session behavior https://code.claude.com/docs/en/how-claude-code-works ; settings https://code.claude.com/docs/en/settings
- **S12** Codex official repository, ARM64 release, subscription login https://github.com/openai/codex
- **S13** Codex headless login, auth cache/refresh guidance https://learn.chatgpt.com/docs/auth?surface=cli
- **S14** Tailscale Linux install https://tailscale.com/docs/install/linux
- **S15** Tailscale pricing/free plan eligibility https://tailscale.com/pricing ; https://tailscale.com/docs/account/manage-plans/free-plans-discounts
- **S16** Tailscale Serve and identity header security https://tailscale.com/docs/features/tailscale-serve ; CLI https://tailscale.com/docs/reference/tailscale-cli/serve ; HTTPS https://tailscale.com/docs/how-to/set-up-https-certificates
- **S17** Tailscale Grants https://tailscale.com/docs/features/access-control/grants
- **S18** Doppler developer pricing https://www.doppler.com/pricing ; limits https://docs.doppler.com/docs/platform-limits
- **S19** Doppler service tokens and revocation/fallback https://docs.doppler.com/docs/service-tokens
- **S20** Doppler CLI and fallback https://docs.doppler.com/docs/cli
- **S21** Pushover API https://pushover.net/api ; pricing https://pushover.net/pricing ; account-level limit change https://blog.pushover.net/posts/2026/4/app-limits
- **S22** GitHub included compute by plan https://docs.github.com/en/billing/reference/product-usage-included
- **S23** GitHub Actions rates/billing https://docs.github.com/en/billing/concepts/product-billing/github-actions ; https://docs.github.com/en/actions/concepts/billing-and-usage
- **S24** GitHub runner types https://docs.github.com/en/actions/reference/runners/github-hosted-runners
- **S25** Verdaccio docs (future evaluation): https://verdaccio.org/ ; https://verdaccio.org/docs/uplinks/
- **S26** Docker daemon privilege and container isolation https://docs.docker.com/engine/security/ ; https://docs.docker.com/engine/install/linux-postinstall/ ; https://docs.docker.com/engine/security/seccomp/ ; https://docs.docker.com/reference/cli/docker/container/run/ ; rootless https://docs.docker.com/engine/security/rootless/
- **S27** Chrome Local Network Access current guidance https://developer.chrome.com/docs/modern-web-guidance/guides/security/local-network-access ; Chrome 142 https://developer.chrome.com/release-notes/142
- **S28** Cloudflare named tunnel/domain https://developers.cloudflare.com/tunnel/get-started/ ; https://developers.cloudflare.com/tunnel/ ; other tunnel alternatives evaluated earlier, not required: https://tailscale.com/docs/features/tailscale-funnel ; https://ngrok.com/pricing ; https://zrok.io/
- **S29** CircleCI free credits and variable rates https://circleci.com/pricing/ ; https://circleci.com/pricing/price-list/
- **S30** GitLab pricing https://about.gitlab.com/pricing/
- **S31** GitHub Actions security https://docs.github.com/en/actions/reference/security/secure-use
- **S32** SQLite online backup/WAL documentation https://www.sqlite.org/backup.html ; https://www.sqlite.org/wal.html
- **S33** Turso embedded replicas semantics and recommendation for new local-first sync https://docs.turso.tech/features/embedded-replicas/introduction (follow linked Turso Sync docs for exact current SDK)
- **S34** Claude native subscription auth and legal conditions https://code.claude.com/docs/en/authentication ; https://code.claude.com/docs/en/legal-and-compliance
- **S35** Docker log drivers https://docs.docker.com/engine/logging/configure/ ; daemon storage https://docs.docker.com/engine/daemon/
- **S36** Docker networking/firewall integration https://docs.docker.com/engine/network/packet-filtering-firewalls/ ; https://docs.docker.com/engine/network/firewall-iptables/ ; default Docker socket security S26
- **S37** Hono docs (implementation reference) https://hono.dev/docs/ ; https://hono.dev/docs/middleware/builtin/cors ; https://hono.dev/docs/getting-started/nodejs
- **S38** Next.js static export (implementation reference) https://nextjs.org/docs/app/guides/static-exports
- **S39** Debian unattended-upgrades package https://packages.debian.org/trixie/unattended-upgrades
- **S40** Debian zram-tools package https://packages.debian.org/trixie/zram-tools
- **S41** Beszel official repo https://github.com/henrygd/beszel ; https://beszel.dev/
- **S42** Dozzle security/socket warning https://dozzle.dev/guide/authentication ; https://dozzle.dev/
- **S43** Dockge official ARM build and socket mount https://github.com/louislam/dockge/blob/master/package.json ; https://github.com/louislam/dockge/blob/master/compose.yaml

**End of research handoff.** Next agent should combine this infrastructure contract with the independent factory domain model; resolve OPEN items and validate G0–G5 before implementing broad autonomous release execution. Preserve owner's constraints and record deviations with evidence/reason.
