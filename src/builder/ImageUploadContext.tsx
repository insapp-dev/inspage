import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Form, InputGroup } from 'react-bootstrap';
import type { ImageUploadConfig } from '../types';
import { getByPath } from '../data/binding';
import { BootstrapIcon } from '../core/BootstrapIcon';

export interface ImageUploadApi {
  config: ImageUploadConfig;
  /** 更新设置并回调 host 持久化 */
  setConfig: (next: ImageUploadConfig) => void;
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
 * 图片上传设置：编辑器设置里的接口配置 + 所有图片字段共用的上传执行器。
 * 服务端上传接口由程序主体实现，这里只保存地址与响应解析约定。
 */
export function ImageUploadProvider({
  value,
  onChange,
  children,
}: {
  value?: ImageUploadConfig;
  onChange?: (config: ImageUploadConfig) => void;
  children: React.ReactNode;
}) {
  const [config, setConfigState] = useState<ImageUploadConfig>(value ?? { url: '' });
  // host 侧配置变化（如切换到另一个站点）时同步进来
  const external = useRef(value);
  external.current = value;
  useEffect(() => {
    if (external.current) setConfigState(external.current);
  }, [value?.url, value?.fieldName, value?.responsePath, value?.headers]);

  const setConfig = useCallback((next: ImageUploadConfig) => {
    setConfigState(next);
    onChange?.(next);
  }, [onChange]);

  const upload = useCallback(async (file: File): Promise<string> => {
    const current = config;
    if (!current.url) throw new Error('未配置图片上传接口');
    const form = new FormData();
    form.append(current.fieldName ?? 'file', file);
    const res = await fetch(current.url, {
      method: 'POST',
      body: form,
      ...(current.headers ? { headers: current.headers } : {}),
    });
    if (!res.ok) throw new Error(`上传失败（${res.status}）`);
    const text = await res.text();
    let parsed: unknown = text;
    try {
      parsed = JSON.parse(text);
    } catch {
      // 接口直接返回 URL 字符串
    }
    const path = current.responsePath === undefined ? 'url' : current.responsePath;
    const url = path ? getByPath(parsed, path) : parsed;
    if (typeof url !== 'string' || !url) throw new Error('上传接口未返回图片 URL');
    return url;
  }, [config]);

  const api = useMemo<ImageUploadApi>(() => ({
    config,
    setConfig,
    upload,
    enabled: Boolean(config.url),
  }), [config, setConfig, upload]);

  return (
    <ImageUploadContext.Provider value={api}>
      {children}
    </ImageUploadContext.Provider>
  );
}

/** 编辑器设置里的「图片上传」配置表单 */
export function ImageUploadSettings() {
  const api = useImageUpload();
  if (!api) {
    return <div className="text-body-secondary small">上传配置不可用</div>;
  }
  const { config, setConfig } = api;
  const patch = (p: Partial<ImageUploadConfig>) => setConfig({ ...config, ...p });
  return (
    <div>
      <Form.Group className="mb-3">
        <Form.Label>上传接口地址</Form.Label>
        <Form.Control
          type="text"
          value={config.url || ''}
          placeholder="由程序主体提供，如 /api/upload"
          spellCheck={false}
          onChange={(e) => patch({ url: e.target.value })}
        />
        <Form.Text className="text-body-secondary">图片统一传到这个接口；上传服务由网站程序提供。</Form.Text>
      </Form.Group>
      <Form.Group className="mb-3">
        <Form.Label>文件字段名</Form.Label>
        <InputGroup size="sm">
          <InputGroup.Text>file</InputGroup.Text>
          <Form.Control
            type="text"
            value={config.fieldName ?? 'file'}
            placeholder="file"
            spellCheck={false}
            onChange={(e) => patch({ fieldName: e.target.value })}
          />
        </InputGroup>
      </Form.Group>
      <Form.Group className="mb-3">
        <Form.Label>返回 URL 字段</Form.Label>
        <InputGroup size="sm">
          <InputGroup.Text>
            <BootstrapIcon name="arrow-right" size={13} />
          </InputGroup.Text>
          <Form.Control
            type="text"
            value={config.responsePath === undefined ? 'url' : config.responsePath}
            placeholder="url（留空表示直接返回地址）"
            spellCheck={false}
            onChange={(e) => patch({ responsePath: e.target.value })}
          />
        </InputGroup>
        <Form.Text className="text-body-secondary">支持点路径，如 data.url。</Form.Text>
      </Form.Group>
    </div>
  );
}
