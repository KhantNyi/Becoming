import { redirect } from 'next/navigation';

// Keep older bookmarks and installed shortcuts working.
export default function LegacyGarden() {
  redirect('/progress/garden');
}
