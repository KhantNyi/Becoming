import type { ReactNode } from 'react';
import { Add } from '../trackers';
import { Heading } from '../ui';

export default function GoalsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Heading title="My goals">
        <Add />
      </Heading>
      {children}
    </>
  );
}
