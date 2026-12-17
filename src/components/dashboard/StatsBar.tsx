import { FileText, FolderOpen, Hash, Pin } from 'lucide-react';

interface StatsBarProps {
  totalNotes: number;
  pinnedNotes: number;
  categoryCount: number;
  tagCount: number;
}

export function StatsBar({
  totalNotes,
  pinnedNotes,
  categoryCount,
  tagCount,
}: StatsBarProps) {
  const stats = [
    { label: 'Total Notes', value: totalNotes, Icon: FileText },
    { label: 'Pinned', value: pinnedNotes, Icon: Pin },
    { label: 'Categories', value: categoryCount, Icon: FolderOpen },
    { label: 'Active Tags', value: tagCount, Icon: Hash },
  ];

  return (
    <section className="stats-grid" aria-label="Knowledge base overview">
      {stats.map(({ label, value, Icon }) => (
        <div key={label} className="stat-card">
          <div className="stat-icon" aria-hidden="true">
            <Icon size={18} />
          </div>
          <div>
            <div className="stat-value">{value}</div>
            <div className="stat-label">{label}</div>
          </div>
        </div>
      ))}
    </section>
  );
}
