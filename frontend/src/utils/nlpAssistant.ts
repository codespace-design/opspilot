export interface NlpLinkChip {
  label: string;
  sectionId: string;
}

export interface NlpBulletItem {
  lead: string;
  text: string;
}

export interface NlpTable {
  headers: [string, string];
  rows: Array<[string, string]>;
}

export interface NlpResponse {
  intent: string;
  confidence: 'High' | 'Medium' | 'General';
  entities: string[];
  title: string;
  intro: string;
  linkChip?: NlpLinkChip;
  bullets: NlpBulletItem[];
  table?: NlpTable;
  closingNote: string;
  targetSection?: string;
  targetLabel?: string;
  suggestedFollowups: string[];
  /** Compact plain answer for narrow cards */
  answer: string;
}

interface IntentRule {
  id: string;
  label: string;
  keywords: string[];
  synonyms: Record<string, string[]>;
  entities: string[];
  title: string;
  intro: string;
  linkChip: NlpLinkChip;
  bullets: NlpBulletItem[];
  table?: NlpTable;
  closingNote: string;
  followups: string[];
}

const STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'is',
  'are',
  'was',
  'were',
  'how',
  'what',
  'why',
  'when',
  'where',
  'does',
  'do',
  'can',
  'will',
  'with',
  'for',
  'and',
  'or',
  'of',
  'to',
  'in',
  'on',
  'me',
  'about',
  'tell',
  'explain',
  'show',
  'use',
  'work',
  'works',
]);

