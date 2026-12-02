import type { ComponentDefinition } from '../../types';
import { defineComponent } from '../../core/factory';
import {
  bindTargets,
  buttonSlots,
  inlineTextEditFields,
  propsSchema,
  styleSchema,
} from './schema';
import { renderHero } from './render';

/**
 * Hero 组件 —— 一个组件 = 一个文件夹。
 * 文件夹内三件套：
 *   index.ts   —— 组装 ComponentDefinition，对外导出（本文件）
 *   schema.ts  —— 字段 / 样式 / 绑定声明
 *   render.tsx —— 渲染函数（含编辑态包裹）
 *
 * 以后自己加组件：在 src/components/ 下新建一个文件夹，照这三件套写，
 * 再到 components/index.ts 里 import 并加入 builtinComponents 即可。
 */
export const heroBlock: ComponentDefinition = defineComponent({
  type: 'Hero',
  label: '首屏横幅 Hero',
  description: '页面顶部主视觉：标题、正文与行动按钮',
  category: 'content',
  icon: '🚀',
  thumbnail: 'hero',
  children: 'none',
  tag: 'section',
  propsSchema,
  inlineTextEditFields,
  contentSlots: buttonSlots,
  bindTargets,
  styleSchema,
  render: renderHero,
});

export const heroComponents = [heroBlock];
