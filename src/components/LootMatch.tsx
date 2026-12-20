'use client';

import { useState } from 'react';
import { Gift, Gem } from 'lucide-react';

export function LootMatch() {
  const [opened, setOpened] = useState(false);
  return (
    <button type="button" onClick={() => setOpened(!opened)}
      className="mx-auto my-6 flex flex-col items-center gap-2 p-3 text-sm text-green-800">
      {opened ? <Gem size={44} /> : <Gift size={44} />}
      <span aria-live="polite">{opened ? 'You found a gem! Reset' : 'Tap the gift'}</span>
    </button>
  );
}
