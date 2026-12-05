import React, { useState } from 'react';
import { Server, X, PlusCircle, Cpu, HardDrive } from 'lucide-react';
import { api } from '../../services/api';
import { ResourceType, InfrastructureResource } from '../../types';

interface RegisterResourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (resource: InfrastructureResource) => void;
}

export const RegisterResourceModal: React.FC<RegisterResourceModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [name, setName] = useState('');
  const [resourceType, setResourceType] = useState<ResourceType>('LINUX_SERVER');
  const [ipAddress, setIpAddress] = useState('');
  const [hostname, setHostname] = useState('');
  const [sshPort, setSshPort] = useState(22);
  const [regionOrDc, setRegionOrDc] = useState('Local DC');
  const [osInfo, setOsInfo] = useState('Ubuntu 24.04 LTS');
  const [cpuCores, setCpuCores] = useState(4);
  const [memoryMb, setMemoryMb] = useState(8192);
  const [diskGb, setDiskGb] = useState(100);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const created = await api.post<InfrastructureResource>('/inventory/resources/', {
        name,
        resource_type: resourceType,
        ip_address: ipAddress || null,
        hostname,
        ssh_port: Number(sshPort),
        region_or_dc: regionOrDc,
        os_info: osInfo,
        cpu_cores: Number(cpuCores),
        memory_mb: Number(memoryMb),
        disk_gb: Number(diskGb),
        is_monitored: true,
      });

      onSuccess(created);
      onClose();
      // Reset defaults
      setName('');
      setIpAddress('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to register resource.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        <div className="modal-header">
          <div className="modal-title">
            <Server size={20} className="modal-icon" />
            <h3>Register Infrastructure Resource</h3>
          </div>
          <button className="btn-close" onClick={onClose}><X size={18} /></button>
        </div>

        {error && <div className="modal-alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-row">
            <div className="form-group">
              <label>Resource Name</label>
              <input
                type="text"
                required
                placeholder="e.g. prod-api-node-01"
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
                <option value="LINUX_SERVER">Bare-metal Linux Server</option>
                <option value="PROXMOX_VM">Proxmox Virtual Machine</option>
                <option value="DOCKER_CONTAINER">Docker Container / Host</option>
                <option value="AWS_EC2">AWS EC2 Cloud Instance</option>
              </select>
            </div>
          </div>

          <div className="form-row-3">
            <div className="form-group">
              <label>IP Address</label>
              <input
                type="text"
                placeholder="192.168.1.100"
                value={ipAddress}
                onChange={e => setIpAddress(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Hostname</label>
              <input
                type="text"
                placeholder="api-node-01.opspilot.lan"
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
                placeholder="e.g. us-east-1 or Local Cluster"
                value={regionOrDc}
                onChange={e => setRegionOrDc(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Operating System</label>
              <input
                type="text"
                placeholder="e.g. Ubuntu 24.04 / Debian 12"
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
                  min="256"
                  step="1"
                  value={memoryMb}
                  onChange={e => setMemoryMb(Number(e.target.value))}
                />
              </div>
              <div className="form-group">
                <label>Disk (GB)</label>
                <input
                  type="number"
                  min="10"
                  value={diskGb}
                  onChange={e => setDiskGb(Number(e.target.value))}
                />
              </div>
            </div>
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
