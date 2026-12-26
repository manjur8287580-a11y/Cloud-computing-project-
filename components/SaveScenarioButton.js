'use client';

import { useEffect, useState } from 'react';
import Modal from './Modal';
import { useToast } from './Toast';
import { apiFetch, queryParam } from '@/lib/client';
import { Spinner } from './ui';
import { IconSave } from './icons';

/**
 * "Save scenario" button used across tool pages.
 * - Fresh save → POST /api/scenarios
 * - Loaded via ?load=<shareId> → PATCH /api/scenarios/:id (update in place)
 */
export default function SaveScenarioButton({ section, data, onSaved, label = 'Save scenario', className = 'btn-primary' }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loaded, setLoaded] = useState(null); // { id, name } when updating an existing scenario
  const toast = useToast();

  // pick up ?load= on mount
  useEffect(() => {
    const loadId = queryParam('load');
    const loadName = queryParam('name');
    if (loadId) {
      setLoaded({ id: loadId, name: loadName || '' });
      setName(loadName ? `${loadName} (updated)` : '');
    }
  }, []);

  const openModal = () => {
    if (loaded && !name) setName(`${loaded.name} (updated)`);
    setOpen(true);
  };

  const save = async () => {
    if (!name.trim()) {
      toast('Please give the scenario a name', 'error');
      return;
    }
    setSaving(true);
    try {
      let scenario;
      if (loaded) {
        scenario = await apiFetch(`/api/scenarios/${loaded.id}`, {
          method: 'PATCH',
          body: { name, description, data },
        });
        toast(`Scenario “${scenario.name}” updated`);
      } else {
        scenario = await apiFetch('/api/scenarios', {
          method: 'POST',
          body: { name, description, data },
        });
        toast(`Scenario “${scenario.name}” saved`);
      }
      setLoaded({ id: scenario.id, name: scenario.name });
      setOpen(false);
      onSaved && onSaved(scenario);
    } catch (e) {
      toast(e.message || 'Failed to save scenario', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <button className={className} onClick={openModal} type="button">
        <IconSave width={15} height={15} />
        {loaded ? 'Update scenario' : label}
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title={loaded ? 'Update scenario' : 'Save scenario'}>
        <div className="space-y-3.5">
          <div>
            <label className="field-label" htmlFor="scenario-name">
              <span>Name</span>
            </label>
            <input
              id="scenario-name"
              className="input"
              autoFocus
              placeholder="e.g. Startup web app — 3 servers"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={120}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="scenario-desc">
              <span>Description</span>
              <span className="normal-case text-slate-400">optional</span>
            </label>
            <textarea
              id="scenario-desc"
              className="input min-h-[72px] resize-y"
              placeholder="What does this scenario model?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={500}
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button className="btn-ghost" onClick={() => setOpen(false)} type="button">
              Cancel
            </button>
            <button className="btn-primary" onClick={save} disabled={saving} type="button">
              {saving && <Spinner />}
              {loaded ? 'Update' : 'Save'}
            </button>
          </div>
          {loaded && (
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              Updating existing scenario #{loaded.id.slice(0, 8)}… — clear the name to rename it.
            </p>
          )}
        </div>
      </Modal>
    </>
  );
}
