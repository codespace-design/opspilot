import React, { useState } from 'react';
import { Server, X, PlusCircle, Cpu, Bot, Copy, Check, KeyRound, Activity } from 'lucide-react';
import { api } from '../../services/api';
import { ResourceType, InfrastructureResource } from '../../types';

interface RegisterResourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (resource: InfrastructureResource) => void;
  onAskRaven?: (prompt: string) => void;
}

const DISCOVERY_SNIPPETS: Record<ResourceType, { tip: string; cmd: string; prompt: string }> = {
  LINUX_SERVER: {
    tip: 'On VirtualBox NAT (10.0.2.15), forward TCP 2222→22, leave IP blank, use Hostname "host.docker.internal", and set SSH Port 2222.',
    cmd: "hostname -f && ip -4 -br addr show && nproc && free -m | awk '/Mem:/ {print $2}' && df -BG --output=size / | tail -1",
    prompt: 'How do I add a Linux / Rocky Linux VM and enable analytics & anomaly detection?',
  },
  PROXMOX_VM: {
    tip: 'Use the Proxmox guest Bridged LAN IP, verify SSH daemon port 22, and attach the VM SSH login below.',
    cmd: "hostname -f && ip -4 -br addr show && nproc && free -m | awk '/Mem:/ {print $2}' && df -BG --output=size / | tail -1",
    prompt: 'How do I connect a Proxmox VM and enable live Prometheus telemetry?',
  },
  DOCKER_CONTAINER: {
    tip: 'Docker containers do not need SSH—OpsPilot reads live stats via cAdvisor and checks service reachability via TCP probe.',
    cmd: 'docker inspect --format "{{.Name}} -> {{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}" <container_name>',
    prompt: 'How do I connect a Docker container to OpsPilot and inspect its memory/CPU?',
  },
  AWS_EC2: {
    tip: 'Allow SSH (22) and Node Exporter (9100) in the EC2 Security Group; default SSH username is usually ec2-user or ubuntu.',
    cmd: "curl -s http://169.254.169.254/latest/meta-data/public-ipv4 && nproc && free -m | awk '/Mem:/ {print $2}'",
    prompt: 'How do I add an AWS EC2 instance and attach SSH key + analytics?',
  },
};

