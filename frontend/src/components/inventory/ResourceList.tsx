import React, { useState } from 'react';
import { 
  Server, 
  Cpu, 
  HardDrive, 
  Activity, 
  Trash2, 
  RefreshCw, 
  Plus, 
  Search,
  Box,
  Cloud,
  Terminal,
  List,
  LayoutGrid
} from 'lucide-react';
import { InfrastructureResource, ResourceType, User } from '../../types';
import { api } from '../../services/api';

interface ResourceListProps {
  resources: InfrastructureResource[];
  currentUser: User | null;
  onRefresh: () => void;
  onOpenRegister: () => void;
}

export const ResourceList: React.FC<ResourceListProps> = ({
  resources,
  currentUser,
  onRefresh,
  onOpenRegister,
}) => {
  const [filterType, setFilterType] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [pingingId, setPingingId] = useState<string | null>(null);

  const canManage = currentUser?.role === 'ADMIN' || currentUser?.role === 'OPERATOR';
  const canDelete = currentUser?.role === 'ADMIN';

  const filtered = resources.filter(r => {
    const matchesType = filterType === 'ALL' || r.resource_type === filterType;
    const matchesSearch = 
      r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.ip_address && r.ip_address.includes(searchQuery)) ||
      (r.region_or_dc && r.region_or_dc.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesType && matchesSearch;
  });

  const handlePing = async (id: string) => {
    setPingingId(id);
    try {
      await api.post(`/inventory/resources/${id}/ping/`, {});
      onRefresh();
    } catch {
      // Refresh to update state
      onRefresh();
    } finally {
      setPingingId(null);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to unregister resource "${name}"?`)) return;
    try {
      await api.delete(`/inventory/resources/${id}/`);
      onRefresh();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to delete resource');
    }
  };

  const getTypeIcon = (type: ResourceType) => {
    switch (type) {
      case 'PROXMOX_VM': return <Terminal size={18} />;
      case 'DOCKER_CONTAINER': return <Box size={18} />;
      case 'AWS_EC2': return <Cloud size={18} />;
      default: return <Server size={18} />;
    }
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'ONLINE': return 'badge-status-online';
      case 'WARNING': return 'badge-status-warning';
      case 'CRITICAL': return 'badge-status-critical';
      default: return 'badge-status-offline';
    }
  };

  return (
    <div className="inventory-view">
      {/* Controls Bar */}
      <div className="inventory-controls">
        <div className="filter-pills">
          {['ALL', 'LINUX_SERVER', 'PROXMOX_VM', 'DOCKER_CONTAINER', 'AWS_EC2'].map(t => (
            <button
              key={t}
              className={`filter-btn ${filterType === t ? 'active' : ''}`}
              onClick={() => setFilterType(t)}
            >
              {t.replace('_', ' ')}
            </button>
          ))}
        </div>

        <div className="actions-cluster">
          <div className="search-box">
            <Search size={15} />
            <input
              type="text"
              placeholder="Search name, IP, region..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>

          <button
            className="btn-refresh"
            onClick={() => setViewMode(viewMode === 'table' ? 'cards' : 'table')}
            title={viewMode === 'table' ? 'Switch to Card View' : 'Switch to Table View'}
          >
            {viewMode === 'table' ? <LayoutGrid size={15} /> : <List size={15} />}
          </button>

          <button className="btn-refresh" onClick={onRefresh} title="Refresh Inventory">
            <RefreshCw size={15} />
          </button>

          {canManage && (
            <button className="btn-primary" onClick={onOpenRegister}>
              <Plus size={16} /> Register Resource
            </button>
          )}
        </div>
      </div>

      {/* Resource Table / Grid */}
      {filtered.length === 0 ? (
        <div className="empty-state">
          <Server size={44} />
          <h3>No infrastructure resources found</h3>
          <p>
            {resources.length === 0
              ? 'No resources registered in OpsPilot yet. Click Register Resource above to add your first server or instance.'
              : 'No resources match your filter criteria.'}
          </p>
          {canManage && resources.length === 0 && (
            <button className="btn-primary" onClick={onOpenRegister} style={{ marginTop: '16px' }}>
              <Plus size={16} /> Register First Resource
            </button>
          )}
        </div>
      ) : viewMode === 'table' ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th>Status</th>
                <th>IP Address</th>
                <th>Region / Host</th>
                <th>Specs</th>
                <th>OS</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((res) => (
                <tr key={res.id}>
                  <td>
                    <div className="table-name-cell">
                      {getTypeIcon(res.resource_type)}
                      <strong>{res.name}</strong>
                    </div>
                  </td>
                  <td><code>{res.resource_type}</code></td>
                  <td>
                    <span className={`badge-status ${getStatusClass(res.status)}`}>
                      {res.status}
                    </span>
                  </td>
                  <td><code>{res.ip_address || '—'}</code></td>
                  <td>{res.region_or_dc || 'Local'}</td>
                  <td>
                    <code>
                      {res.cpu_cores ?? '—'}c / {res.memory_gb ? `${res.memory_gb}G` : '—'} / {res.disk_gb ? `${res.disk_gb}G` : '—'}
                    </code>
                  </td>
                  <td><small className="res-os">{res.os_info || 'Linux'}</small></td>
                  <td>
                    <div className="res-actions">
                      <button
                        className="btn-icon"
                        onClick={() => handlePing(res.id)}
                        disabled={pingingId === res.id}
                        title="Ping / Probe Connection"
                      >
                        <RefreshCw size={13} className={pingingId === res.id ? 'spin' : ''} />
                      </button>
                      {canDelete && (
                        <button
                          className="btn-icon btn-danger"
                          onClick={() => handleDelete(res.id, res.name)}
                          title="Unregister Resource"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="resource-grid">
          {filtered.map(res => (
            <div className="resource-card" key={res.id}>
              <div className="res-card-top">
                <div className="res-badge-type">
                  {getTypeIcon(res.resource_type)}
                  <span>{(res.resource_type || 'LINUX_SERVER').replace('_', ' ')}</span>
                </div>
                <span className={`badge-status ${getStatusClass(res.status)}`}>
                  {res.status}
                </span>
              </div>

              <div className="res-title-group">
                <h4>{res.name}</h4>
                <small>{res.ip_address || 'No IP'} · {res.region_or_dc || 'Local'}</small>
              </div>

              <div className="res-specs">
                <div className="spec-pill">
                  <Cpu size={14} />
                  <span>{res.cpu_cores ?? '—'} vCPUs</span>
                </div>
                <div className="spec-pill">
                  <Activity size={14} />
                  <span>{res.memory_gb ? `${res.memory_gb} GB` : '—'}</span>
                </div>
                <div className="spec-pill">
                  <HardDrive size={14} />
                  <span>{res.disk_gb ? `${res.disk_gb} GB` : '—'}</span>
                </div>
              </div>

              <div className="res-card-footer">
                <small className="res-os">{res.os_info || 'Linux'}</small>

                <div className="res-actions">
                  <button
                    className="btn-icon"
                    onClick={() => handlePing(res.id)}
                    disabled={pingingId === res.id}
                    title="Ping / Probe Connection"
                  >
                    <RefreshCw size={14} className={pingingId === res.id ? 'spin' : ''} />
                  </button>

                  {canDelete && (
                    <button
                      className="btn-icon btn-danger"
                      onClick={() => handleDelete(res.id, res.name)}
                      title="Unregister Resource"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
