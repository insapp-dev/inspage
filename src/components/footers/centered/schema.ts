import type { DataFieldKind } from '../../../types';
import { content, field, group, schema } from '../../../core/factory';
import {
  footerStyleSchema,
  linkBindTargets,
  makeLinkFields,
  makeLinkSlots,
} from '../shared';

/** 官方 Footer with social links：居中导航（带分隔线）+ 居中版权 */
const NAV_COUNT = 5;
const NAV_DEFAULT: Array<[string, string]> = [
  ['首页', '#'],
  ['功能', '#'],
  ['价格', '#'],
  ['常见问题', '#'],
  ['关于', '#'],
];

export const navSlots = makeLinkSlots('nav', NAV_COUNT, '导航链接');

export const propsSchema = schema([
  group('内容', [
    content(field('copyright', '版权文字', '© 2026 公司名称')),
    ...makeLinkFields('nav', NAV_COUNT, NAV_DEFAULT),
  ]),
]);

export const contentSlots = navSlots;
export const inlineTextEditFields = ['copyright'];

const kinds: DataFieldKind[] = ['text', 'html'];
export const bindTargets = [
  { field: 'copyright', label: '版权文字', accept: kinds },
  ...linkBindTargets('nav', NAV_COUNT, '导航'),
];

export const styleSchema = footerStyleSchema();