export const RegisterResourceModal: React.FC<RegisterResourceModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  onAskRaven,
}) => {
  const [name, setName] = useState('');
  const [resourceType, setResourceType] = useState<ResourceType>('LINUX_SERVER');
  const [ipAddress, setIpAddress] = useState('');
  const [hostname, setHostname] = useState('');
  const [sshPort, setSshPort] = useState(22);
  const [regionOrDc, setRegionOrDc] = useState('Local DC');
  const [osInfo, setOsInfo] = useState('Rocky Linux 9 / Ubuntu 24.04');
  const [cpuCores, setCpuCores] = useState(4);
  const [memoryMb, setMemoryMb] = useState(4096);
  const [diskGb, setDiskGb] = useState(50);

  // Optional zero-admin SSH Credential & Prometheus Exporter registration
  const [showAdvanced, setShowAdvanced] = useState(true);
  const [authType, setAuthType] = useState<'PASSWORD' | 'SSH_KEY'>('PASSWORD');
  const [sshUsername, setSshUsername] = useState('');
  const [sshSecret, setSshSecret] = useState('');
  const [exporterUrl, setExporterUrl] = useState('');

  const [copiedCmd, setCopiedCmd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const guide = DISCOVERY_SNIPPETS[resourceType];

  const handleCopyDiscovery = () => {
    navigator.clipboard?.writeText(guide.cmd);
    setCopiedCmd(true);
    window.setTimeout(() => setCopiedCmd(false), 1800);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const created = await api.post<InfrastructureResource>('/inventory/resources/', {
        name,
        resource_type: resourceType,
        ip_address: ipAddress.trim() || null,
        hostname: hostname.trim(),
        ssh_port: Number(sshPort),
        region_or_dc: regionOrDc,
        os_info: osInfo,
        cpu_cores: Number(cpuCores),
        memory_mb: Number(memoryMb),
        disk_gb: Number(diskGb),
        is_monitored: true,
      });

      if (sshUsername.trim() && sshSecret.trim()) {
        await api.post(`/inventory/resources/${created.id}/credentials/`, {
          auth_type: authType,
          username: sshUsername.trim(),
          secret: sshSecret,
        });
      }

      if (exporterUrl.trim()) {
        const cleanUrl = exporterUrl.trim().replace(/^https?:\/\//, '');
        await api.post('/monitoring/targets-config/', {
          resource: created.id,
          job_name: resourceType === 'DOCKER_CONTAINER' ? 'cadvisor' : 'node-exporter',
          scrape_url: cleanUrl,
          instance_label: cleanUrl,
          exporter_type: resourceType === 'DOCKER_CONTAINER' ? 'CADVISOR' : 'NODE_EXPORTER',
          is_active: true,
        });
      }

      onSuccess(created);
      onClose();
      setName('');
      setIpAddress('');
      setHostname('');
      setSshUsername('');
      setSshSecret('');
      setExporterUrl('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to register resource.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card modal-card-wide">
        <div className="modal-header">
          <div className="modal-title">
            <Server size={20} className="modal-icon" />
            <h3>Register Infrastructure Resource</h3>
          </div>
          <button className="btn-close" onClick={onClose}><X size={18} /></button>
        </div>

        {/* Built-in Raven Onboarding Helper */}
        <div className="modal-guide-card">
          <div className="modal-guide-top">
            <span>{guide.tip}</span>
            <div className="modal-guide-actions">
              <button type="button" className="btn-xs" onClick={handleCopyDiscovery}>
                {copiedCmd ? <Check size={11} /> : <Copy size={11} />}
                {copiedCmd ? 'Copied Cmd' : 'Copy Target Cmd'}
              </button>
              {onAskRaven && (
                <button
                  type="button"
                  className="btn-xs btn-xs-primary"
                  onClick={() => {
                    onClose();
                    onAskRaven(guide.prompt);
                  }}
                >
                  <Bot size={11} /> Ask Raven Guide
                </button>
              )}
            </div>
          </div>
        </div>

        {error && <div className="modal-alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-row">
            <div className="form-group">
              <label>Resource Name</label>
              <input
                type="text"
                required
                placeholder="e.g. rocky-vm-controlhost"
                value={name}
                onChange={e => setName(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Resource Category</label>
              <select
                value={resourceType}
                onChange={e => setResourceType(e.target.value as ResourceType)}
              >
                <option value="LINUX_SERVER">Bare-metal / VM Linux Server</option>
                <option value="PROXMOX_VM">Proxmox Virtual Machine</option>
                <option value="DOCKER_CONTAINER">Docker Container</option>
                <option value="AWS_EC2">AWS EC2 Cloud Instance</option>
              </select>
            </div>
          </div>

          <div className="form-row-3">
            <div className="form-group">
              <label>IP Address</label>
              <input
                type="text"
                placeholder="192.168.1.50 (blank for NAT)"
                value={ipAddress}
                onChange={e => setIpAddress(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Hostname</label>
              <input
                type="text"
                placeholder="host.docker.internal or FQDN"
                value={hostname}
                onChange={e => setHostname(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>SSH Port</label>
              <input
                type="number"
                min="1"
                max="65535"
                value={sshPort}
                onChange={e => setSshPort(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Region / Datacenter</label>
              <input
                type="text"
                placeholder="e.g. VirtualBox Local / Proxmox PVE"
                value={regionOrDc}
                onChange={e => setRegionOrDc(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Operating System</label>
              <input
                type="text"
                placeholder="e.g. Rocky Linux 9.8 / Ubuntu 24.04"
                value={osInfo}
                onChange={e => setOsInfo(e.target.value)}
              />
            </div>
          </div>

          <div className="specs-section">
            <small className="form-heading"><Cpu size={14} /> HARDWARE ALLOCATION</small>
            <div className="form-row-3">
              <div className="form-group">
                <label>CPU Cores</label>
                <input
                  type="number"
                  min="1"
                  value={cpuCores}
                  onChange={e => setCpuCores(Number(e.target.value))}
                />
              </div>
              <div className="form-group">
                <label>RAM (MB)</label>
                <input
                  type="number"
                  min="128"
                  step="1"
                  value={memoryMb}
                  onChange={e => setMemoryMb(Number(e.target.value))}
                />
              </div>
              <div className="form-group">
                <label>Disk (GB)</label>
                <input
                  type="number"
                  min="1"
                  value={diskGb}
                  onChange={e => setDiskGb(Number(e.target.value))}
                />
              </div>
            </div>
          </div>

          {/* Optional Direct Credentials & Telemetry Target (No Django Admin Needed) */}
          <div className="specs-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <small className="form-heading"><KeyRound size={14} /> SSH CREDENTIALS &amp; ANALYTICS (OPTIONAL)</small>
              <button
                type="button"
                className="btn-xs"
                onClick={() => setShowAdvanced((v) => !v)}
              >
                {showAdvanced ? 'Hide' : 'Configure'}
              </button>
            </div>
            {showAdvanced && (
              <div className="modal-cred-fields">
                <div className="form-row-3">
                  <div className="form-group">
                    <label>SSH Username</label>
                    <input
                      type="text"
                      placeholder={resourceType === 'AWS_EC2' ? 'ec2-user' : 'controlhost / root'}
                      value={sshUsername}
                      onChange={e => setSshUsername(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>Auth Type</label>
                    <select
                      value={authType}
                      onChange={e => setAuthType(e.target.value as 'PASSWORD' | 'SSH_KEY')}
                    >
                      <option value="PASSWORD">SSH Password</option>
                      <option value="SSH_KEY">SSH Private Key</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>{authType === 'SSH_KEY' ? 'Private Key (PEM)' : 'SSH Password'}</label>
                    {authType === 'SSH_KEY' ? (
                      <textarea
                        rows={2}
                        placeholder="-----BEGIN OPENSSH PRIVATE KEY-----"
                        value={sshSecret}
                        onChange={e => setSshSecret(e.target.value)}
                      />
                    ) : (
                      <input
                        type="password"
                        placeholder="Stored for Ansible SSH"
                        value={sshSecret}
                        onChange={e => setSshSecret(e.target.value)}
                      />
                    )}
                  </div>
                </div>
                <div className="form-group" style={{ marginTop: 8 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Activity size={13} /> Prometheus Node Exporter Target (Optional — enables per-host Live Metrics &amp; ML Anomaly Detection)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 192.168.1.50:9100 or host.docker.internal:9101"
                    value={exporterUrl}
                    onChange={e => setExporterUrl(e.target.value)}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={loading}>
              <PlusCircle size={16} />
              {loading ? 'Registering...' : 'Register Resource'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