const INTENT_RULES: IntentRule[] = [
  {
    id: 'what_is_opspilot',
    label: 'OpsPilot Platform Overview',
    keywords: ['opspilot', 'overview', 'platform', 'purpose', 'grafana', 'control', 'plane', 'hybrid', 'unify'],
    synonyms: {
      summary: ['overview', 'opspilot'],
      tool: ['platform', 'opspilot'],
      difference: ['grafana', 'opspilot'],
    },
    entities: ['Hybrid Control Plane', 'Prometheus Telemetry', 'Ansible Automation'],
    title: 'What is OpsPilot?',
    intro:
      'OpsPilot is a unified hybrid infrastructure control plane for discovering, monitoring, diagnosing, and safely automating compute environments from one workspace.',
    linkChip: { label: 'About Architecture', sectionId: 'architecture' },
    bullets: [
      {
        lead: 'Unified Inventory',
        text: 'Tracks bare-metal Linux servers, Proxmox VMs, Docker containers, and AWS EC2 instances in one catalog.',
      },
      {
        lead: 'Real-Time Telemetry',
        text: 'Scrapes Node Exporter and cAdvisor via Prometheus while saving periodic snapshots in PostgreSQL 16.',
      },
      {
        lead: 'Anomaly & Alert Intelligence',
        text: 'Combines configurable threshold rules with Scikit-learn Isolation Forest outlier detection.',
      },
      {
        lead: 'Approval-Gated Ansible',
        text: 'Requires RBAC-verified operator approval before executing remediation playbooks.',
      },
    ],
    table: {
      headers: ['Layer', 'Primary Stack'],
      rows: [
        ['Control Plane', 'React, TypeScript, Django REST, JWT & RBAC'],
        ['Telemetry Pipeline', 'Prometheus, Node Exporter, cAdvisor, PostgreSQL 16, Celery'],
        ['Execution Plane', 'Linux, Proxmox VE, Docker, AWS EC2, Ansible'],
      ],
    },
    closingNote:
      'In short, OpsPilot connects hybrid observability directly to safe, human-approved operational action.',
    followups: [
      'How does Proxmox VM monitoring work?',
      'Does AI execute Ansible automatically?',
      'How does Isolation Forest detect anomalies?',
    ],
  },
  {
    id: 'anomaly',
    label: 'Anomaly Detection (Isolation Forest)',
    keywords: ['anomaly', 'anomalies', 'isolation', 'forest', 'sklearn', 'scikit', 'outlier', 'unusual', 'spike'],
    synonyms: {
      abnormal: ['anomaly', 'unusual'],
      deviation: ['anomaly', 'outlier'],
      ml: ['scikit', 'isolation', 'forest'],
    },
    entities: ['Scikit-learn', 'Isolation Forest', 'PostgreSQL 16'],
    title: 'How Isolation Forest Anomaly Detection Works',
    intro:
      'OpsPilot applies Scikit-learn Isolation Forest on periodic infrastructure metric snapshots stored in PostgreSQL 16 to flag unusual host and container patterns beyond static thresholds.',
    linkChip: { label: 'Intelligence Showcase', sectionId: 'intelligence' },
    bullets: [
      {
        lead: 'Snapshot History',
        text: 'Celery Beat persists multi-dimensional telemetry snapshots cleanly into PostgreSQL 16.',
      },
      {
        lead: 'Unsupervised Outlier Scoring',
        text: 'Isolation Forest isolates unusual CPU, memory, or workload shifts without needing hand-tuned static limits for every single pattern.',
      },
      {
        lead: 'Incident Context',
        text: 'Anomalies enrich active incidents alongside AI Copilot diagnostics for operator review.',
      },
    ],
    closingNote:
      'This client-side NLP preview answers documentation queries today; the full telemetry-connected AI engine arrives next phase.',
    followups: [
      'What happens after an alert fires?',
      'Where are telemetry metrics stored?',
    ],
  },
  {
    id: 'automation',
    label: 'Approval-Gated Ansible Automation',
    keywords: ['ansible', 'automation', 'playbook', 'execute', 'remediation', 'approve', 'approval', 'auto', 'run', 'safe'],
    synonyms: {
      autofix: ['automation', 'remediation', 'approve'],
      heal: ['remediation', 'ansible'],
      permission: ['approve', 'rbac'],
      shell: ['playbook', 'ansible'],
    },
    entities: ['Ansible Runner', 'RBAC Approval Gate', 'AuditLog'],
    title: 'Approval-Gated Ansible Automation',
    intro:
      'OpsPilot never lets AI execute privileged operations blindly. Every remediation workflow passes explicit human operator review and role-based authorization.',
    linkChip: { label: 'Automation Workbench', sectionId: 'automation' },
    bullets: [
      {
        lead: 'Human Review First',
        text: 'AI surfaces a diagnostic brief and suggested playbook, paused safely for operator inspection.',
      },
      {
        lead: 'Role-Based Access Control',
        text: 'Only authenticated Admin or Operator roles can approve and trigger predefined playbooks.',
      },
      {
        lead: 'Full Execution Auditability',
        text: 'Tracks task status along with recorded stdout, stderr, timestamps, and approving user identity.',
      },
    ],
    table: {
      headers: ['Step', 'Responsibility'],
      rows: [
        ['1. Recommend', 'AI Copilot & Alert rules surface remediation candidate'],
        ['2. Approve', 'Operator verifies host target & unlocks Ansible gate'],
        ['3. Execute & Audit', 'Ansible runs scoped playbook and saves immutable logs'],
      ],
    },
    closingNote:
      'Human-in-the-loop control prevents unreviewed changes against production Linux hosts or VMs.',
    followups: [
      'What is OpsPilot?',
      'Show the 4 architecture layers',
    ],
  },
  {
    id: 'proxmox',
    label: 'Proxmox VE Virtualization',
    keywords: ['proxmox', 'vm', 'vms', 'virtual', 'machine', 'machines', 'kvm', 'hypervisor', 'guest'],
    synonyms: {
      qemu: ['proxmox', 'vm'],
      virtualization: ['proxmox', 'hypervisor'],
    },
    entities: ['Proxmox VE API', 'Django Integration', 'Guest VMs'],
    title: 'Proxmox VE & Virtual Machine Visibility',
    intro:
      'OpsPilot integrates directly with the Proxmox VE API through Django so physical hypervisors and their guest VMs stay synchronized in one inventory.',
    linkChip: { label: 'Capabilities', sectionId: 'capabilities' },
    bullets: [
      {
        lead: 'VM Discovery & State',
        text: 'Enumerates guest VMs (`PROXMOX_VM`) and tracks online/warning/offline health states.',
      },
      {
        lead: 'Host-to-VM Relationships',
        text: 'Maps virtual machines cleanly back to their backing hypervisor and allocated compute resources.',
      },
      {
        lead: 'Unified Console Access',
        text: 'Inspect VM behavior right beside bare-metal Linux servers, Docker containers, and AWS EC2.',
      },
    ],
    closingNote:
      'Proxmox integrates via Proxmox VE API + Django rather than requiring Node Exporter inside every hypervisor step.',
    followups: [
      'How are Docker containers monitored?',
      'How does AWS EC2 integrate?',
    ],
  },
  {
    id: 'docker',
    label: 'Docker & cAdvisor Containers',
    keywords: ['docker', 'container', 'containers', 'cadvisor', 'pod', 'microservice', 'workload'],
    synonyms: {
      compose: ['docker', 'container'],
      image: ['docker', 'container'],
    },
    entities: ['Docker', 'cAdvisor', 'Prometheus'],
    title: 'Container Monitoring via cAdvisor',
    intro:
      'OpsPilot monitors Docker workloads by pairing cAdvisor per-container telemetry with Prometheus scrapes.',
    linkChip: { label: 'Capabilities', sectionId: 'capabilities' },
    bullets: [
      {
        lead: 'Container Discovery',
        text: 'Catalogs active microservice containers (`DOCKER_CONTAINER`) across your Docker host.',
      },
      {
        lead: 'Resource Utilization',
        text: 'Tracks CPU and working-set memory consumption, container health, and network I/O streams.',
      },
    ],
    closingNote:
      'All container metrics correlate cleanly inside Prometheus alongside host telemetry.',
    followups: [
      'How does Linux monitoring work?',
      'What does Prometheus collect?',
    ],
  },
  {
    id: 'linux',
    label: 'Linux Bare-Metal & Node Exporter',
    keywords: ['linux', 'server', 'servers', 'host', 'node', 'exporter', 'physical', 'baremetal', 'ssh', 'disk', 'network'],
    synonyms: {
      ubuntu: ['linux', 'host'],
      debian: ['linux', 'host'],
      hardware: ['physical', 'linux'],
    },
    entities: ['Linux', 'Node Exporter', 'Prometheus'],
    title: 'Linux Server Monitoring & Telemetry',
    intro:
      'Physical and virtual Linux servers stream host-level CPU, memory, disk, and network utilization directly into Prometheus via Node Exporter.',
    linkChip: { label: 'Capabilities', sectionId: 'capabilities' },
    bullets: [
      {
        lead: 'Host Inventory (`LINUX_SERVER`)',
        text: 'Stores hostname, IP, SSH port, region/DC, and compute hardware specs in PostgreSQL.',
      },
      {
        lead: 'Real-Time Health & Alerting',
        text: 'Threshold rules continuously evaluate incoming metrics to flag degraded nodes promptly.',
      },
    ],
    closingNote:
      'Pairs seamlessly with approval-gated Ansible playbooks over SSH when remediation is needed.',
    followups: [
      'How does Ansible execute safely?',
      'How are Proxmox VMs tracked?',
    ],
  },
  {
    id: 'aws',
    label: 'AWS EC2 Cloud Integration',
    keywords: ['aws', 'ec2', 'cloud', 'boto3', 'instance', 'instances', 'region', 'vpc'],
    synonyms: {
      amazon: ['aws', 'ec2'],
      public: ['cloud', 'aws'],
    },
    entities: ['AWS', 'EC2', 'Boto3'],
    title: 'AWS EC2 Hybrid Cloud Integration',
    intro:
      'OpsPilot connects to AWS EC2 through Boto3 so cloud instances appear right beside on-prem Linux servers, Proxmox VMs, and Docker containers.',
    linkChip: { label: 'Capabilities', sectionId: 'capabilities' },
    bullets: [
      {
        lead: 'Instance Discovery & State',
        text: 'Fetches active EC2 instances, regions, public/private IPs, and runtime states via Boto3.',
      },
      {
        lead: 'Unified Control Plane',
        text: 'Avoid switching between AWS consoles and local tools for cross-environment operations.',
      },
    ],
    closingNote:
      'All cloud resource metadata lives inside the same unified inventory model.',
    followups: [
      'What is OpsPilot?',
      'Show the 4 architecture layers',
    ],
  },
  {
    id: 'prometheus',
    label: 'Telemetry & Alerts Pipeline',
    keywords: ['prometheus', 'telemetry', 'metric', 'metrics', 'alert', 'alerts', 'threshold', 'celery', 'redis', 'postgres', 'snapshot'],
    synonyms: {
      scrape: ['prometheus', 'metrics'],
      incident: ['alert', 'alerts', 'threshold'],
      database: ['postgres', 'snapshot'],
    },
    entities: ['Prometheus', 'Celery Beat', 'Redis', 'PostgreSQL 16'],
    title: 'Telemetry & Threshold Alert Pipeline',
    intro:
      'OpsPilot combines real-time Prometheus scraping with periodic Celery Beat snapshot persistence in PostgreSQL 16.',
    linkChip: { label: 'Architecture', sectionId: 'architecture' },
    bullets: [
      {
        lead: 'Prometheus + Exporters',
        text: 'Collects Node Exporter (:9100) and cAdvisor (:8080) time-series streams continuously.',
      },
      {
        lead: 'Celery + Redis Scheduling',
        text: 'Periodically captures resource snapshots and evaluates configured threshold alert rules.',
      },
      {
        lead: 'Incident Lifecycle',
        text: 'Manages incident progression cleanly through ACTIVE, ACKNOWLEDGED, and RESOLVED states.',
      },
    ],
    closingNote:
      'Retained snapshots also feed Scikit-learn Isolation Forest anomaly checks.',
    followups: [
      'How does Isolation Forest work?',
      'Does AI auto-execute fixes?',
    ],
  },
  {
    id: 'architecture',
    label: 'Hybrid Control & Data Plane Architecture',
    keywords: ['architecture', 'layer', 'layers', 'control', 'plane', 'stack', 'react', 'django', 'jwt', 'rbac', 'auth'],
    synonyms: {
      backend: ['django', 'control'],
      frontend: ['react', 'control'],
      security: ['jwt', 'rbac'],
    },
    entities: ['React + TypeScript', 'Django REST', 'JWT + RBAC'],
    title: 'Four-Layer Hybrid Architecture',
    intro:
      'OpsPilot cleanly separates its Control Plane interface from the Telemetry Pipeline, Intelligence Engine, and hybrid Execution Plane.',
    linkChip: { label: 'View Architecture', sectionId: 'architecture' },
    bullets: [
      {
        lead: 'Control Plane',
        text: 'React + TypeScript UI backed by Django REST Framework, JWT auth, and 3-role RBAC.',
      },
      {
        lead: 'Telemetry & Intelligence',
        text: 'Prometheus, Node Exporter, cAdvisor, PostgreSQL 16, Celery, Threshold Engine & Isolation Forest.',
      },
      {
        lead: 'Execution Plane',
        text: 'Linux, Proxmox VE, Docker, AWS EC2, and approval-gated Ansible automation.',
      },
    ],
    closingNote:
      'Distinct collector paths prevent misrepresenting API integrations as Prometheus exporters.',
    followups: [
      'How do I try OpsPilot for free?',
      'What role controls Ansible execution?',
    ],
  },
  {
    id: 'ai_roadmap',
    label: 'OpsPilot NLP & Next-Phase AI',
    keywords: ['ai', 'copilot', 'nlp', 'chatbot', 'chat', 'llm', 'phase', 'diagnose', 'troubleshooting', 'assistant'],
    synonyms: {
      bot: ['chatbot', 'assistant'],
      model: ['ai', 'llm'],
      future: ['phase'],
    },
    entities: ['Client-Side NLP', 'Core AI Copilot (Next Phase)'],
    title: 'OpsPilot NLP Assistant & Core AI Roadmap',
    intro:
      'This interactive landing assistant uses a deterministic client-side NLP tokenizer and entity classifier right now; your core telemetry-connected AI Copilot is scheduled for the next phase.',
    linkChip: { label: 'AI Capabilities', sectionId: 'intelligence' },
    bullets: [
      {
        lead: 'Current NLP Module',
        text: 'Tokenizes natural-language questions, expands synonyms, scores architectural intents, and links directly to relevant sections.',
      },
      {
        lead: 'Next-Phase Core AI',
        text: 'Ingests live Prometheus metrics, alert context, and host state to provide deep contextual incident diagnosis inside the workspace.',
      },
    ],
    closingNote:
      'Zero fake telemetry or autonomous shell mutations—every recommendation remains strictly operator-reviewed.',
    followups: [
      'What is OpsPilot?',
      'How do I add a Linux VM and get analytics?',
    ],
  },
  {
    id: 'resource_onboarding',
    label: 'Adding VMs, Servers & Credentials',
    keywords: ['add', 'resource', 'rocky', 'ubuntu', 'register', 'vm', 'ssh', 'credential', '10.0.2.15', 'virtualbox', 'nat', 'node_exporter'],
    synonyms: {
      connect: ['add', 'register'],
      machine: ['resource', 'vm'],
      server: ['resource', 'rocky'],
      analytics: ['node_exporter', 'prometheus'],
      anomaly: ['node_exporter', 'prometheus'],
    },
    entities: ['Linux / Rocky VM', 'SSH Credentials', 'Node Exporter :9100'],
    title: 'How to Add a Resource & Enable Live Analytics',
    intro:
      'OpsPilot makes onboarding Linux VMs, Proxmox guests, Docker containers, and AWS EC2 simple—even without deep networking experience.',
    linkChip: { label: 'Explore Capabilities', sectionId: 'capabilities' },
    bullets: [
      {
        lead: '1. Gather Target Info',
        text: 'Run "hostname -f && ip -4 -br addr show && nproc && free -m" on your VM. If VirtualBox NAT shows 10.0.2.15, forward TCP 2222→22 and set Hostname to host.docker.internal with SSH Port 2222.',
      },
      {
        lead: '2. Register + Attach SSH Credentials',
        text: 'Inside "+ Add Resource", fill IP/Hostname, SSH Port, hardware specs, and enter SSH Username + Password/Key directly—no manual admin config required.',
      },
      {
        lead: '3. Enable External Analytics & Anomaly Detection',
        text: 'Run Prometheus node_exporter (port 9100) on the target host and enter its Exporter URL; Celery + Isolation Forest immediately track CPU, RAM, Disk, and Network anomalies.',
      },
    ],
    table: {
      headers: ['Target Type', 'What OpsPilot Uses'],
      rows: [
        ['Linux / Rocky / Proxmox VM / EC2', 'SSH (Ansible) + Optional Node Exporter :9100'],
        ['Docker Container', 'cAdvisor Telemetry + Live TCP Port Probe'],
      ],
    },
    closingNote:
      'Sign in to the OpsPilot Workbench to open Raven Copilot for step-by-step live setup commands tailored to your environment.',
    followups: [
      'What is OpsPilot?',
      'How does Isolation Forest anomaly detection work?',
    ],
  },
];

