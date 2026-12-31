import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    start_url: '/',
    scope: '/',
    name: 'Becoming',
    short_name: 'Becoming',
    description: 'Your personal goals, reflections and garden.',
    display: 'standalone',
    theme_color: '#ffffff',
    background_color: '#ffffff',
    icons: [
      { src: '/assets/app-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/assets/app-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/assets/maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/assets/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'My goals', url: '/goals' },
      { name: 'Vision board', url: '/vision' },
      { name: 'My garden', url: '/progress/garden' },
      { name: 'Memories', url: '/notes' },
    ],
  };
}
