import type { ComponentDefinition } from '../../../../src/types';
import { defineComponent } from '../../../../src/core/factory';
import { bindTargets, inlineTextEditFields, propsSchema, styleSchema } from './schema';
import { renderNotice } from './render';

/**
 * 用户自定义组件「提示条 Notice」—— 一个组件一个文件夹的三件套：
 *   index.ts   组装定义（本文件）
 *   schema.ts  字段 / 样式 / 绑定声明
 *   render.tsx 渲染函数
 * 与包内 components/ 的内置组件写法完全一致，只是放在用户自己的项目目录里。
 */
export const noticeBlock: ComponentDefinition = defineComponent({
  type: 'Notice',
  label: '提示条 Notice',
  description: '重点提示文字，支持 Bootstrap 配色与数据绑定',
  category: 'content',
  icon: '💡',
  thumbnail: 'notice',
  children: 'none',
  tag: 'section',
  propsSchema,
  inlineTextEditFields,
  bindTargets,
  styleSchema,
  render: renderNotice,
});
