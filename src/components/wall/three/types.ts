import type { LayoutKey, OrnamentVariant, TopperKey } from '@/types/yearwoven';

export type StageDimensionMode = '3d' | '2d';

export interface SceneGiftItem {
  id: string;
  label: string;
  ariaLabel: string;
  ornamentVariant: OrnamentVariant;
  isSealed: boolean;
  isShining: boolean;
}

export interface ThreeSceneProps {
  layoutKey: LayoutKey;
  topperKey: TopperKey;
  gifts: SceneGiftItem[];
  selectedId?: string | null;
  reducedMotion?: boolean;
  enableWheelZoom?: boolean;
  onSelectGift: (giftId: string) => void;
  onWebGLUnavailable?: () => void;
}
