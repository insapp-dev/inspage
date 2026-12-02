import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import 'bootstrap/dist/css/bootstrap.min.css';
import '../../src/builder/styles.css';
import {
  InspageBuilder,
  exportJSON,
  type ComponentNode,
} from '../../src/index';
// 用户自己的组件目录：从项目里的 my-components/ import，注入到编辑器的 components 配置。
// 包内 components/ 是随包发布的内置组件，用户不修改它。
import { myComponents } from './my-components';

/** 开发预览种子：一个 Hero，便于直接查看与试编辑；正式使用时从空白页开始 */
const seedTree: ComponentNode[] = [
  {
    id: 'hero-dev',
    type: 'Hero',
    tag: 'section',
    containerMode: 'container',
    props: {
      title: '打造你的下一个产品',
      subtitle: '欢迎来到',
      text: '用可视化方式搭建页面，所见即所得。',
      showSubtitle: true,
      buttonCount: 2,
      button1Text: '开始使用', button1Icon: 'arrow-right', button1Href: '#', button1Variant: 'primary',
      button2Text: '了解更多', button2Icon: '', button2Href: '#', button2Variant: 'outline-secondary',
    },
    style: {
      width: '100',
      textAlign: 'center',
      padding: { x: '1.5', y: '5' },
      backgroundColor: 'light',
      bgImage: '',
      bgSize: 'cover',
      bgPosition: 'center',
      bgRepeat: 'no-repeat',
    },
  },
];

/**
 * 全站复用组件模板：这是站点级资源，与当前页面无关。
 * 正式环境由程序主体从站点资源库读出，像 dataSources / fetchData 一样作为参数注入编辑器。
 */
const DEV_REUSABLE: ComponentNode[] = [
  {
    id: 'hero-post-template',
    type: 'Hero',
    tag: 'section',
    containerMode: 'container',
    reusableName: '文章推广横幅',
    reusableDescription: '推广最新文章，自动取列表首条填入标题与链接',
    props: {
      title: '{{title}}',
      subtitle: '最新发布',
      text: '{{subtitle}}',
      showSubtitle: true,
      buttonCount: 1,
      button1Text: '阅读全文', button1Icon: 'arrow-right', button1Href: '{{link}}', button1Variant: 'primary',
    },
    style: {
      width: '100',
      textAlign: 'center',
      padding: { x: '1.5', y: '4' },
      backgroundColor: 'dark',
      bgImage: '',
      bgSize: 'cover',
      bgPosition: 'center',
      bgRepeat: 'no-repeat',
    },
    dataConfig: {
      sourceId: 'latest-posts',
      renderMode: 'dynamic',
      shape: 'auto',
      bindings: {
        title: { sourceId: 'latest-posts', field: 'title', kind: 'text', itemIndex: 0 },
        text: { sourceId: 'latest-posts', field: 'subtitle', kind: 'text', itemIndex: 0 },
        button1Href: { sourceId: 'latest-posts', field: 'link', kind: 'link', itemIndex: 0 },
      },
    },
  },
];

/** 开发用数据源 + 取数函数（正式环境由程序主体注入，内部调用服务端 API） */
const DEV_SOURCES = [
  { id: 'latest-posts', label: '最新文章（列表）' },
  { id: 'site-info', label: '站点信息（单条）' },
];
const DEV_DATA: Record<string, unknown> = {
  'latest-posts': [
    { title: '第一篇文章标题', subtitle: '这是第一篇文章的副标题', cover: '', link: '/posts/1', content: '第一篇文章内容摘要' },
    { title: '第二篇文章标题', subtitle: '这是第二篇文章的副标题', cover: '', link: '/posts/2', content: '第二篇文章内容摘要' },
  ],
  'site-info': { title: '我的站点', subtitle: '记录与生活', link: 'https://example.com' },
};
const devFetchData = (sourceId: string): Promise<unknown> =>
  Promise.resolve(DEV_DATA[sourceId] ?? []);

function DevApp() {
  const [tree, setTree] = useState<ComponentNode[]>(seedTree);
  const [data, setData] = useState<Record<string, unknown>>({ title: '示例数据' });
  // 全站复用模板由 host 持有并持久化；编辑器只通过 props 消费与回传
  const [reusable, setReusable] = useState<ComponentNode[]>(DEV_REUSABLE);
  // 上传接口只是配置；真正的上传服务由网站程序提供。开发预览用 vite 里的 mock 接口。
  const [imageUpload, setImageUpload] = useState({ url: '/api/upload' });

  // 实际编辑体验：页面里没有任何 demo 控件；每次编辑后自动输出到 console 和暂存文件
  useEffect(() => {
    const timer = window.setTimeout(async () => {
      const json = exportJSON(tree, data);
      console.log('[inspage] staging JSON', json);
      try {
        const res = await fetch('/api/staging-json', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(json, null, 2),
        });
        const result = await res.json() as { ok?: boolean; file?: string; error?: string };
        if (!result.ok) console.error('[inspage] 写入暂存文件失败', result.error);
      } catch (error) {
        console.error('[inspage] 写入暂存文件失败', error);
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [tree, data]);

  return (
    <InspageBuilder
      value={tree}
      onChange={setTree}
      data={data}
      onDataChange={setData}
      dataSources={DEV_SOURCES}
      fetchData={devFetchData}
      reusableComponents={reusable}
      onReusableComponentsChange={setReusable}
      imageUpload={imageUpload}
      onImageUploadChange={setImageUpload}
      components={myComponents}
    />
  );
}

createRoot(document.getElementById('root')!).render(<DevApp />);
