import React, { createContext, useCallback, useContext, useMemo } from 'react';
import type { ImageUploadConfig } from '../types';
import { getByPath } from '../data/binding';

export interface ImageUploadApi {
  config: ImageUploadConfig;
  /** 按配置上传文件，返回图片 URL；未配置接口或接口异常时抛错 */
  upload: (file: File) => Promise<string>;
  /** 是否已配置上传接口 */
  enabled: boolean;
}

const ImageUploadContext = createContext<ImageUploadApi | null>(null);

/** 在 FieldControl 等处取上传能力；无 Provider 时返回 null（上传控件降级为禁用） */
export function useImageUpload() {
  return useContext(ImageUploadContext);
}

/**
 * 图片上传能力 Provider。
 * 配置完全由程序主体在实例化编辑器时通过 `imageUpload` 参数注入（后台/宿主侧），
 * 包内不提供任何前台修改入口；这里只负责按配置执行上传并解析返回的 URL。
 */
export function ImageUploadProvider({
  value,
  children,
}: {
  value?: ImageUploadConfig;
  children: React.ReactNode;
}) {
  const config = value ?? { url: '' };

  const upload = useCallback(async (file: File): Promise<string> => {
    if (!config.url) throw new Error('未配置图片上传接口');
    const form = new FormData();
    form.append(config.fieldName ?? 'file', file);
    const res = await fetch(config.url, {
      method: 'POST',
      body: form,
      ...(config.headers ? { headers: config.headers } : {}),
    });
    if (!res.ok) throw new Error(`上传失败（${res.status}）`);
    const text = await res.text();
    let parsed: unknown = text;
    try {
      parsed = JSON.parse(text);
    } catch {
      // 接口直接返回 URL 字符串
    }
    const path = config.responsePath === undefined ? 'url' : config.responsePath;
    const url = path ? getByPath(parsed, path) : parsed;
    if (typeof url !== 'string' || !url) throw new Error('上传接口未返回图片 URL');
    return url;
  }, [config]);

  const api = useMemo<ImageUploadApi>(() => ({
    config,
    upload,
    enabled: Boolean(config.url),
  }), [config, upload]);

  return (
    <ImageUploadContext.Provider value={api}>
      {children}
    </ImageUploadContext.Provider>
  );
}
