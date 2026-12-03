export interface NlpResponse {
  intent: string;
  confidence: 'High' | 'Medium' | 'General';
  entities: string[];
  answer: string;
  targetSection?: string;
  targetLabel?: string;
  suggestedFollowups: string[];
}

interface IntentRule {
  id: string;
  label: string;
  keywords: string[];
  synonyms: Record<string, string[]>;
  entities: string[];
  targetSection: string;
  targetLabel: string;
  answer: string;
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
    id: 'anomaly',
    label: 'Anomaly Detection (Isolation Forest)',
    keywords: ['anomaly', 'anomalies', 'isolation', 'forest', 'sklearn', 'scikit', 'outlier', 'unusual', 'spike'],
    synonyms: {
      abnormal: ['anomaly', 'unusual'],
      deviation: ['anomaly', 'outlier'],
      ml: ['scikit', 'isolation', 'forest'],
    },
    entities: ['Scikit-learn', 'Isolation Forest', 'PostgreSQL 16 Snapshots'],
    targetSection: 'intelligence',
    targetLabel: 'View Intelligence Layer',
    answer:
      'OpsPilot runs Scikit-learn Isolation Forest against periodic infrastructure snapshots stored in PostgreSQL 16 to flag unusual host and container patterns beyond static thresholds. This NLP prompt previews how you will query the full AI core coming in the next phase.',
    followups: [
      'How do threshold alerts differ from anomaly detection?',
      'Where are telemetry snapshots stored?',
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
    entities: ['Ansible', 'RBAC Approval Gate', 'AuditLog'],
    targetSection: 'automation',
    targetLabel: 'Inspect Approval Workflow',
    answer:
      'AI never executes privileged operations autonomously. OpsPilot drafts recommendations for operator review; an authorized Operator or Admin must approve the predefined Ansible playbook before execution runs and records stdout, stderr, and audit history.',
    followups: [
      'What roles exist in RBAC?',
      'Show the 4-layer architecture',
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
    targetSection: 'capabilities',
    targetLabel: 'See Proxmox Capability',
    answer:
      'OpsPilot connects to Proxmox VE via its API integrated with Django to discover hosts and guest VMs, track VM state, monitor allocated compute resources, and map clear host-to-VM relationships in one inventory.',
    followups: [
      'How are Linux and Docker collected?',
      'How does AWS EC2 connect?',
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
    targetSection: 'capabilities',
    targetLabel: 'See Docker Capability',
    answer:
      'Container infrastructure is monitored through cAdvisor feeding per-container CPU utilization, memory consumption, health status, and workload visibility directly into Prometheus scrapes.',
    followups: [
      'What about bare-metal Linux servers?',
      'How fast are metrics collected?',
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
    targetSection: 'capabilities',
    targetLabel: 'See Linux Capability',
    answer:
      'Physical and virtual Linux servers expose host telemetry via Node Exporter to Prometheus, giving OpsPilot continuous CPU, memory, disk, network utilization, and server health monitoring.',
    followups: [
      'How does Proxmox VM discovery work?',
      'How do alerts trigger?',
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
    targetSection: 'capabilities',
    targetLabel: 'See AWS EC2 Capability',
    answer:
      'OpsPilot integrates AWS EC2 compute instances through Boto3 so you can discover cloud instances, inspect instance state and metadata, and manage cloud resources alongside on-prem infrastructure.',
    followups: [
      'Explain the 4 architecture layers',
      'Try OpsPilot for Free',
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
    targetSection: 'workflow',
    targetLabel: 'Explore Workflow',
    answer:
      'Node Exporter and cAdvisor metrics are scraped by Prometheus while Celery Beat schedules periodic snapshots into PostgreSQL 16 backed by Redis. Configurable threshold rules evaluate incoming values to open, acknowledge, and resolve incidents.',
    followups: [
      'How does Isolation Forest help alerts?',
      'What happens when an incident opens?',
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
    entities: ['React + TypeScript', 'Django REST Framework', 'JWT + RBAC'],
    targetSection: 'architecture',
    targetLabel: 'View Architecture Stack',
    answer:
      'OpsPilot separates its React/TypeScript + Django REST Control Plane (with JWT & 3-role RBAC) from its Telemetry Pipeline, Intelligence Engine, and hybrid Execution Plane across Linux, Proxmox, Docker, AWS EC2, and Ansible.',
    followups: [
      'How do I sign up and test OpsPilot?',
      'How does AI fit into the next phase?',
    ],
  },
  {
    id: 'ai_roadmap',
    label: 'AI Copilot & NLP Assistant Roadmap',
    keywords: ['ai', 'copilot', 'nlp', 'chatbot', 'chat', 'llm', 'phase', 'diagnose', 'troubleshooting', 'assistant'],
    synonyms: {
      bot: ['chatbot', 'assistant'],
      model: ['ai', 'llm'],
      future: ['phase'],
    },
    entities: ['NLP Query Parser', 'AI Troubleshooting Copilot (Next Phase)'],
    targetSection: 'intelligence',
    targetLabel: 'Explore AI Intelligence',
    answer:
      'Right now this lightweight client-side NLP module handles natural-language questions via keyword tokenization, synonym normalization, and entity extraction. In the next phase, the full OpsPilot Core AI engine will synthesize live Prometheus series, alerts, and logs directly.',
    followups: [
      'How does Isolation Forest detect anomalies?',
      'Can AI execute Ansible playbooks directly?',
    ],
  },
];

export const NLP_SUGGESTED_PROMPTS = [
  'How does OpsPilot monitor Proxmox VMs and Docker?',
  'Does AI execute Ansible automatically without approval?',
  'How does Isolation Forest anomaly detection work?',
  'Explain the 4 architecture layers',
];

function tokenize(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

/**
 * Lightweight client-side NLP intent & entity classifier for OpsPilot's landing chatbot.
 * Core telemetry-aware LLM inference will connect in the next development phase.
 */
export function runNlpQuery(query: string): NlpResponse {
  const raw = query.trim();
  if (!raw) {
    return {
      intent: 'Ask OpsPilot Assistant',
      confidence: 'General',
      entities: ['Hybrid Control Plane'],
      answer:
        'Ask any question about Linux servers, Proxmox VMs, Docker containers, AWS EC2, Prometheus monitoring, Isolation Forest anomalies, or approval-gated Ansible automation.',
      targetSection: 'workflow',
      targetLabel: 'See Workflow',
      suggestedFollowups: NLP_SUGGESTED_PROMPTS.slice(0, 2),
    };
  }

  const rawTokens = tokenize(raw);
  const expandedTokens = new Set<string>(rawTokens);

  // Expand domain synonyms before intent scoring
  INTENT_RULES.forEach((rule) => {
    rawTokens.forEach((tok) => {
      const mapped = rule.synonyms[tok];
      if (mapped) mapped.forEach((m) => expandedTokens.add(m));
    });
  });

  let bestRule: IntentRule | null = null;
  let bestScore = 0;
  let matchedTerms: string[] = [];

  for (const rule of INTENT_RULES) {
    let score = 0;
    const hits: string[] = [];
    for (const kw of rule.keywords) {
      if (expandedTokens.has(kw)) {
        score += rawTokens.includes(kw) ? 2 : 1.2;
        hits.push(kw);
      } else if (raw.toLowerCase().includes(kw)) {
        score += 1;
        hits.push(kw);
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestRule = rule;
      matchedTerms = hits;
    }
  }

  if (!bestRule || bestScore < 1.2) {
    return {
      intent: 'Hybrid Infrastructure Overview',
      confidence: 'General',
      entities: ['OpsPilot Platform', 'NLP Preview'],
      answer:
        'OpsPilot unifies Linux bare-metal servers, Proxmox VMs, Docker containers, and AWS EC2 with Prometheus telemetry, Scikit-learn anomaly detection, threshold alerting, and human-approved Ansible execution. Try asking specifically about Proxmox, Docker, Ansible approvals, or Architecture.',
      targetSection: 'architecture',
      targetLabel: 'View Architecture',
      suggestedFollowups: NLP_SUGGESTED_PROMPTS.slice(0, 2),
    };
  }

  const confidence: NlpResponse['confidence'] = bestScore >= 3 ? 'High' : 'Medium';

  return {
    intent: bestRule.label,
    confidence,
    entities: bestRule.entities.length > 0 ? bestRule.entities : matchedTerms.slice(0, 3),
    answer: bestRule.answer,
    targetSection: bestRule.targetSection,
    targetLabel: bestRule.targetLabel,
    suggestedFollowups: bestRule.followups,
  };
}
