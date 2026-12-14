'use client';
import Shell from '@/components/Shell';
import { useApp } from '@/components/AppProvider';
import { initials } from '@/lib/util';

export default function Team() {
  const { team } = useApp();
  const people = team.filter(t => t.active !== false);
  return (
    <Shell back title="Our team" sub="Akkad Pest Control technicians">
      <div className="team">
        {people.map(p => <div key={p.id}><span className="av">{initials(p.name)}</span><b>{p.name}</b><small>{p.role}</small></div>)}
      </div>
    </Shell>
  );
}
