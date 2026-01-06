/**
 * 通用类型定义
 * 包含整个系统使用的基础类型
 */

/**
 * 时间单位
 */
export type TimeUnit = 'year' | 'month' | 'day' | 'hour' | 'minute';

/**
 * 显示模式
 */
export type DisplayMode = 'bar' | 'number' | 'hidden';

/**
 * 标签类型
 */
export type TagType = 'exclusive' | 'stackable';

/**
 * 资源类型
 */
export type ResourceType = 'collection' | 'map';

/**
 * 事件分类
 */
export type EventCategory = 'main' | 'side' | 'random' | 'milestone';

/**
 * 事件选择模式
 */
export type EventSelectionMode = 'weighted_random' | 'priority';

/**
 * 操作符类型
 */
export type ComparisonOperator = '>=' | '<=' | '==' | '!=' | '>' | '<';
export type LogicalOperator = 'AND' | 'OR' | 'NOT';
export type AttributeOperator = 'add' | 'subtract' | 'set' | 'multiply';
export type TagOperator = 'has' | 'notHas' | 'equals' | 'notEquals' | 'in' | 'count';

/**
 * 基础元数据
 */
export interface Metadata {
  name: string;
  description: string;
  version?: string;
  author?: string;
  tags?: string[];
  thumbnail?: string | null;
}

/**
 * 键值对映射
 */
export interface ValueLabels {
  [key: string]: string;
}

/**
 * 动态文本变量
 */
export interface DynamicTextVariable {
  type: 'attribute' | 'tag' | 'resource' | 'expression';
  attribute?: string;
  tag?: string;
  resource?: string;
  expression?: string;
}

/**
 * 动态文本配置
 */
export interface DynamicText {
  template: string;
  variables: {
    [key: string]: DynamicTextVariable;
  };
}

/**
 * 媒体资源
 */
export interface Media {
  image?: string | null;
  sound?: string | null;
  video?: string | null;
}

/**
 * 范围配置
 */
export interface Range {
  min: number | null;
  max: number | null;
}
