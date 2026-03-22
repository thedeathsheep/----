import { createContext, useContext } from 'react';
import type { StoryNode } from '../model/storyNode';

export type FlowUiState = Record<
  number,
  { slotsOpen?: boolean; moreOpen?: boolean }
>;

export type StoryGraphEditContextValue = {
  roots: StoryNode[];
  onPatchDomId: (domid: number, patch: Partial<StoryNode>) => void;
  onAddChild: (parentDomid: number) => void;
  ui: FlowUiState;
  toggleSlotsOpen: (domid: number) => void;
  toggleMoreOpen: (domid: number) => void;
};

export const StoryGraphEditContext =
  createContext<StoryGraphEditContextValue | null>(null);

export function useStoryGraphEdit(): StoryGraphEditContextValue {
  const v = useContext(StoryGraphEditContext);
  if (!v) throw new Error('useStoryGraphEdit outside provider');
  return v;
}
