import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../lib/api';
import { UserProfile } from '../../hooks/useAuth';

interface ActionItemsProps {
  user: UserProfile | null;
}

export const ActionItemsPage: React.FC<ActionItemsProps> = ({ user }) => {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'open' | 'done'>('all');
  const [newDesc, setNewDesc] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{ action_items: any[] }>('/api/action-items');
      setItems(data.action_items || []);
    } catch (err) {
      console.error('Error fetching action items:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, [user]);

  const toggleStatus = async (itemId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'open' ? 'done' : 'open';
    setItems((prev) =>
      prev.map((it) => (it.id === itemId ? { ...it, status: nextStatus } : it))
    );

    try {
      await apiFetch(`/api/action-items/${encodeURIComponent(itemId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
    } catch (e) {
      console.error('Failed to update action item:', e);
      fetchItems();
    }
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDesc.trim()) return;

    setIsAdding(true);
    try {
      const newItem = await apiFetch('/api/action-items', {
        method: 'POST',
        body: JSON.stringify({
          meeting_id: items[0]?.meeting_id || null,
          description: newDesc.trim(),
          status: 'open',
        }),
      });
      if (newItem?.id) {
        setItems((prev) => [newItem, ...prev]);
        setNewDesc('');
      }
    } catch (e) {
      console.error('Error adding action item:', e);
    } finally {
      setIsAdding(false);
    }
  };

  const handleDeleteItem = async (itemId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setItems((prev) => prev.filter((it) => it.id !== itemId));
    try {
      await apiFetch(`/api/action-items/${encodeURIComponent(itemId)}`, {
        method: 'DELETE',
      });
    } catch (e) {
      console.error('Failed to delete action item:', e);
    }
  };

  const filtered = items.filter((it) => {
    if (filter === 'all') return true;
    return it.status === filter;
  });

  return (
    <div className="flex flex-col w-full min-w-0 pb-16 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline-xl text-headline-xl text-navy-dark tracking-tight">Action Items</h1>
          <p className="font-body-md text-on-surface-variant text-[14px]">
            Real-time action items saved and synchronized in PostgreSQL
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 glass-card p-1.5 rounded-full">
          {(['all', 'open', 'done'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-4 py-1.5 rounded-full font-label-sm text-[12px] capitalize transition-all ${
                filter === tab
                  ? 'btn-glass-primary font-bold'
                  : 'text-white/80 hover:text-white hover:bg-white/15'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Add New Action Item Bar */}
      <form onSubmit={handleAddItem} className="flex items-center gap-3">
        <input
          type="text"
          value={newDesc}
          onChange={(e) => setNewDesc(e.target.value)}
          placeholder="Add a new action item or task... (Press Enter)"
          className="flex-1 glass-input text-body-md px-5 py-3 rounded-full outline-none"
        />
        <button
          type="submit"
          disabled={isAdding || !newDesc.trim()}
          className="px-6 py-3 rounded-full btn-glass-primary font-label-md text-[13px] font-bold disabled:opacity-60 flex items-center gap-1.5"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          <span>Add Item</span>
        </button>
      </form>

      {/* Action Items List */}
      <div className="space-y-3">
        {loading ? (
          <div className="flex items-center justify-center p-12">
            <div className="w-8 h-8 border-4 border-primary-container border-t-primary rounded-full animate-spin"></div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl glass-card p-12 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-secondary-fixed/40 flex items-center justify-center text-secondary mx-auto">
              <span className="material-symbols-outlined text-[32px]">task_alt</span>
            </div>
            <h3 className="font-headline-lg text-[20px] text-navy-dark">No action items found</h3>
            <p className="font-body-md text-on-surface-variant max-w-md mx-auto">
              Action items generated by AI from your calls or added manually will appear here.
            </p>
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              onClick={() => toggleStatus(item.id, item.status)}
              className="group rounded-2xl glass-card p-5 flex items-center justify-between gap-4 cursor-pointer hover:border-[#26415E]/35 transition-all"
            >
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                    item.status === 'done'
                      ? 'bg-emerald-500 border-emerald-500 text-white'
                      : 'border-outline-variant group-hover:border-primary'
                  }`}
                >
                  {item.status === 'done' && (
                    <span className="material-symbols-outlined text-[16px]">check</span>
                  )}
                </button>

                <div>
                  <p
                    className={`font-headline-md text-[15px] font-semibold transition-all ${
                      item.status === 'done'
                        ? 'line-through text-outline'
                        : 'text-navy-dark'
                    }`}
                  >
                    {item.description}
                  </p>
                  <div className="flex items-center gap-3 text-[12px] text-outline mt-1">
                    <span>{item.meetings?.title || 'Meeting Task'}</span>
                    <span>•</span>
                    <span>
                      {item.created_at ? new Date(item.created_at).toLocaleDateString() : 'Today'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span
                  className={`px-3 py-1 rounded-full font-label-sm text-[11px] font-bold ${
                    item.status === 'done'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-secondary-fixed text-on-secondary-fixed'
                  }`}
                >
                  {item.status === 'done' ? 'Completed' : 'Open'}
                </span>
                <button
                  onClick={(e) => handleDeleteItem(item.id, e)}
                  className="w-8 h-8 rounded-full text-outline hover:text-error hover:bg-error-container/30 flex items-center justify-center transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">delete</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
