# TypeScript 类型系统

## 概述

这个目录包含了整个游戏引擎的TypeScript类型定义，为配置文件和运行时提供完整的类型安全。

## 文件结构

```
src/types/
├── index.ts              # 统一导出索引
├── common.types.ts       # 通用类型定义
├── condition.types.ts    # 条件系统类型
├── effect.types.ts       # 效果系统类型
├── game.types.ts         # 游戏配置类型
├── event.types.ts        # 事件系统类型
├── pack.types.ts         # 卡包系统类型
└── state.types.ts        # 运行时状态类型
```

## 类型文件说明

### 1. common.types.ts
通用基础类型，被其他类型文件引用。

**主要类型：**
- `TimeUnit` - 时间单位枚举
- `DisplayMode` - 显示模式
- `TagType` - 标签类型（互斥/可叠加）
- `EventCategory` - 事件分类
- `Metadata` - 元数据接口
- `DynamicText` - 动态文本配置

### 2. condition.types.ts
条件判断系统的类型定义。

**主要类型：**
- `ConditionRule` - 条件规则联合类型
- `AttributeRule` - 属性条件规则
- `TagRule` - 标签条件规则
- `EventHistoryRule` - 事件历史规则
- `Condition` - 条件配置
- `Probability` - 概率配置

**使用示例：**
```typescript
import { Condition } from './types';

const condition: Condition = {
  operator: 'AND',
  rules: [
    {
      type: 'attribute',
      attribute: 'intelligence',
      operator: '>=',
      value: 70
    },
    {
      type: 'tag',
      tag: 'education',
      operator: 'equals',
      value: 'high_school'
    }
  ]
};
```

### 3. effect.types.ts
游戏效果系统的类型定义。

**主要类型：**
- `Effect` - 效果联合类型（10种效果）
- `ModifyAttributeEffect` - 修改属性
- `ModifyTagEffect` - 修改标签
- `ConditionalEffect` - 条件效果
- `RandomEffect` - 随机效果
- `DelayedEffect` - 延迟效果
- `ActivatePackEffect` - 激活卡包
- `DeactivatePackEffect` - 停用卡包

**使用示例：**
```typescript
import { Effect } from './types';

const effect: Effect = {
  type: 'modifyAttribute',
  attribute: 'wealth',
  operator: 'add',
  value: 10000
};
```

### 4. game.types.ts
全局游戏配置类型（对应game.json）。

**主要类型：**
- `GameConfig` - 游戏配置主接口
- `TimeConfig` - 时间系统配置
- `EntitySchema` - 实体模式
- `AttributeDefinition` - 属性定义
- `TagDefinition` - 标签定义
- `GameRules` - 游戏规则
- `EndingDefinition` - 结局定义
- `AchievementDefinition` - 成就定义

**使用示例：**
```typescript
import { GameConfig } from './types';

const gameConfig: GameConfig = {
  gameId: 'life_simulator',
  version: '1.0.0',
  timeConfig: {
    timeUnit: 'year',
    timeUnitLabel: '岁',
    startTime: 0,
    endTime: 100,
    timeDisplayFormat: '{time}岁'
  },
  // ...其他配置
};
```

### 5. event.types.ts
事件系统类型定义。

**主要类型：**
- `EventDefinition` - 事件定义
- `EventTrigger` - 事件触发配置
- `EventContent` - 事件内容
- `EventChoice` - 事件选项
- `EventOutcome` - 事件结果
- `EventExecutionResult` - 执行结果

**使用示例：**
```typescript
import { EventDefinition } from './types';

const event: EventDefinition = {
  eventId: 'evt_001',
  packId: 'core',
  eventName: '感冒了',
  category: 'random',
  priority: 7,
  trigger: {
    time: {
      type: 'range',
      value: [5, 90]
    },
    probability: { base: 0.1 },
    limits: {
      maxTriggers: -1,
      cooldown: 3
    }
  },
  // ...其他配置
};
```

### 6. pack.types.ts
事件卡包系统类型。

**主要类型：**
- `EventPack` - 卡包定义
- `PackDependencies` - 卡包依赖
- `PackActivation` - 激活配置
- `ActivePack` - 激活的卡包信息
- `PackValidationResult` - 验证结果

**使用示例：**
```typescript
import { EventPack } from './types';

const pack: EventPack = {
  packId: 'modern-life',
  metadata: {
    name: '现代人生',
    description: '现代社会的人生事件',
    version: '1.0.0'
  },
  dependencies: {
    requiredPacks: ['core'],
    conflictPacks: ['fantasy-rpg'],
    optionalPacks: []
  },
  // ...其他配置
};
```

### 7. state.types.ts
运行时状态类型定义。

**主要类型：**
- `RuntimeState` - 运行时状态
- `EntityState` - 实体状态
- `EventHistory` - 事件历史
- `UnlockedContent` - 解锁内容
- `GameSnapshot` - 游戏快照（存档）

