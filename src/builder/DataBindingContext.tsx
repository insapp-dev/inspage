/**
 * 数据绑定上下文：由 InspageBuilder 提供，供「数据设置」面板取数 / 改配置，
 * 也供组件字段在编辑态显示"已绑定"标记与解绑入口。
 *
 * 编辑器只消费 host 注入的 fetchData 结果，不发起请求、不做筛选排序。
 */

import React, { createContext, useContext } from 'react';
import type {
  BindTarget,
  ComponentDataConfig,
  DataFieldInfo,
  DataSourceOption,
  FieldBinding,
} from '../types';

export interface FetchedData {
  sourceId: string;
  rows: Record<string, unknown>[];
  detected: 'object' | 'array';
  fields: DataFieldInfo[];
}

export interface DataBindingApi {
  /** host 提供的数据源清单 */
  sources: DataSourceOption[];
  /** 各数据源已取到的结果（含解析后的字段列表） */
  fetched: Record<string, FetchedData>;
  /** 正在取数的数据源 id */
  loading: string | undefined;
  /** 取数错误（按数据源） */
  errors: Record<string, string>;
  /** 触发取数 */
  fetchSource: (sourceId: string) => void;
  /** 当前选中节点的 dataConfig（无绑定时为 undefined） */
  config: ComponentDataConfig | undefined;
  /** 更新当前选中节点的 dataConfig（局部合并） */
  patchConfig: (patch: Partial<ComponentDataConfig>) => void;
  /** 当前节点可绑定目标 */
  targets: BindTarget[];
  /** 绑定一个字段：写 props 占位符 + dataConfig.bindings；field 为空表示解绑 */
  bindField: (targetField: string, binding: FieldBinding | null) => void;
  /** 某组件字段当前的绑定 */
  bindingOf: (targetField: string) => FieldBinding | undefined;
  /** 该节点是否处于数据绑定模式（配置了 sourceId） */
  enabled: boolean;
}

const DataBindingCtx = createContext<DataBindingApi | null>(null);

export const DataBindingProvider = DataBindingCtx.Provider;

/** 面板/组件内取数据绑定 API；编辑器外部单独使用组件时返回 null */
export function useDataBinding(): DataBindingApi | null {
  return useContext(DataBindingCtx);
}
