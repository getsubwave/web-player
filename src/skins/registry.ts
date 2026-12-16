// The list of skins this player ships with. Each one is lazy-loaded, so a
// visitor only downloads the skin they look at.
//
// To add a skin: make a folder in src/skins/ whose default export is a
// component taking SkinProps, then add a line here.

import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { SkinProps } from '@/skins/types';
import { config } from '@/config';

export interface SkinDef {
  id: string;
  name: string;
  Component: LazyExoticComponent<ComponentType<SkinProps>>;
}

export const SKINS: SkinDef[] = [
  {
    id: 'default',
    name: 'Default',
    Component: lazy(() => import('@/skins/default/DefaultSkin')),
  },
  {
    id: 'vinyl',
    name: 'Vinyl',
    Component: lazy(() => import('@/skins/vinyl/VinylSkin')),
  },
  {
    id: 'dj-console',
    name: 'DJ console',
    Component: lazy(() => import('@/skins/dj-console/DjConsoleSkin')),
  },
];

export function findSkin(id: string | null | undefined): SkinDef {
  return SKINS.find((s) => s.id === id) ?? SKINS[0];
}

/** `?skin=` in the URL wins, then VITE_SKIN, then the first skin. */
export function initialSkinId(): string {
  const fromUrl = new URLSearchParams(window.location.search).get('skin');
  return findSkin(fromUrl ?? config.skin).id;
}
