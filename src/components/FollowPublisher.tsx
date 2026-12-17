import { useEffect, useState } from 'react';
import { FiUserPlus } from 'react-icons/fi';
import { toast } from 'react-hot-toast';
import Modal from './Modal';
import { estimateMirror, followPublisher, formatBytes, MirrorEstimate } from '../utils/publisherMirror';

function MirrorDialog({ name, close }: { name: string; close: () => void }) {
  const [estimate, setEstimate] = useState<MirrorEstimate>();
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45000);
    void estimateMirror(name, controller.signal).then(setEstimate).catch(() => setFailed(true))
      .finally(() => clearTimeout(timeout));
    return () => { clearTimeout(timeout); controller.abort(); };
  }, [name]);

  const confirm = async () => {
    if (saving || !estimate?.count) return;
    setSaving(true);
    try {
      const result = await followPublisher(name);
      toast.success(result === 'already' ? `Already following ${name}` : `Following ${name}`);
      close();
    } catch {
      setSaving(false);
      toast.error('Could not verify the follow. Check your node’s followed names and Hub permissions.');
    }
  };

  return <Modal isOpen title={`Follow ${name}?`} onChange={open => { if (!open && !saving) close(); }}
    description="Your node will try to mirror this publisher’s current and future QDN data across all services, including files outside Ear-Bump.">
    <div className="space-y-4 text-sm text-neutral-200">
      <div role="status" className="rounded-xl bg-neutral-900 p-4">
        {failed || estimate?.count === 0 ? 'Could not estimate this publisher’s data. Reopen to retry.' : estimate ? <>
          <p className="text-xl font-semibold text-emerald-300">
            {estimate.count === estimate.unknown ? 'Size unknown' : `${!estimate.complete || estimate.unknown ? 'At least ' : ''}${formatBytes(estimate.bytes)}`}
          </p>
          <p>{estimate.count} resources counted{estimate.unknown > 0 && ` · ${estimate.unknown} with unknown size`}</p>
          {!estimate.complete && <p>Partial inventory. Actual size may be larger.</p>}
        </> : 'Calculating published size…'}
      </div>
      <p>Published size includes data already on your node. Transfer and disk usage may differ. New publications can increase this total.</p>
      <p>This changes your node’s shared followed names list. Hub may ask for permission to read and update it.</p>
      <div className="flex justify-end gap-4">
        <button type="button" disabled={saving} onClick={close}>Cancel</button>
        <button type="button" disabled={!estimate?.count || saving} onClick={confirm}
          className="rounded-full bg-emerald-500 px-4 py-2 font-semibold text-black disabled:opacity-50">
          {saving ? 'Checking with Hub…' : 'Confirm follow'}
        </button>
      </div>
    </div>
  </Modal>;
}

export default function FollowPublisher({ name, compact = false }: { name: string; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  if (typeof name !== 'string' || !name.trim()) return null;
  return <>
    <button type="button" title={`Follow publisher ${name}`} aria-label={`Follow publisher ${name}`}
      className="flex items-center gap-2 p-1 text-sm text-emerald-300 hover:text-white" onClick={() => setOpen(true)}>
      <FiUserPlus size={19} />{!compact && 'Follow publisher'}
    </button>
    {open && <MirrorDialog key={name} name={name} close={() => setOpen(false)} />}
  </>;
}
