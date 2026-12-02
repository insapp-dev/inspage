/**
 * 内置组件注册入口 —— 这个目录里只放"组件"，一个组件一个文件夹。
 *
 * 加新组件步骤：
 *   1) 在 src/components/ 下新建文件夹（如 feature/），内含 index.ts / schema.ts / render.tsx；
 *   2) 在下方 import 并加进 builtinComponents 数组即可。
 * 构建组件的基础设施（factory / styleUtils 等）在 src/core/，不放在这里。
 */
import { defaultRegistry } from '../registry';
import { heroComponents } from './hero';
import { footerComponents } from './footers';

export const builtinComponents = [...heroComponents, ...footerComponents];

/** 是否已完成内置组件注册 */
let registered = false;

/** 把所有内置组件注册到全局注册表（幂等） */
export function registerBuiltins(): void {
  if (registered) return;
  for (const def of builtinComponents) {
    defaultRegistry.register(def);
  }
  registered = true;
}

export { heroComponents } from './hero';
export { heroBlock } from './hero';
export { footerComponents } from './footers';
export {
  footerBasic, footerSocial, footerCentered, footerColumns, footerNewsletter,
} from './footers';
