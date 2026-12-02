import type { DataFieldKind } from '../../../types';
import { content, field, group, schema, typedField } from '../../../core/factory';
import {
  footerStyleSchema,
  linkBindTargets,
  makeLinkFields,
  makeLinkSlots,
} from '../shared';

/** 官方 Footer：© 版权 + 居中品牌 + 右侧导航，单行 flex 布局 */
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
    content(typedField.image('brandIcon', '品牌图片', '')),
    content(field('brandText', '品牌名称', 'Company')),
    content(field('brandHref', '品牌链接', '/')),
    ...makeLinkFields('nav', NAV_COUNT, NAV_DEFAULT),
  ]),
]);

export const brandSlot = {
  key: 'brand',
  label: '品牌标识',
  fields: ['brandIcon', 'brandText', 'brandHref'],
};

export const contentSlots = [brandSlot, ...navSlots];
export const inlineTextEditFields = ['copyright'];

const kinds: DataFieldKind[] = ['text', 'html'];
export const bindTargets = [
  { field: 'copyright', label: '版权文字', accept: kinds },
  { field: 'brandIcon', label: '品牌图片', accept: ['image'] as DataFieldKind[] },
  { field: 'brandText', label: '品牌名称', accept: kinds },
  { field: 'brandHref', label: '品牌链接', accept: ['link'] as DataFieldKind[] },
  ...linkBindTargets('nav', NAV_COUNT, '导航'),
];

export const styleSchema = footerStyleSchema();
