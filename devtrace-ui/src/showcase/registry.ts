import {
  buttonMeta,
  badgeMeta,
  statusBadgeMeta,
  inputMeta,
  textareaMeta,
  selectMeta,
  switchMeta,
  cardMeta,
  modalMeta,
  tableMeta,
  skeletonMeta,
  emptyStateMeta,
  errorStateMeta,
  toastMeta,
  iconGitHubMeta,
} from '../components';
import type { ComponentMeta } from '../lib/meta';

export const COMPONENT_REGISTRY: ComponentMeta[] = [
  buttonMeta,
  badgeMeta,
  statusBadgeMeta,
  inputMeta,
  textareaMeta,
  selectMeta,
  switchMeta,
  cardMeta,
  modalMeta,
  tableMeta,
  skeletonMeta,
  emptyStateMeta,
  errorStateMeta,
  toastMeta,
  iconGitHubMeta,
];

export const CATEGORIES: ComponentMeta['category'][] = [
  'Primitives',
  'Layout',
  'Composites',
  'App-specific',
];
