'use client';

import { useEffect, useState, useCallback } from 'react';
import Modal from '@/components/Modal';
import { Panel, Spinner, EmptyState } from '@/components/ui';
import { useToast } from '@/components/Toast';
import { apiFetch } from '@/lib/client';
import { relativeTime } from '@/lib/format';
import {
  IconSave,
  IconShare,
  IconEdit,
  IconTrash,
  IconCopy,
  IconDownload,
  IconPlus,
  IconArrowRight,
  IconRefresh,
  IconCheck,
} from '@/components/icons';

const SECTION_LABELS = {
  calculator: 'Cost calc',
  scaling: 'Scaling sim',
  serviceModel: 'Service model',
  deployment: 'Deployment',
};

export default function ScenariosPage() {
  const [scenarios, setScenarios] = useState(null);
  const [storage, setStorage] = useState(null);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null); // scenario being edited
  const [editForm, setEditForm] = useState({ name: '', description: '' });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState({ name: '', description: '' });
  const toast = useToast();

  const load = useCallback(async () => {
    try {
      const data = await apiFetch('/api/scenarios');
      setScenarios(data.scenarios);
      setStorage(data.storage);
    } catch (e) {
      toast(e.message || 'Failed to load scenarios', 'error');
      setScenarios([]);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const copyShare = async (s) => {
    const url = `${window.location.origin}/s/${s.shareId}`;
    try {
      await navigator.clipboard.writeText(url);
      toast('Share link copied to clipboard');
    } catch {
      toast(url, 'info');
    }
  };

  const exportJson = (s) => {
    const blob = new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cloudwise-${s.shareId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Scenario exported as JSON');
  };

  const saveEdit = async () => {
    if (!editForm.name.trim()) {
      toast('Name cannot be empty', 'error');
      return;
    }
    setSaving(true);
    try {
      await apiFetch(`/api/scenarios/${editing.id}`, { method: 'PATCH', body: editForm });
      toast('Scenario updated');
      setEditing(null);
      load();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setSaving(true);
    try {
      await apiFetch(`/api/scenarios/${deleting.id}`, { method: 'DELETE' });
      toast(`Deleted “${deleting.name}”`);
      setDeleting(null);
      load();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const createScenario = async () => {
    if (!createForm.name.trim()) {
      toast('Give the scenario a name', 'error');
      return;
    }
    setSaving(true);
    try {
      await apiFetch('/api/scenarios', {
        method: 'POST',
        body: {
          name: createForm.name,
          description: createForm.description,
          data: { calculator: { workloadType: 'web_app', serverCount: 3, vcpu: 2, ramGB: 4, storageGB: 100, bandwidthGB: 500, utilization: 60, pricingModel: 'on_demand', regionId: 'us-east' } },
        },
      });
      toast('Scenario created — open it and edit in the calculator');
      setCreating(false);
      setCreateForm({ name: '', description: '' });
      load();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const filtered = (scenarios || []).filter(
    (s) =>
      !query ||
      s.name.toLowerCase().includes(query.toLowerCase()) ||
      (s.description || '').toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="page-enter space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative w-full max-w-xs">
            <input
              className="input pl-9"
              placeholder="Search scenarios…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search scenarios"
            />
            <svg className="absolute left-3 top-2.5 text-slate-400" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </div>
          {storage && (
            <span className={`chip ${storage === 'postgres' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'}`}>
              {storage === 'postgres' ? 'PostgreSQL' : 'Demo file store'}
            </span>
          )}
        </div>
        <div className="flex gap-2">
          <button className="btn-ghost" onClick={load} aria-label="Refresh">
            <IconRefresh width={14} height={14} />
          </button>
          <button className="btn-primary" onClick={() => setCreating(true)}>
            <IconPlus width={15} height={15} /> New scenario
          </button>
        </div>
      </div>

      {scenarios === null && (
        <div className="space-y-3">
          <div className="skeleton h-20" />
          <div className="skeleton h-20" />
          <div className="skeleton h-20" />
        </div>
      )}

      {scenarios !== null && filtered.length === 0 && (
        <EmptyState
          icon={IconSave}
          title={query ? 'No scenarios match your search' : 'No scenarios yet'}
          body={
            query
              ? 'Try a different keyword, or clear the search.'
              : 'Build one from any advisor page (“Save as scenario”), or create one here and open it in the calculator.'
          }
        />
      )}

      {filtered.length > 0 && (
        <div className="space-y-3">
          {filtered.map((s, i) => (
            <div
              key={s.id}
              className="glass-card flex flex-col gap-3 p-4 transition-transform hover:-translate-y-0.5 animate-fade-up sm:flex-row sm:items-center"
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold">{s.name}</h3>
                  {s.sections.map((sec) => (
                    <span key={sec} className="chip bg-blue-500/10 text-[10px] text-blue-500 dark:text-violet-300">
                      {SECTION_LABELS[sec] || sec}
                    </span>
                  ))}
                </div>
                <p className="mt-0.5 truncate text-xs text-slate-400 dark:text-slate-500">
                  {s.description || 'No description'} · updated {relativeTime(s.updatedAt)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <a className="btn-ghost !text-xs" href={`/s/${s.shareId}`} title="Open share view">
                  <IconArrowRight width={13} height={13} /> Open
                </a>
                <button className="btn-ghost !text-xs" onClick={() => copyShare(s)} title="Copy shareable link">
                  <IconShare width={13} height={13} /> Share
                </button>
                <button
                  className="btn-ghost !text-xs"
                  onClick={() => {
                    setEditing(s);
                    setEditForm({ name: s.name, description: s.description });
                  }}
                  title="Rename / edit"
                >
                  <IconEdit width={13} height={13} />
                </button>
                <button className="btn-ghost !text-xs" onClick={() => exportJson(s)} title="Export JSON">
                  <IconDownload width={13} height={13} />
                </button>
                <button className="btn-ghost !p-2 text-red-500 hover:!border-red-300 hover:!bg-red-50 dark:hover:!bg-red-500/10" onClick={() => setDeleting(s)} title="Delete">
                  <IconTrash width={14} height={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* edit modal */}
      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit scenario">
        <div className="space-y-3.5">
          <div>
            <label className="field-label" htmlFor="edit-name"><span>Name</span></label>
            <input id="edit-name" className="input" value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} maxLength={120} />
          </div>
          <div>
            <label className="field-label" htmlFor="edit-desc"><span>Description</span></label>
            <textarea id="edit-desc" className="input min-h-[72px]" value={editForm.description} onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))} maxLength={500} />
          </div>
          <div className="flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
            <button className="btn-primary" onClick={saveEdit} disabled={saving}>
              {saving && <Spinner />} Save changes
            </button>
          </div>
        </div>
      </Modal>

      {/* create modal */}
      <Modal open={creating} onClose={() => setCreating(false)} title="New scenario">
        <div className="space-y-3.5">
          <div>
            <label className="field-label" htmlFor="new-name"><span>Name</span></label>
            <input id="new-name" className="input" autoFocus placeholder="e.g. Q1 growth planning" value={createForm.name} onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))} maxLength={120} />
          </div>
          <div>
            <label className="field-label" htmlFor="new-desc"><span>Description</span></label>
            <textarea id="new-desc" className="input min-h-[72px]" placeholder="Optional" value={createForm.description} onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))} maxLength={500} />
          </div>
          <p className="text-[11px] text-slate-400">Starts with a default calculator configuration — open it in the Cost Calculator to edit and update.</p>
          <div className="flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setCreating(false)}>Cancel</button>
            <button className="btn-primary" onClick={createScenario} disabled={saving}>
              {saving && <Spinner />} Create
            </button>
          </div>
        </div>
      </Modal>

      {/* delete confirm */}
      <Modal open={Boolean(deleting)} onClose={() => setDeleting(null)} title="Delete scenario?">
        <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          <b className="text-slate-700 dark:text-slate-200">“{deleting?.name}”</b> will be permanently removed.
          Anyone holding its share link will lose access. This cannot be undone.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <button className="btn-ghost" onClick={() => setDeleting(null)}>Cancel</button>
          <button className="btn-danger" onClick={confirmDelete} disabled={saving}>
            {saving ? <Spinner /> : <IconTrash width={14} height={14} />} Delete forever
          </button>
        </div>
      </Modal>
    </div>
  );
}
