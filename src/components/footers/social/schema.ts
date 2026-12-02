import type { DataFieldKind } from '../../../types';
import { content, field, group, schema, typedField } from '../../../core/factory';
import {
  footerStyleSchema,
  makeSocialFields,
  makeSocialSlots,
  socialBindTargets,
} from '../shared';

/** 官方 Footer with logo links：品牌 + 版权（左）+ 社交图标（右），单行 */
const SOCIAL_COUNT = 3;
const SOCIAL_DEFAULT: Array<[string, string]> = [
  ['twitter', '#'],
  ['instagram', '#'],
  ['facebook', '#'],
];

export const socialSlots = makeSocialSlots('social', SOCIAL_COUNT, '社交图标');

export const propsSchema = schema([
  group('内容', [
    content(typedField.image('brandIcon', '品牌图片', '')),
    content(field('brandText', '品牌名称', '')),
    content(field('brandHref', '品牌链接', '/')),
    content(field('copyright', '版权文字', '© 2026 公司名称')),
    ...makeSocialFields('social', SOCIAL_COUNT, SOCIAL_DEFAULT),
  ]),
]);

export const brandSlot = {
  key: 'brand',
  label: '品牌标识',
  fields: ['brandIcon', 'brandText', 'brandHref'],
};

export const contentSlots = [brandSlot, ...socialSlots];
export const inlineTextEditFields = ['copyright'];

const kinds: DataFieldKind[] = ['text', 'html'];
export const bindTargets = [
  { field: 'copyright', label: '版权文字', accept: kinds },
  { field: 'brandIcon', label: '品牌图片', accept: ['image'] as DataFieldKind[] },
  { field: 'brandText', label: '品牌名称', accept: kinds },
  { field: 'brandHref', label: '品牌链接', accept: ['link'] as DataFieldKind[] },
  ...socialBindTargets('social', SOCIAL_COUNT),
];

export const styleSchema = footerStyleSchema();
