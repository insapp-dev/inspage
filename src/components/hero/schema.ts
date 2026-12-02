import type { DataFieldKind } from '../../types';
import {
  content,
  field,
  group,
  schema,
  typedField,
} from '../../core/factory';
import { baseStyleSchemaGroups } from '../../core/styleUtils';

/**
 * Hero 组件的字段定义（propsSchema / styleSchema / bindTargets / contentSlots）。
 * 组件的所有"数据形态"声明集中在这里，render.tsx 只管渲染，index.ts 负责组装。
 */

/** 按钮样式选项：Bootstrap 预设 variant，label 即面板里真实按钮的预览文字 */
const btnVariants = [
  { label: '主色', value: 'primary' },
  { label: '次要', value: 'secondary' },
  { label: '成功', value: 'success' },
  { label: '信息', value: 'info' },
  { label: '警告', value: 'warning' },
  { label: '危险', value: 'danger' },
  { label: '浅色', value: 'light' },
  { label: '深色', value: 'dark' },
  { label: '描边主色', value: 'outline-primary' },
  { label: '描边次要', value: 'outline-secondary' },
  { label: '链接', value: 'link' },
];

/** 最多 3 个按钮；字段与内容槽都按 1..3 展开，由 buttonCount 控制显示几个 */
const MAX_BUTTONS = 3;

/** 按钮的全部编辑项放进 Popover：文字 / 链接 / 样式 / 图标 */
export const buttonSlots = Array.from({ length: MAX_BUTTONS }, (_, i) => ({
  key: `button${i + 1}`,
  label: `按钮 ${i + 1}`,
  fields: [
    `button${i + 1}Text`,
    `button${i + 1}Icon`,
    `button${i + 1}Href`,
    `button${i + 1}Variant`,
  ],
  // 文字 + 图标合并成一个 InputGroup（左侧图标按钮，右侧文字输入）
  inputGroups: [[`button${i + 1}Icon`, `button${i + 1}Text`]],
}));

/** 所有文字字段用 content() 包住：不进右侧面板，走就地编辑 / 内容槽 */
export const propsSchema = schema([
  group('内容设置', [
    field('showSubtitle', '显示副标题', true),
    field('buttonCount', '按钮数量', [
      { label: '0', value: 0 },
      { label: '1', value: 1 },
      { label: '2', value: 2 },
      { label: '3', value: 3 },
    ], 2),
    content(field('title', '主标题', '在这里输入主标题')),
    content(field('titleLink', '主标题链接', '')),
    content(field('subtitle', '副标题', '一句话介绍你的产品或服务')),
    content(field('subtitleLink', '副标题链接', '')),
    content(typedField.textarea('text', '正文', '在这里输入描述文字。')),
    content(field('textLink', '正文链接', '')),
    content(field('button1Text', '按钮1文字', '开始使用')),
    content(typedField.icon('button1Icon', '按钮1图标')),
    content(field('button1Href', '按钮1链接', '#')),
    content(typedField.buttonStyle('button1Variant', '按钮1样式', btnVariants, 'primary')),
    content(field('button2Text', '按钮2文字', '了解更多')),
    content(typedField.icon('button2Icon', '按钮2图标')),
    content(field('button2Href', '按钮2链接', '#')),
    content(typedField.buttonStyle('button2Variant', '按钮2样式', btnVariants, 'outline-secondary')),
    content(field('button3Text', '按钮3文字', '联系我们')),
    content(typedField.icon('button3Icon', '按钮3图标')),
    content(field('button3Href', '按钮3链接', '#')),
    content(typedField.buttonStyle('button3Variant', '按钮3样式', btnVariants, 'link')),
  ]),
]);

/** 标题 / 副标题 / 正文：点击文字直接输入 */
export const inlineTextEditFields = ['title', 'subtitle', 'text'];

/**
 * 可绑定字段与类型约束：
 * - 文本字段只接 text/html，避免把链接内容误当标题文字；
 * - 专门的 xxxLink 字段接 link，拖到标题即给它加跳转而文字不变；
 * - 按钮 Href 接 link，按钮 Text 只接 text/html（链接不改按钮文字）。
 */
export const bindTargets: Array<{ field: string; label: string; accept: DataFieldKind[]; hint?: string }> = [
  { field: 'title', label: '主标题', accept: ['text', 'html'] },
  { field: 'titleLink', label: '主标题链接', accept: ['link'], hint: '只加跳转，不改标题文字' },
  { field: 'subtitle', label: '副标题', accept: ['text', 'html'] },
  { field: 'subtitleLink', label: '副标题链接', accept: ['link'] },
  { field: 'text', label: '正文', accept: ['text', 'html'] },
  { field: 'textLink', label: '正文链接', accept: ['link'] },
  ...buttonSlots.flatMap((s) => {
    const n = s.key.replace('button', '');
    const accepts: DataFieldKind[] = ['text', 'html'];
    const linkAccepts: DataFieldKind[] = ['link'];
    return [
      { field: `button${n}Text`, label: `按钮${n}文字`, accept: accepts },
      { field: `button${n}Href`, label: `按钮${n}链接`, accept: linkAccepts },
    ];
  }),
];

/**
 * 样式设置只声明"有哪些可调项"，值全部是用户自定义 CSS 值。
 * - 框架项（宽度 / 对齐）：渲染时转成 Bootstrap 结构类，见 render；
 * - 视觉项（间距 / 颜色 / 背景）：内联 style，由 styleUtils 统一处理；
 *   其中背景与边距由 builder 应用在 .container 宿主层，铺满不漏边。
 */
export const styleSchema = schema([
  group('布局', [
    {
      key: 'width',
      label: '内容宽度',
      type: 'segmented',
      options: [
        { label: 'A', value: 'auto' },
        { label: '25%', value: '25' },
        { label: '50%', value: '50' },
        { label: '75%', value: '75' },
        { label: '100%', value: '100' },
      ],
      default: '100',
    },
    {
      key: 'textAlign',
      label: '对齐方式',
      type: 'segmented',
      options: [
        { label: '左对齐', value: 'start', icon: 'text-left' },
        { label: '居中', value: 'center', icon: 'text-center' },
        { label: '右对齐', value: 'end', icon: 'text-right' },
      ],
      default: 'center',
    },
  ]),
  group('间距', baseStyleSchemaGroups()[0].fields),
  group('背景', baseStyleSchemaGroups()[1].fields),
]);
