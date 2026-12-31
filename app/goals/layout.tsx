'use client';
import { usePathname, useRouter } from 'next/navigation';
import { type ReactNode } from 'react';
import { Add } from '../trackers';
import { Heading, Icon } from '../ui';

export default function GoalsLayout({ children }: { children: ReactNode }) {
  const garden = usePathname() === '/goals/garden';
  const router = useRouter();
  return (
    <>
      <Heading title={garden ? 'My garden' : 'My goals'}>
        <div className="view-switch" role="group" aria-label="Goals view">
          <button aria-pressed={garden} onClick={() => router.push('/goals/garden')}>
            <Icon name="sprout" size={18} />
            Garden
          </button>
          <button aria-pressed={!garden} onClick={() => router.push('/goals')}>
            <Icon name="list" size={18} />
            List
          </button>
        </div>
        <Add />
      </Heading>
      {children}
    </>
  );
}
