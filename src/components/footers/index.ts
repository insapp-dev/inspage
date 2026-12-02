/**
 * Footer 组件组 —— 对齐 Bootstrap 5.3 官方 footers 示例，建 5 个变体：
 *   basic       单行：版权 + 品牌 + 导航
 *   social      单行：品牌版权 + 社交图标
 *   centered    居中导航（分隔线）+ 版权
 *   columns     多列导航菜单（每组标题 + 链接，组数在设置面板增删）
 *   newsletter  多列导航 + 订阅表单 + 版权社交
 *
 * 每个变体一个文件夹（index/schema/render 三件套），共享实现放在 ../shared.tsx。
 * 菜单组（columns / newsletter）的数据结构：MenuGroup[] = [{ title, links: [{text,href}] }]，
 * 设置面板用图标按钮增删组与组内链接。
 */
import { footerBasic } from './basic';
import { footerSocial } from './social';
import { footerCentered } from './centered';
import { footerColumns } from './columns';
import { footerNewsletter } from './newsletter';

export const footerComponents = [
  footerBasic,
  footerSocial,
  footerCentered,
  footerColumns,
  footerNewsletter,
];

export { footerBasic } from './basic';
export { footerSocial } from './social';
export { footerCentered } from './centered';
export { footerColumns } from './columns';
export { footerNewsletter } from './newsletter';
