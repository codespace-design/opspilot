# PMC2527 Main Project – Review 1 Documentation

**Institution:** Marian College Kuttikkanam (Autonomous) · PG Department of Computer Applications  
**Programme:** MCA Semester IV (`PMC2527`)  
**Review:** Review 1 (CO1 Assessment — Total: **20 Marks**)  
**Project Title:** **OpsPilot — Unified Hybrid Infrastructure Monitoring, Anomaly Detection, AI Troubleshooting, and Approval-Gated Automation Control Plane**  
**Competent Area:** Software Engineering & Applied AI / DevOps Systems  

> **Submission Details (Fill Before Printing / Presentation)**
> - **Student Name:** `[Enter Full Name]`  
> - **Register / Roll Number:** `[Enter Register Number]`  
> - **Project Guide:** `[Enter Faculty Guide Name]`  
> - **Review 1 Date:** `[Enter Review Date]`  

---

## Table of Contents
1. [Deliverable 1 — Problem Definition and Relevance (5 Marks)](#1-problem-definition-and-relevance-5-marks)
2. [Deliverable 2 — Existing-System and Literature Study (4 Marks)](#2-existing-system-and-literature-study-4-marks)
3. [Deliverable 3 — Requirement Gathering and Software Requirements Specification (SRS) (7 Marks)](#3-requirement-gathering-and-software-requirements-specification-srs-7-marks)
4. [Deliverable 4 — Project Plan, Feasibility, and Risk Management (4 Marks)](#4-project-plan-feasibility-and-risk-management-4-marks)
5. [References](#5-references)
6. [Review 1 Submission Checklist](#6-review-1-submission-checklist)

---

## 1. Problem Definition and Relevance (5 Marks)

### 1.1 Problem Statement
Modern IT teams and academic/institutional computing labs increasingly run hybrid workloads split across bare-metal Linux servers, Proxmox virtual machines, Docker containers, and AWS EC2 cloud instances, yet monitor and manage each environment through separate tools. When a performance degradation or outage occurs, operators—especially junior administrators or users without deep networking backgrounds—must manually switch between dashboards, correlate raw server metrics with container logs, diagnose root causes, and execute terminal remediation scripts without unified audit logging or safety checks. This fragmentation increases Mean Time to Resolution (MTTR), causes alert fatigue through static threshold rules, and introduces human error when unverified commands or Ansible playbooks are executed directly on live nodes.

### 1.2 Who Faces This Problem?
- **System Administrators & Small/Mid-Sized IT Teams** maintaining mixed on-premise Linux servers, VirtualBox/Proxmox VMs, and containerized microservices without enterprise SRE staffing.
- **College / Research Lab Administrators & Students** who need a single control plane to inspect hosts/containers and learn infrastructure observability without complex manual Prometheus/SSH troubleshooting.
- **DevOps Operators & Security Auditors** who require Role-Based Access Control (RBAC), dry-run previews (`--check`), and immutable execution audit logs before applying operational changes.

### 1.3 Why Does It Matter?
Unmonitored resource spikes (CPU saturation, memory leaks, or disk exhaustion) cause silent application downtime, while static threshold alerts fail to detect unusual multivariate metric drift early. Simultaneously, un-gated remote command execution poses operational and security risks. Unifying inventory discovery, live time-series collection, unsupervised ML anomaly detection, guided AI onboarding/troubleshooting, and approval-gated Ansible automation inside one self-hosted platform directly reduces operational complexity, MTTR, and configuration errors.

### 1.4 Competent Area
**Software Engineering & Applied Artificial Intelligence (AIOps)** — combining full-stack web architecture (`Django REST` + `React/TypeScript`), containerized telemetry pipelines (`Prometheus` + `Node Exporter` + `cAdvisor` + `Celery`), unsupervised machine learning (`Scikit-learn Isolation Forest`), and grounded NLP troubleshooting (`Raven Assistant`).

### 1.5 Objectives
1. **Unify Hybrid Infrastructure Inventory:** Provide a centralized registry supporting four infrastructure classes (`LINUX_SERVER`, `PROXMOX_VM`, `DOCKER_CONTAINER`, `AWS_EC2`) with encrypted/redacted credential attachment and API response latency under `300 ms`.
2. **Automate Real-Time Telemetry & Rule-Based Alerting:** Collect CPU, memory, disk, network throughput, and container metrics via Prometheus, Node Exporter, and cAdvisor at `15s`–`30s` intervals, evaluating threshold rules (`ACTIVE` → `ACKNOWLEDGED` → `RESOLVED`).
3. **Detect Multivariate Metric Anomalies Early:** Train and score a Scikit-learn `IsolationForest` model (`100` estimators, `60s` scan schedule) over historical `MetricSnapshot` telemetry to flag statistical drift with expected `[min, max]` bounds.
4. **Deliver Grounded NLP Onboarding & Diagnostics (Raven):** Implement a conversational assistant (`apps.assistant`) grounded in live PostgreSQL/Prometheus state and TF-IDF onboarding intent matching, answering diagnostic and setup queries within `<= 3 seconds` in deterministic mode.
5. **Enforce Safe Approval-Gated Remediation:** Execute only whitelisted YAML Ansible playbooks behind explicit Admin RBAC approval and default `--check` dry-run previews, storing full `stdout`, `stderr`, `return_code`, and duration in an immutable `AuditLog`.

### 1.6 Project Scope

| In Scope | Out of Scope |
|---|---|
| Unified inventory CRUD for Linux servers, Proxmox VMs, Docker containers, and AWS EC2 instances | Provisioning new physical hardware, bare-metal PXE imaging, or cloud billing/cost optimization |
| Live host and container telemetry (`Prometheus`, `Node Exporter`, `cAdvisor`) with time-series persistence | Custom kernel-level eBPF packet tracing or distributed APM code profiling (e.g., Jaeger spans) |
| Configurable threshold alert rules and incident lifecycle tracking | Paid third-party paging integrations (e.g., PagerDuty/SMS/voice escalation) |
| Unsupervised `IsolationForest` anomaly scoring and acknowledge workflow | Deep-learning forecasting or multi-cluster Kubernetes auto-scaling |
| Grounded Raven AI assistant for live diagnostics and guided VM/exporter setup | Autonomous self-healing execution without human Admin approval |
| Whitelisted Ansible playbook execution (`host-health-check`, `container-diagnostics`, `service-health-check`, `safe-disk-cleanup`, `service-restart`) with RBAC approval & audit trail | Arbitrary user-uploaded shell scripts or unrestricted root terminal access from the browser |

---

## 2. Existing-System and Literature Study (4 Marks)

### 2.1 Survey of Related Systems and Literature

1. **Prometheus + Grafana Stack**  
   Prometheus is a widely adopted open-source pull-based time-series database and PromQL query engine, paired with Grafana for multi-source dashboards and alert visualization.  
   - *Strengths:* High-resolution metric scraping (`15s`), rich PromQL aggregations, strong exporter ecosystem (`node_exporter`, `cAdvisor`).  
   - *Limitations:* Read-only observability stack—provides no asset credential inventory, no built-in unsupervised ML anomaly training out of the box without enterprise plugins, no conversational onboarding/root-cause assistant, and no approval-gated Ansible execution.

2. **Zabbix**  
   Zabbix is an enterprise open-source monitoring tool supporting agent-based, SNMP, and JMX checks with built-in trigger expressions.  
   - *Strengths:* Mature threshold alerting, auto-discovery rules, and customizable host templates.  
   - *Limitations:* Heavy agent setup and UI complexity for first-time administrators, limited modern microservice/container native ergonomics compared to cAdvisor, no integrated conversational NLP assistant, and lacks structured Ansible `--check` dry-run approval workflows.

3. **Datadog (Commercial SaaS AIOps)**  
   Datadog is a cloud-hosted observability and security platform integrating infrastructure metrics, container APM, log analytics, and proprietary anomaly monitors.  
   - *Strengths:* Polished unified UI, automated baselining/anomaly detection, and multi-cloud integrations.  
   - *Limitations:* Per-host/per-GB commercial SaaS pricing makes it cost-prohibitive for college labs, homelabs, and budget-constrained SMEs; telemetry must leave the local network to third-party cloud servers.

4. **Portainer & Cockpit**  
   Portainer provides a web GUI for Docker/Kubernetes container management, while Cockpit offers single-node Linux web administration (`systemd`, storage, networking).  
   - *Strengths:* Lowers CLI friction for beginners managing individual hosts or Docker engines.  
   - *Limitations:* Portainer focuses on containers without VM/bare-metal ML analytics; Cockpit manages one Linux host at a time without multi-node fleet correlation, Prometheus TSDB retention, or cross-host Ansible approval queues.

5. **AWX / Semaphore UI (Ansible Runners)**  
   AWX and Semaphore provide web-based RBAC dashboards and job history for running Ansible playbooks.  
   - *Strengths:* Centralized inventory credentials, scheduled jobs, and playbook audit logs.  
   - *Limitations:* Pure automation runners—zero awareness of live Prometheus telemetry, active alerts, or ML anomaly events, and no conversational assistant connecting diagnostics directly to remediation steps.

6. **Academic Literature — Isolation Forest (Liu et al., 2008) & AIOps Telemetry**  
   Liu, Ting, and Zhou (ICDM 2008) introduced *Isolation Forest*, demonstrating that tree-based random partitioning isolates multivariate outliers in linear time $O(n)$ with low memory overhead and without requiring labeled attack/failure datasets. Recent AIOps surveys similarly highlight that pairing unsupervised telemetry anomaly scores with grounded natural-language diagnostics reduces operator investigation time when alert volume spikes.

### 2.2 Comparative Analysis Table

| System / Platform | Hybrid Inventory (Linux/VM/Docker/EC2) | Live Time-Series + Container Metrics | Built-in ML Anomaly Detection | Guided AI Onboarding & Diagnostics | Approval-Gated Ansible + AuditLog | Cost / Self-Hosted |
|---|---|---|---|---|---|---|
| **Prometheus + Grafana** | Partial (targets only) | Yes (`PromQL` + exporters) | No (requires external ML/Enterprise) | No | No | Free / Open Source |
| **Zabbix** | Partial (hosts/SNMP) | Yes (agent/SNMP) | Basic baseline triggers | No | Script triggers (no Ansible RBAC gate) | Free / Open Source |
| **Datadog** | Yes | Yes | Yes (Watchdog) | Commercial add-on (Bits AI) | Limited webhooks | Paid SaaS (per host) |
| **Portainer / Cockpit** | Single scope (Docker or Linux) | Basic live stats | No | No | No | Freemium / Open Source |
| **AWX / Semaphore** | Inventory for SSH only | No | No | No | Yes (Ansible runner) | Free / Open Source |
| **OpsPilot (Proposed)** | **Yes (All 4 environments)** | **Yes (`Node Exporter` + `cAdvisor`)** | **Yes (`IsolationForest`)** | **Yes (`Raven` Grounded NLP)** | **Yes (`ADMIN` Gate + `--check` + `AuditLog`)** | **Free / 100% Self-Hosted** |

### 2.3 OpsPilot's Key Contribution
OpsPilot bridges the gap between **observability** (Prometheus/cAdvisor), **intelligence** (Scikit-learn Isolation Forest + Raven NLP assistant), and **controlled action** (RBAC-gated Ansible playbooks) in a single Docker-packaged open-source platform—tailored especially so operators without deep DevOps/networking expertise can register targets, troubleshoot NAT/SSH connectivity, enable external analytics, and execute audited remediation safely.

---

## 3. Requirement Gathering and Software Requirements Specification (SRS) (7 Marks)

### 3.0 Requirement Gathering Approach & Evidence
Requirements were elicited through:
1. **Existing-System Gap Analysis:** Systematic evaluation of Prometheus, Grafana, Cockpit, Portainer, and Semaphore workflows to identify integration gaps between monitoring and remediation.
2. **Infrastructure Lab Observation:** Testing onboarding workflows on real VirtualBox Rocky Linux 9.8 VMs (`10.0.2.15` NAT vs Bridged networking) and Docker Compose containers (`opspilot-redis`, `prometheus`, `cadvisor`), capturing recurring user blockers (e.g., missing `ssh`/`sshpass`, NAT reachability confusion, missing target `node_exporter` instructions).
3. **Structured Operator Questionnaire / Interview Notes:** *(Attach signed observation sheet, interview responses, and VirtualBox/Prometheus setup screenshots alongside this README for Review 1 inspection.)*

---

### 3.1 Introduction
- **Purpose:** Define complete functional, non-functional, interface, stakeholder, and ML data specifications for the OpsPilot system.
- **Scope:** Covers backend REST microservices (`Django REST Framework`, `Celery`, `PostgreSQL`), monitoring collectors (`Prometheus`, `Node Exporter`, `cAdvisor`), ML anomaly engine, Raven conversational assistant, Ansible runner, and `React/TypeScript` web client.
- **Definitions & Acronyms:**  
  - `RBAC`: Role-Based Access Control (`ADMIN`, `OPERATOR`, `VIEWER`)  
  - `JWT`: JSON Web Token (`Bearer` authentication)  
  - `PromQL`: Prometheus Query Language  
  - `MTTR`: Mean Time to Resolution  
  - `SRS`: Software Requirements Specification  
  - `MVP`: Minimum Viable Product  
- **Intended Audience:** Academic reviewers/evaluators, project guide, backend/frontend developers, and infrastructure operators.

### 3.2 Overall Description
- **Product Perspective:** Self-contained 9-container Docker Compose control plane communicating with local Docker engines (via cAdvisor/TCP socket) and remote Linux/Proxmox/EC2 nodes (via SSH and Prometheus HTTP scraping).

```mermaid
flowchart LR
    UI["React + TypeScript Workbench / Landing UI"] --> API["Django 5.2 REST + SimpleJWT API"]
    API --> DB["PostgreSQL 16 (Inventory, Snapshots, Alerts, ML, Chat, AuditLog)"]
    API --> Redis["Redis 7 Broker"]
    Redis --> Worker["Celery Worker & Beat (30s Metrics, 60s ML, Ansible Runner)"]
    Worker --> Prom["Prometheus v3.5 + Node Exporter + cAdvisor"]
    Worker --> Targets["Remote VMs / Linux / EC2 (SSH + ansible-playbook)"]
```

- **User Classes:**
  1. **Administrator (`ADMIN`):** Full access—manage users/roles, create/delete resources & alert rules, trigger ML scans, approve/reject Ansible automation runs.
  2. **Infrastructure Operator (`OPERATOR`):** Register/ping resources, attach credentials, acknowledge/resolve alerts, run ML scans, query Raven Copilot, and *submit* Ansible requests (cannot self-approve execution).
  3. **Read-Only Viewer (`VIEWER`):** View dashboards, metrics, anomaly events, alert statuses, automation logs, and ask Raven Copilot; blocked from mutating state.
- **Operating Environment:** Docker Desktop / Linux Docker Engine (`postgres:16-alpine`, `redis:7-alpine`, `python:3.12-slim`, `node:20`, `prom/prometheus:v3.5.0`, `prom/node-exporter:v1.8.2`, `gcr.io/cadvisor/cadvisor:v0.49.1`); modern Chromium/Firefox/Edge browsers.
- **Assumptions & Constraints:**
  - Remote Linux/VM hosts run `sshd` and `python3` for SSH-based Ansible tasks; Docker containers on the compose network expose service ports reachable on the bridge network.
  - External LLM API keys (`OPENAI_API_KEY`) are optional; Raven must remain 100% functional offline via grounded Scikit-learn TF-IDF NLP synthesis.

### 3.3 Stakeholders and Users

| Stakeholder / Actor | Role Description | Key System Interactions |
|---|---|---|
| **System Administrator (`ADMIN`)** | Security & infrastructure approver | Full CRUD, approves/rejects queued Ansible playbooks, manages RBAC roles |
| **DevOps Operator (`OPERATOR`)** | Day-to-day monitoring & troubleshooting | Registers VMs/containers, attaches credentials, triages alerts/anomalies, submits playbook requests |
| **Viewer / Stakeholder (`VIEWER`)** | Auditor, student observer, or manager | Read-only telemetry dashboards, anomaly reports, and `AuditLog` inspection |
| **Managed Target Node** | Linux server, Proxmox VM, EC2, or Docker container | Emits `Node Exporter`/`cAdvisor` telemetry and receives inspected/approved Ansible checks |
| **Faculty Evaluator / Project Guide** | Academic reviewer (`PMC2527`) | Evaluates SRS traceability, engineering rigor, and live prototype demonstration |

### 3.4 Functional Requirements

#### Accounts & RBAC (`apps.accounts`)
- **FR-1:** The system shall allow users to register with username, email, password, department, and role (`ADMIN`, `OPERATOR`, `VIEWER`) and authenticate via JWT access/refresh tokens (`POST /api/v1/auth/register/`, `POST /api/v1/auth/token/`).
- **FR-2:** The system shall enforce role-based access permissions across all endpoints (`VIEWER` restricted to `GET` safe methods; `OPERATOR` permitted inventory/alert writes and automation submissions; `ADMIN` exclusively permitted resource deletion and automation approval/rejection).
- **FR-3:** The frontend shall automatically refresh expired JWT access tokens using `/api/v1/auth/token/refresh/` or redirect unauthenticated users to `/login`.

#### Infrastructure Inventory & Credentials (`apps.inventory`)
- **FR-4:** Authorized users (`OPERATOR`, `ADMIN`) shall register, update, filter (`type`, `status`, `search`), and ping infrastructure resources categorized as `LINUX_SERVER`, `PROXMOX_VM`, `DOCKER_CONTAINER`, or `AWS_EC2`, including IP/hostname, SSH port, OS info, and hardware allocation.
- **FR-5:** Authorized users shall attach or update `PASSWORD`, `SSH_KEY`, or `API_TOKEN` credentials for a resource directly via the `+ Add Resource` UI (`POST /api/v1/inventory/resources/<id>/credentials/`) without exposing secrets in API responses or logs.

#### Telemetry Monitoring & Alerting (`apps.monitoring`, `apps.alerts`)
- **FR-6:** The monitoring service shall query Prometheus PromQL endpoints for real-time host CPU %, Memory %, Disk %, Network RX/TX, 1m load average, uptime, and cAdvisor container metrics (`/api/v1/monitoring/live/`, `/api/v1/monitoring/containers/`).
- **FR-7:** A Celery Beat task shall collect and persist `MetricSnapshot` records every `30 seconds` for `local-host` and all active `PrometheusTarget` entries, updating `Resource.status` (`ONLINE`, `WARNING`, `CRITICAL`, `OFFLINE`).
- **FR-8:** Users shall define metric threshold rules (`AlertRule`) with comparison operators (`GT`, `GTE`, `LT`, `LTE`, `EQ`) and severity (`CRITICAL`, `WARNING`, `INFO`); the evaluator shall trigger `Alert` and `Incident` records and support `ACTIVE` → `ACKNOWLEDGED` → `RESOLVED` transitions.

#### ML Anomaly Detection (`apps.anomaly`)
- **FR-9:** The anomaly engine shall train a Scikit-learn `IsolationForest` pipeline (`StandardScaler` + `IsolationForest(n_estimators=100, contamination=0.08)`) over the last `24 hours` of 5-feature `MetricSnapshot` history and persist learned per-metric baseline bounds in `AnomalyModel`.
- **FR-10:** Both periodic `60-second` Celery Beat scans and manual `POST /api/v1/anomaly/scan/` triggers shall score latest snapshots, flag outliers (`prediction == -1` or `score < 0`) with a `3-minute` deduplication guard, and allow `OPERATOR`/`ADMIN` acknowledgment (`POST /api/v1/anomaly/events/<id>/acknowledge/`).

#### Raven AI Troubleshooting Assistant (`apps.assistant`)
- **FR-11:** The assistant shall maintain user-scoped `ConversationSession` and `ChatMessage` records with persisted `evidence_context` and `suggested_action` metadata.
- **FR-12:** Using Scikit-learn `TfidfVectorizer` intent classification and live database inspection, Raven shall answer onboarding questions (Rocky/Ubuntu/Proxmox/Docker/EC2 registration, VirtualBox NAT vs Bridged setup, external `node_exporter` installation) and diagnostic queries grounded strictly in observed metrics, containers, alerts, and anomalies.
- **FR-13:** The Workbench `CopilotPane` shall display copyable code blocks, clickable follow-up chips, one-click diagnostic handoff from `AnomalyView` (`Diagnose`), and direct navigation chips to target tabs.

#### Approval-Gated Ansible Automation (`apps.automation`)
- **FR-14:** Only whitelisted YAML playbooks stored inside `backend/playbooks/` (`host-health-check.yml`, `container-diagnostics.yml`, `service-health-check.yml`, `safe-disk-cleanup.yml`, `service-restart.yml`) shall be selectable; path traversal and shell metacharacters in parameters shall be rejected.
- **FR-15:** `OPERATOR` and `ADMIN` users shall submit `AutomationRequest` records specifying target resource, sanitized parameters, justification, and `--check` dry-run mode (enabled by default), starting in `PENDING_APPROVAL` state.
- **FR-16:** Only `ADMIN` users shall approve or reject pending requests (`403 Forbidden` for `OPERATOR`/`VIEWER`), triggering Ansible execution via SSH (for VMs/servers with fast `2.5s` TCP pre-flight check and `Credential` injection) or `container_proxy` mode (for `DOCKER_CONTAINER` resources using cAdvisor + TCP port probes).
- **FR-17:** The backend shall block mutating host playbooks (`safe-disk-cleanup`, `service-restart`) against non-SSH `DOCKER_CONTAINER` targets with HTTP `400 Bad Request`.
- **FR-18:** Every executed playbook shall persist an immutable `AutomationExecutionAudit` storing command preview, `return_code`, secret-redacted `stdout`/`stderr`, and execution time (`duration_ms`).

### 3.5 Non-Functional Requirements

| ID | Category | Measurable Specification |
|---|---|---|
| **NFR-1** | Performance | REST inventory, alert, and live telemetry queries shall respond within `<= 500 ms` under normal local load (`<= 50` targets); SSH unreachable pre-flight TCP checks shall fail fast within `<= 3.0 seconds`. |
| **NFR-2** | AI Response Time | Grounded TF-IDF + PostgreSQL/Prometheus Raven Copilot replies shall return within `<= 3.0 seconds` without external API keys. |
| **NFR-3** | Security & Secrets | Passwords and SSH secrets shall never be serialized in list/detail REST responses or stored unredacted in `AutomationExecutionAudit`; `JWT` access tokens expire in `4 hours` with `7-day` refresh rotation. |
| **NFR-4** | Safety / Access Control | Zero shell execution without `ADMIN` approval (`HTTP 403` enforced server-side); playbook paths strictly validated against `PLAYBOOKS_DIR`; temporary SSH key files written at `0o600` and deleted in `finally` blocks. |
| **NFR-5** | Reliability | Periodic background collection (`30s`) and anomaly detection (`60s`) shall run asynchronously via Celery Beat + Redis and gracefully fall back to the latest `MetricSnapshot` if Prometheus is temporarily unreachable. |
| **NFR-6** | Usability & Accessibility | Full Light and Dark theme support across Landing, Auth, and IDE Workbench views; interactive animations paused under `prefers-reduced-motion: reduce`; onboarding hints integrated inline inside `+ Add Resource`. |
| **NFR-7** | Compatibility | Verified on Docker Compose v2 (`Windows Docker Desktop` and `Linux`), Chrome/Edge/Firefox viewports (`375px` mobile to `1920px` desktop), and Python `3.9+` managed Linux nodes (`Rocky Linux 9`, `Ubuntu`). |

### 3.6 Primary Use Cases

| ID | Use Case | Primary Actor | Flow Summary | Expected Outcome |
|---|---|---|---|---|
| **UC-1** | Register & Onboard Rocky Linux VM | Operator / Admin | User opens `+ Add Resource`, copies discovery command, enters NAT/Bridged IP/hostname, SSH Port, hardware specs, and optional SSH credentials + exporter URL. | `Resource`, `Credential`, and `PrometheusTarget` saved cleanly in PostgreSQL. |
| **UC-2** | Live Metrics & Threshold Alerting | System (Celery Beat) / Operator | Celery scrapes `node-exporter`/`cadvisor` every `30s`, evaluates `AlertRule`s, raises `ACTIVE` alert; Operator acknowledges/resolves incident in Workbench. | Real-time charts populated; alert lifecycle audited with user & timestamps. |
| **UC-3** | ML Anomaly Scan & Diagnosis | Operator / Admin | Celery (`60s`) or user (`Run ML Scan`) fits `IsolationForest` on snapshots, flags drifting metric, and user clicks **Diagnose** to open Raven Copilot. | `AnomalyEvent` persisted with score & expected band; Raven explains root cause. |
| **UC-4** | Beginner Setup Query in Raven | Operator / Viewer | User asks *"What do I run externally for analytics and anomaly detection?"* in Raven Copilot. | Raven returns TF-IDF matched guide, copyable `node_exporter` bash & YAML snippet, and clickable navigation chip. |
| **UC-5** | Approval-Gated Ansible Execution | Operator + Admin | Operator stages `Runtime Memory Diagnostics` (`--check`); Admin approves request (`Operator` approval blocked `403`); Ansible runs via SSH or cAdvisor proxy. | `AutomationRequest` transitions to `SUCCESS`; `AuditLog` modal displays real `stdout` & `rc=0`. |

### 3.7 External Interface Requirements
- **User Interface:** Responsive React + TypeScript Single Page Application (`http://localhost:5173`) comprising a public product Showcase/Landing page (`/`), JWT Login/Register pages (`/login`, `/register`), and a multi-tab Workbench (`/app/dashboard`, `/app/inventory`, `/app/monitoring`, `/app/anomaly`, `/app/alerts`, `/app/automation`, `/app/settings`) with collapsible Raven Copilot drawer.
- **Hardware Interface:** Minimum `4 GB` RAM (recommended `8 GB`), `2+` vCPUs, `10 GB` free storage for Docker images/TSDB volumes; network interface capable of reaching managed Linux/Proxmox/EC2 nodes.
- **Software Interface:** `PostgreSQL 16`, `Redis 7`, `Prometheus v3.5` HTTP API (`/api/v1/query`, `/query_range`, `/targets`), `Node Exporter v1.8.2` (`:9100/metrics`), `cAdvisor v0.49.1` (`:8080/metrics`), OpenSSH (`openssh-client` + `sshpass`), and OpenAPI/Swagger UI (`/api/docs/`).
- **Data Inputs & Outputs:**
  - *Inputs:* User JSON payloads, Prometheus gauge/counter time series, remote SSH command facts, natural-language chat queries.
  - *Outputs:* Structured JSON REST responses, `MetricSnapshot` historical series, `AnomalyEvent` score records, Markdown/code-block AI responses, and `AutomationExecutionAudit` logs.

### 3.8 AI & Machine Learning Data Specification (Applied ML Requirement)
- **Data Sources:** Continuous telemetry snapshots scraped from Prometheus `node_exporter` (`local-host` and registered remote `PrometheusTarget`s) stored in `monitoring_metricsnapshot`.
- **Feature Vector (5 Dimensions):** `[cpu_utilization_pct, memory_utilization_pct, disk_utilization_pct, network_rx_bps, network_tx_bps]`.
- **Preprocessing & Warm-up:** Standardized via `StandardScaler`; cold-start z-score fallback used when `< 8` samples exist, switching automatically to `IsolationForest(n_estimators=100, contamination=0.08, random_state=42)` once `>= 8` snapshots accumulate over the `24h` window.
- **Evaluation Metrics:**
  - Signed normalized `decision_function` normality score (`[-1.0, 1.0]`, outlier when `< 0` or `predict == -1`).
  - Per-metric deviation against learned `[mean - 2σ, mean + 2σ]` baseline bounds (with minimum spread floor `3.0%` to suppress false positives on flat idle signals and a `3-minute` deduplication window per `(source_label, metric_name)`).
  - For Raven TF-IDF intent classifier: cosine similarity over unigram/bigram corpus vectors combined with domain phrase boosts and grounded verification (zero fabricated numbers outside live DB/Prometheus context).

---

## 4. Project Plan, Feasibility, and Risk Management (4 Marks)

### 4.1 Phases and Milestones

| Phase | Deliverables & Engineering Activities | Status | Target Milestone / Review Window |
|---|---|---|---|
| **Phase 1: Foundation & Architecture** | Requirement study, SRS, ER schema (`DATABASE_DESIGN.md`), 9-service Docker Compose scaffold, core Django health/overview & Swagger APIs | Completed (`96f8f9a`) | **Review 1** `[Insert Date]` |
| **Phase 2: Auth, RBAC & Inventory** | Custom `User` RBAC (`ADMIN`/`OPERATOR`/`VIEWER`), SimpleJWT auth flow, hybrid `Resource` CRUD/ping & credential models, Workbench UI | Completed (`057b9c1`, `37fde0d`) | **Pre-Review 2** `[Insert Date]` |
| **Phase 3: Telemetry & Alerting** | Prometheus + Node Exporter + cAdvisor wiring, `MetricSnapshot` Celery Beat pipeline (`30s`), threshold `AlertRule`/`Alert`/`Incident` engine | Completed (`0b181c3`, `8632f97`) | **Review 2** `[Insert Date]` |
| **Phase 4: Anomaly Detection & Raven AI** | Scikit-learn `IsolationForest` pipeline (`60s`), `AnomalyView`, TF-IDF Raven Copilot assistant (`CopilotPane`) + guided VM/analytics onboarding + landing UI polish | Completed (`d6b9c4e`, `2b5d7f7`) | **Pre-Review 3** `[Insert Date]` |
| **Phase 5: Approval-Gated Ansible Automation** | Whitelisted YAML playbooks (`host`, `container`, `service`, `cleanup`, `restart`), SSH/cAdvisor hybrid transport, RBAC `ADMIN` gate, immutable `AuditLog` UI | Completed (`c622252`, `daee703`, `df63907`) | **Review 3 / Pre-Final** `[Insert Date]` |
| **Phase 6: Final QA, Documentation & Defense** | End-to-end integration validation across Rocky Linux VM & Docker containers, final project report formatting, viva demo preparation | Ongoing | **Final Submission** `[Insert Date]` |

### 4.2 Tools and Technologies with Justifications

| Layer | Selected Technology (Verified Versions) | Justification |
|---|---|---|
| **Backend API** | Python 3.12, `Django >= 5.2`, `Django REST Framework >= 3.16` | Rapid modular app isolation (`accounts`, `inventory`, `monitoring`, `alerts`, `anomaly`, `assistant`, `automation`), built-in ORM migrations, Django Admin, and OpenAPI schema generation (`drf-spectacular`). |
| **Authentication** | `djangorestframework-simplejwt >= 5.3` | Stateless `Bearer` JWT tokens with short access lifetime (`4h`) and refresh rotation suited for SPA + Postman testing. |
| **Database & Broker** | `PostgreSQL 16 Alpine`, `Redis 7 Alpine` | PostgreSQL reliably stores relational RBAC/inventory/audit tables alongside JSONB/time-indexed metric snapshots; Redis powers low-latency Celery task queues. |
| **Async Scheduler** | `Celery >= 5.5` + `Celery Beat` | Decouples periodic `30s` metric scraping, `60s` ML training/scoring, and long-running `ansible-playbook` subprocesses from web API threads. |
| **Monitoring & Exporters** | `Prometheus v3.5.0`, `Node Exporter v1.8.2`, `cAdvisor v0.49.1` | Industry-standard pull-based metric collection providing rich host and per-container CPU/RAM/Disk/Network telemetry with zero licensing cost. |
| **ML & NLP Engine** | `scikit-learn >= 1.5`, `numpy >= 2.0` | Proven `IsolationForest`, `StandardScaler`, and `TfidfVectorizer` implementations executing fast locally on CPU without heavy GPU infrastructure. |
| **Automation Engine** | `ansible-core >= 2.17`, `openssh-client`, `sshpass` | Agentless SSH execution (`--check` dry-run native support) plus `local` proxy execution for Docker containers. |
| **Frontend UI** | `React`, `TypeScript`, `Vite`, `lucide-react`, `framer-motion` | Strong compile-time type safety across complex telemetry/RBAC contracts and fast HMR development in Docker. |

### 4.3 Feasibility Analysis
- **Technical Feasibility:** High. Every stack component runs cleanly inside a single multi-container `docker-compose` stack on standard student laptops (`4+` CPU cores, `8 GB` RAM) and integrates natively with VirtualBox VMs (via Bridged or NAT port forwarding) and local Docker containers.
- **Economic Feasibility:** High. Built entirely on free, open-source software (`Django`, `PostgreSQL`, `Redis`, `Prometheus`, `Scikit-learn`, `Ansible`, `React`), incurring **₹0** software or SaaS licensing costs.
- **Operational Feasibility:** High. Built-in Light/Dark UI, role-based guardrails (`ADMIN` approval gate + `--check` defaults), inline credential/exporter inputs in `+ Add Resource`, and Raven's guided setup assistant make day-to-day operation accessible even to non-expert operators.

### 4.4 Risk Assessment and Mitigation

| Risk | Likelihood | Impact | Mitigation Strategy |
|---|---|---|---|
| **VM NAT Isolation (`10.0.2.15`) blocks SSH/Prometheus from Docker** | High | Medium | Implemented automatic fallback hints, `ssh_port` configurability, NAT `2222→22` guide inside `+ Add Resource`, and Raven networking diagnostics (`host.docker.internal`). |
| **Slim containers missing CLI tools (`ssh`, `sshpass`, `free`, `pgrep`, `systemctl`)** | High | High | Installed `openssh-client` + `sshpass` in [Dockerfile](file:///E:/PROJECTS/OpsPilot/opspilot-docker-starter/backend/Dockerfile); added `/proc` fallbacks + native Ansible memory facts + `container_proxy` cAdvisor telemetry mode. |
| **Cold-start ML false positives when snapshot count is low** | Medium | Low | Enforced `>= 8` snapshot warm-up threshold before fitting `IsolationForest`, minimum `3.0%` baseline spread floor, and `3-minute` anomaly deduplication. |
| **Unauthorized or destructive playbook execution** | Low | High | Server-side `IsAdmin` permission on `/approve/`, playbook filename whitelist validation, strict regex parameter sanitization, and secret masking in `AuditLog`. |
| **Schedule overrun across 5 full-stack modules** | Medium | Medium | Incremental phased delivery (`Phase 1` → `Phase 5`) keeping every phase independently demoable and tested via Swagger/DRF `APIClient` and `vite build`. |

### 4.5 Work Division
*(Adjust names/splits if presenting as a team; if individual, retain single-owner attribution.)*
- **Member 1 (`[Student Name]`):** Full-stack architecture, Django REST modules (`accounts`, `inventory`, `monitoring`, `alerts`, `anomaly`, `assistant`, `automation`), Celery pipelines, Prometheus/Docker integration, React/TypeScript Workbench + Landing UI, and end-to-end testing on Rocky Linux VM & Docker containers.

---

## 5. References
1. F. T. Liu, K. M. Ting, and Z.-H. Zhou, *"Isolation Forest,"* in *Proc. 2008 Eighth IEEE International Conference on Data Mining (ICDM)*, Pisa, Italy, 2008, pp. 413–422.
2. Django Software Foundation, *Django 5.2 Documentation*, https://docs.djangoproject.com/en/5.2/
3. Encode OSS, *Django REST Framework Documentation*, https://www.django-rest-framework.org/
4. Prometheus Authors, *Prometheus Overview & Exporter Documentation (Node Exporter & cAdvisor)*, https://prometheus.io/docs/
5. Red Hat, Inc., *Ansible Core Documentation (`ansible-playbook` & Check Mode)*, https://docs.ansible.com/ansible/latest/
6. F. Pedregosa et al., *Scikit-learn: Machine Learning in Python (`IsolationForest`, `TfidfVectorizer`)*, *JMLR*, vol. 12, pp. 2825–2830, 2011, https://scikit-learn.org/stable/
7. PostgreSQL Global Development Group, *PostgreSQL 16 Documentation*, https://www.postgresql.org/docs/16/
8. IEEE Std 830-1998 / ISO/IEC/IEEE 29148, *Recommended Practice for Software Requirements Specifications (SRS)*.

---

## 6. Review 1 Submission Checklist
- [x] **Problem Definition (5 Marks):** Problem statement, affected users, significance, area, 5 measurable objectives, and explicit In-Scope / Out-of-Scope table written.
- [x] **Existing-System / Literature Study (4 Marks):** 5 related systems + Isolation Forest paper analyzed with strengths, limitations, comparison table, and clear OpsPilot contribution.
- [x] **Requirement Gathering & SRS (7 Marks):** Stakeholders, user classes, `FR-1`..`FR-18`, measurable `NFR-1`..`NFR-7`, `UC-1`..`UC-5`, external interfaces, and ML data specifications complete.
- [ ] **Proof of Requirement Gathering Attached:** Print/attach interview notes, questionnaire observations, or VirtualBox/Admin setup screenshots before entering Review 1.
- [x] **Project Plan & Feasibility (4 Marks):** Milestones table, justified stack versions, technical/economic/operational feasibility, risk register, and Review 1–3 timeline ready *(fill in your exact college review dates and Student Name / Register No. above)*.
- [x] **Originality & References:** All sections authored directly for OpsPilot with cited technical and academic references.