**使用示例：**
```typescript
import { RuntimeState } from './types';

const state: RuntimeState = {
  simulationId: 'sim_001',
  gameId: 'life_simulator',
  currentTime: 18,
  startedAt: Date.now(),
  activePacks: [
    { packId: 'core', activatedAt: 0, isActive: true },
    { packId: 'modern-life', activatedAt: 0, isActive: true }
  ],
  entity: {
    attributes: new Map([
      ['age', 18],
      ['wealth', 0],
      ['intelligence', 60]
    ]),
    tags: new Map([
      ['education', 'high_school'],
      ['occupation', 'student']
    ]),
    resources: new Map()
  },
  // ...其他状态
};
```

## 使用指南

### 1. 导入类型

```typescript
// 方式1：从index导入所有类型
import { GameConfig, EventDefinition, RuntimeState } from './types';

// 方式2：从具体文件导入
import { GameConfig } from './types/game.types';
import { EventDefinition } from './types/event.types';

// 方式3：导入所有类型（不推荐，会导入大量类型）
import * as Types from './types';
```

### 2. 类型守卫

```typescript
import { Effect, ModifyAttributeEffect } from './types';

function isModifyAttributeEffect(effect: Effect): effect is ModifyAttributeEffect {
  return effect.type === 'modifyAttribute';
}

// 使用
if (isModifyAttributeEffect(effect)) {
  console.log(effect.attribute); // TypeScript知道这是ModifyAttributeEffect
}
```

### 3. 泛型使用

```typescript
import { EventDefinition } from './types';

class EventManager {
  private events: Map<string, EventDefinition> = new Map();

  addEvent(event: EventDefinition): void {
    this.events.set(event.eventId, event);
  }

  getEvent(eventId: string): EventDefinition | undefined {
    return this.events.get(eventId);
  }
}
```

### 4. 类型扩展

```typescript
import { EventDefinition } from './types';

// 扩展事件定义，添加自定义字段
interface CustomEventDefinition extends EventDefinition {
  customField: string;
}
```

## 类型继承关系

```
common.types.ts
├── condition.types.ts
│   ├── event.types.ts
│   ├── game.types.ts
│   └── pack.types.ts
├── effect.types.ts
│   ├── event.types.ts
│   └── state.types.ts
└── game.types.ts
    └── pack.types.ts
```

## 联合类型说明

### ConditionRule 联合类型
```typescript
type ConditionRule =
  | AttributeRule      // 属性条件
  | TagRule            // 标签条件
  | EventHistoryRule   // 事件历史条件
  | ResourceRule       // 资源条件
  | ExpressionRule;    // 表达式条件
```

### Effect 联合类型
```typescript
type Effect =
  | ModifyAttributeEffect   // 修改属性
  | ModifyTagEffect         // 修改标签
  | ModifyResourceEffect    // 修改资源
  | TimeJumpEffect          // 时间跳跃
  | UnlockEffect            // 解锁内容
  | ConditionalEffect       // 条件效果
  | RandomEffect            // 随机效果
  | DelayedEffect           // 延迟效果
  | ActivatePackEffect      // 激活卡包
  | DeactivatePackEffect;   // 停用卡包
```

## 验证和测试

### 类型检查
```bash
# 运行TypeScript编译器检查类型
npx tsc --noEmit
```

### 配置文件验证
```typescript
import { GameConfig } from './types';
import gameConfigJson from '../configs/game.json';

// TypeScript会验证JSON是否符合GameConfig类型
const gameConfig: GameConfig = gameConfigJson;
```

## 最佳实践

### 1. 使用类型而非any
```typescript
// ❌ 不好
function processEffect(effect: any) { }

// ✅ 好
function processEffect(effect: Effect) { }
```

### 2. 使用可选字段
```typescript
// ✅ 明确标记可选字段
interface EventChoice {
  choiceId: string;
  text: string;
  visibility?: Visibility;  // 可选
  enabled?: Enabled;        // 可选
}
```

### 3. 使用联合类型而非枚举
```typescript
// ✅ 使用字符串字面量联合类型
type TimeUnit = 'year' | 'month' | 'day' | 'hour' | 'minute';

// 而非枚举
enum TimeUnit {
  Year = 'year',
  Month = 'month'
}
```

### 4. 导出接口而非类型别名（当需要扩展时）
```typescript
// ✅ 接口可以被扩展
export interface GameConfig {
  gameId: string;
}

// ✅ 简单的联合类型用type
export type TimeUnit = 'year' | 'month' | 'day';
```

## 常见问题

### Q: 为什么使用Map而不是对象？
A: Map提供更好的类型安全和性能，特别是对于动态键的情况。

```typescript
// 使用Map
attributes: Map<string, number>;

// 而非
attributes: { [key: string]: number };
```

### Q: 如何处理JSON中的null值？
A: 在类型定义中使用 `| null` 明确标记可null字段。

```typescript
interface TimeTrigger {
  exactValue?: number;        // 可选，可以不存在
  mutexGroup?: string | null; // 可选，存在时可以是null
}
```

### Q: 类型定义需要和JSON完全一致吗？
A: 是的，类型定义应该准确反映JSON结构，以便TypeScript提供正确的类型检查。

---

**最后更新：** 2026-01-06
**TypeScript版本：** 5.0+
**状态：** ✅ Phase 1 完成 - 类型系统已就绪
