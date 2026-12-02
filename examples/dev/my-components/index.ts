/**
 * 用户自己的组件目录入口 —— 现实项目中这就是用户自己维护的目录，与 npm 包内的 components/ 无关。
 * 用户组件也走 ComponentDefinition 协议、一个组件一个文件夹；写好后在这里汇总导出，
 * 再由页面代码 import 并通过 InspageBuilder 的 components 参数注入编辑器。
 */
import { noticeBlock } from './notice';

export { noticeBlock };
export const myComponents = [noticeBlock];
