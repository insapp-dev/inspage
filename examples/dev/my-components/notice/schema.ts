import type { DataFieldKind } from '../../../../src/types';
import { content, field, group, schema } from '../../../../src/core/factory';
import { baseStyleSchemaGroups } from '../../../../src/core/styleUtils';

/**
 * 用户自定义组件「提示条 Notice」的字段定义。
 * 这是用户自己项目里的目录，与包内 components/ 完全无关——展示了用户组件的三件套写法。
 */

/** Bootstrap Alert 的 variant 选项 */
const alertVariants = [
  { label: '主色', value: 'primary' },
  { label: '次要', value: 'secondary' },
  { label: '成功', value: 'success' },
  { label: '信息', value: 'info' },
  { label: '警告', value: 'warning' },
  { label: '危险', value: 'danger' },
  { label: '浅色', value: 'light' },
  { label: '深色', value: 'dark' },
];

/** 文字字段用 content() 包住：不进右侧面板，走就地编辑 / 数据绑定 */
export const propsSchema = schema([
  group('内容设置', [
    field('variant', '提示样式', alertVariants, 'primary'),
    content(field('text', '提示文字', '在这里输入提示内容')),
  ]),
]);

/** 标题文字：点击直接输入 */
export const inlineTextEditFields = ['text'];

/** 可绑定的字段：提示文字接文本/富文本 */
export const bindTargets: Array<{ field: string; label: string; accept: DataFieldKind[] }> = [
  { field: 'text', label: '提示文字', accept: ['text', 'html'] },
];

/** 样式：复用包提供的基础样式组（间距 / 背景），照搬 Bootstrap 约定 */
export const styleSchema = schema([
  group('间距', baseStyleSchemaGroups()[0].fields),
  group('背景', baseStyleSchemaGroups()[1].fields),
]);
