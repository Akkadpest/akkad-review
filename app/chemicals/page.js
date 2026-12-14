'use client';
import { useEffect, useState } from 'react';
import Shell from '@/components/Shell';
import { useApp } from '@/components/AppProvider';
import ChemCard from '@/components/ChemCard';
import { db } from '@/lib/db';

export default function Chemicals() {
  const { tech, chemicals } = useApp();
  const [list, setList] = useState([]);
  useEffect(() => { if (tech) db.reviewsFor(tech.id).then(setList).catch(() => {}); }, [tech]);
  return (
    <Shell title="Chemicals" sub="Products in use and how they perform in your reviews">
      {chemicals.map(c => <ChemCard key={c.id} c={c} reviews={list.filter(r => r.chemicalId === c.id)} />)}
      {!chemicals.length && <div className="empty"><b>No chemicals yet</b>The admin adds products.</div>}
    </Shell>
  );
}
