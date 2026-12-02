import type { DataFieldKind, MenuGroup } from '../../../types';
import { content, field, group, schema, typedField } from '../../../core/factory';
import { footerStyleSchema } from '../shared';

/** 官方多列 Footer：品牌 + N 个导航菜单组。
 *  菜单组用数组字段（typedField.menuGroups），设置面板里用图标按钮增删。
 *  每个菜单组 = 标题（Section）+ 链接列表（Home / Features …）。 */
const DEFAULT_GROUPS: MenuGroup[] = [
  { title: 'Section', links: [['首页', '#'], ['功能', '#'], ['价格', '#'], ['常见问题', '#'], ['关于', '#']].map(([text, href]) => ({ text, href })) },
  { title: 'Section', links: [['首页', '#'], ['功能', '#'], ['价格', '#'], ['常见问题', '#'], ['关于', '#']].map(([text, href]) => ({ text, href })) },
  { title: 'Section', links: [['首页', '#'], ['功能', '#'], ['价格', '#'], ['常见问题', '#'], ['关于', '#']].map(([text, href]) => ({ text, href })) },
];

export const propsSchema = schema([
  group('内容', [
    content(typedField.image('brandIcon', '品牌图片', '')),
    content(field('brandText', '品牌名称', 'Company')),
    content(field('brandHref', '品牌链接', '/')),
    content(field('copyright', '版权文字', '© 2026')),
    typedField.menuGroups('menuGroups', '导航菜单组', DEFAULT_GROUPS),
  ]),
]);

export const brandSlot = {
  key: 'brand',
  label: '品牌标识',
  fields: ['brandIcon', 'brandText', 'brandHref'],
};

export const contentSlots = [brandSlot];
export const inlineTextEditFields = ['copyright'];

const kinds: DataFieldKind[] = ['text', 'html'];
export const bindTargets = [
  { field: 'copyright', label: '版权文字', accept: kinds },
  { field: 'brandIcon', label: '品牌图片', accept: ['image'] as DataFieldKind[] },
  { field: 'brandText', label: '品牌名称', accept: kinds },
  { field: 'brandHref', label: '品牌链接', accept: ['link'] as DataFieldKind[] },
];

export const styleSchema = footerStyleSchema();
