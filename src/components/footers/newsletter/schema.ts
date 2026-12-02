import type { DataFieldKind, MenuGroup } from '../../../types';
import { content, field, group, schema, typedField } from '../../../core/factory';
import { footerStyleSchema, makeSocialFields, makeSocialSlots, socialBindTargets } from '../shared';

/** 官方 Footer with newsletter：N 个导航菜单组 + 订阅表单 + 底部版权/社交 */
const SOCIAL_COUNT = 3;
const SOCIAL_DEFAULT: Array<[string, string]> = [
  ['twitter', '#'],
  ['instagram', '#'],
  ['facebook', '#'],
];
const DEFAULT_GROUPS: MenuGroup[] = [
  { title: 'Section', links: [['首页', '#'], ['功能', '#'], ['价格', '#'], ['常见问题', '#'], ['关于', '#']].map(([text, href]) => ({ text, href })) },
  { title: 'Section', links: [['首页', '#'], ['功能', '#'], ['价格', '#'], ['常见问题', '#'], ['关于', '#']].map(([text, href]) => ({ text, href })) },
  { title: 'Section', links: [['首页', '#'], ['功能', '#'], ['价格', '#'], ['常见问题', '#'], ['关于', '#']].map(([text, href]) => ({ text, href })) },
];

export const socialSlots = makeSocialSlots('social', SOCIAL_COUNT, '社交图标');

export const propsSchema = schema([
  group('内容', [
    content(field('newsletterTitle', '订阅标题', 'Subscribe to our newsletter')),
    content(field('newsletterText', '订阅说明', "Monthly digest of what's new and exciting from us.")),
    content(field('newsletterPlaceholder', '输入框提示', 'Email address')),
    content(field('newsletterButton', '订阅按钮文字', 'Subscribe')),
    content(field('copyright', '版权文字', '© 2026 Company, Inc. All rights reserved.')),
    ...makeSocialFields('social', SOCIAL_COUNT, SOCIAL_DEFAULT),
  ]),
  group('导航菜单', [
    typedField.menuGroups('menuGroups', '导航菜单组', DEFAULT_GROUPS),
  ]),
  group('订阅表单', [
    field('newsletterAction', '提交动作', [
      { label: '无（仅展示）', value: 'none' },
      { label: '链接', value: 'link' },
    ], 'none'),
    field('newsletterHref', '提交地址', ''),
  ]),
]);

export const contentSlots = socialSlots;
export const inlineTextEditFields = [
  'newsletterTitle', 'newsletterText', 'copyright',
];

const kinds: DataFieldKind[] = ['text', 'html'];
export const bindTargets = [
  { field: 'newsletterTitle', label: '订阅标题', accept: kinds },
  { field: 'newsletterText', label: '订阅说明', accept: kinds },
  { field: 'copyright', label: '版权文字', accept: kinds },
  ...socialBindTargets('social', SOCIAL_COUNT),
];

export const styleSchema = footerStyleSchema();