export const NLP_SUGGESTED_PROMPTS = [
  'What is OpsPilot?',
  'How does OpsPilot monitor Proxmox VMs and Docker?',
  'Does AI execute Ansible automatically?',
  'How does Isolation Forest anomaly detection work?',
];

function tokenize(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

const SHORT_AMBIGUOUS_PATTERNS = new Set([
  'hi',
  'hello',
  'hey',
  'how',
  'what',
  'why',
  'help',
  'info',
  'start',
]);

export function runNlpQuery(query: string): NlpResponse {
  const raw = query.trim();
  const normalized = raw.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();

  if (!raw || SHORT_AMBIGUOUS_PATTERNS.has(normalized)) {
    const clarification =
      normalized === 'how'
        ? "I'd be happy to explain—are you looking to see how OpsPilot monitors Linux/Docker via Prometheus, tracks Proxmox VMs and AWS EC2, or gates Ansible playbooks with operator approval?"
        : "Hi, I'm Raven, OpsPilot's assistant. Tell me what you'd like to explore—architecture layers, Linux/Proxmox/Docker/AWS integrations, Isolation Forest anomaly detection, or approval-gated Ansible.";

    return {
      intent: 'Clarifying Question',
      confidence: 'General',
      entities: ['Raven NLP'],
      title: '',
      intro: clarification,
      bullets: [],
      closingNote: '',
      suggestedFollowups: NLP_SUGGESTED_PROMPTS.slice(0, 3),
      answer: clarification,
    };
  }

  const rawTokens = tokenize(raw);
  const expandedTokens = new Set<string>(rawTokens);

  INTENT_RULES.forEach((rule) => {
    rawTokens.forEach((tok) => {
      const mapped = rule.synonyms[tok];
      if (mapped) mapped.forEach((m) => expandedTokens.add(m));
    });
  });

  let bestRule: IntentRule | null = null;
  let bestScore = 0;

  for (const rule of INTENT_RULES) {
    let score = 0;
    for (const kw of rule.keywords) {
      if (expandedTokens.has(kw)) {
        score += rawTokens.includes(kw) ? 2 : 1.2;
      } else if (raw.toLowerCase().includes(kw)) {
        score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestRule = rule;
    }
  }

  const resolved = bestRule && bestScore >= 1.2 ? bestRule : INTENT_RULES[0];
  const confidence: NlpResponse['confidence'] =
    bestScore >= 3 ? 'High' : bestScore >= 1.2 ? 'Medium' : 'General';

  return {
    intent: resolved.label,
    confidence,
    entities: resolved.entities,
    title: resolved.title,
    intro: resolved.intro,
    linkChip: resolved.linkChip,
    bullets: resolved.bullets,
    table: resolved.table,
    closingNote: resolved.closingNote,
    targetSection: resolved.linkChip.sectionId,
    targetLabel: resolved.linkChip.label,
    suggestedFollowups: resolved.followups,
    answer: resolved.intro,
  };
}
