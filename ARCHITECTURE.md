# 泛用事件驱动模拟器 - 架构设计文档 v2.0

## 项目概述

这是一个**主题无关的事件驱动模拟器引擎**，核心特性：
- **统一的事件配置结构** - 所有主题使用相同的事件格式定义
- **卡包系统** - 通过事件卡包（Event Packs）组织和管理不同主题的事件
- **模块化加载** - 可自由组合激活不同主题的事件包
- **动态扩展** - 支持游戏过程中加载/卸载事件包
- **时间抽象** - 支持任意时间单位（年/月/日/时/分）

## 核心设计原则

1. **引擎与内容分离** - 核心引擎完全主题无关，所有内容通过配置加载
2. **卡包模块化** - 事件组织为独立卡包，可自由组合混搭
3. **统一事件格式** - 所有事件使用相同的配置结构，不区分主题
4. **灵活的实体模型** - 属性、标签、资源完全可配置
5. **强大的规则引擎** - 支持复杂的条件判断和效果系统
6. **可扩展性** - 易于添加新的卡包、效果类型、条件类型

---

## 一、系统架构

```
┌─────────────────────────────────────────────────────────┐
│                    Presentation Layer                    │
│          (H5 Web UI / React / Vue / 原生JS)              │
└────────────────────┬────────────────────────────────────┘
                     │ API
┌────────────────────┴────────────────────────────────────┐
│                   Application Layer                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │ Game Manager │  │ Pack Manager │  │ Save Manager │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────┴────────────────────────────────────┐
│                     Core Engine Layer                    │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │ Event Engine │  │ Time System  │  │ Rule Engine  │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │Entity Manager│  │ Condition    │  │ Effect       │  │
│  │              │  │ Evaluator    │  │ Applicator   │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────┴────────────────────────────────────┐
│                    Data Layer                            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │ Game Config  │  │ Event Packs  │  │  Runtime     │  │
│  │   (JSON)     │  │   (JSON)     │  │   State      │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
│  ┌──────────────┐                                       │
│  │   Archive    │                                       │
│  │   Storage    │                                       │
│  └──────────────┘                                       │
└─────────────────────────────────────────────────────────┘
```

### 层级说明

#### Presentation Layer（表现层）
- 负责UI渲染和用户交互
- 技术栈：React/Vue/原生JavaScript
- 通过API与应用层通信

#### Application Layer（应用层）
- **GameManager**: 游戏生命周期管理、初始化流程
- **PackManager**: 卡包加载、激活、停用管理
- **SaveManager**: 存档管理、导入导出

#### Core Engine Layer（核心引擎层）
- **EventEngine**: 事件筛选、触发、执行
- **TimeSystem**: 时间推进、延迟效果管理
- **RuleEngine**: 条件评估、效果应用的核心逻辑
- **EntityManager**: 实体状态管理
- **ConditionEvaluator**: 条件表达式评估器
- **EffectApplicator**: 效果应用器

#### Data Layer（数据层）
- **Game Config**: 全局游戏配置（时间系统、实体模式、规则）
- **Event Packs**: 事件卡包（模块化的事件集合）
- **Runtime State**: 运行时状态（内存）
- **Archive Storage**: 持久化存储（LocalStorage/IndexedDB）

---

## 二、核心数据结构

### 1. Game Config（全局游戏配置）

游戏的全局配置，定义时间系统、实体模式、游戏规则等。**所有主题共用此配置**。

```json
{
  "gameId": "life_simulator",
  "version": "1.0.0",

  "timeConfig": {
    "timeUnit": "year | month | day | hour | minute",
    "timeUnitLabel": "年 | 月 | 日 | 小时 | 分钟",
    "startTime": 0,
    "endTime": 100,
    "timeDisplayFormat": "{time}岁 | 第{time}天 | {time}分钟后"
  },

  "entitySchema": {
    "attributes": [
      {
        "id": "health",
        "name": "生命值 | 体力 | HP",
        "type": "number",
        "defaultValue": 100,
        "minValue": 0,
        "maxValue": 100,
        "decay": {
          "rate": -1,
          "perTimeUnit": 1,
          "condition": "age > 40"
        },
        "displayMode": "bar | number | hidden"
      }
    ],
    "tags": [
      {
        "id": "occupation",
        "name": "职业",
        "type": "exclusive | stackable",
        "category": "identity",
        "validValues": ["warrior", "mage", "student", "unemployed"]
      }
    ],
    "resources": [
      {
        "id": "inventory",
        "name": "背包",
        "type": "collection"
      }
    ]
  },

  "gameRules": {
    "maxEventsPerTurn": 2,
    "allowManualTimeAdvance": true,
    "autoSave": true,
    "allowPackDynamicLoading": true
  },

  "defaultPacks": ["core", "modern-life"],

  "endings": [],
  "achievements": []
}
```

### 2. Event Pack（事件卡包）

事件卡包是模块化的事件集合，用于组织不同主题的事件。**所有卡包使用相同的事件格式**。

```json
{
  "packId": "modern-life",
  "metadata": {
    "name": "现代人生",
    "description": "现代社会的人生事件",
    "version": "1.0.0",
    "author": "作者名",
    "tags": ["现实", "人生", "社会"],
    "thumbnail": "path/to/pack-cover.jpg"
  },

  "dependencies": {
    "requiredPacks": ["core"],
    "conflictPacks": ["fantasy-rpg"],
    "optionalPacks": ["romance-expansion"]
  },

  "requiredAttributes": ["intelligence", "wealth", "charisma"],
  "requiredTags": ["occupation", "education"],

  "activation": {
    "autoActivate": false,
    "activationCondition": {
      "rules": [
        {"type": "tag", "tag": "world_type", "operator": "equals", "value": "modern"}
      ]
    },
    "deactivationCondition": {
      "rules": [
        {"type": "tag", "tag": "world_type", "operator": "notEquals", "value": "modern"}
      ]
    }
  },

  "events": [
    /* 事件列表，见下方事件结构定义 */
  ],

  "endings": [
    /* 该卡包特有的结局 */
  ],

  "achievements": [
    /* 该卡包特有的成就 */
  ]
}
```

### 3. 卡包示例对比

#### 3.1 核心卡包（Core Pack）
```json
{
  "packId": "core",
  "metadata": {
    "name": "核心事件包",
    "description": "通用的基础事件，适用于所有主题"
  },
  "dependencies": {
    "requiredPacks": [],
    "conflictPacks": []
  },
  "events": [
    // 通用事件，如：生病、受伤、获得物品等
  ]
}
```

#### 3.2 现代人生卡包
```json
{
  "packId": "modern-life",
  "metadata": {
    "name": "现代人生",
    "tags": ["现实", "社会"]
  },
  "dependencies": {
    "requiredPacks": ["core"]
  },
  "events": [
    // 教育事件：上学、考试、毕业
    // 职业事件：求职、升职、创业
    // 感情事件：恋爱、结婚、离婚
  ]
}
```

#### 3.3 奇幻冒险卡包
```json
{
  "packId": "fantasy-rpg",
  "metadata": {
    "name": "奇幻冒险",
    "tags": ["奇幻", "冒险", "魔法"]
  },
  "dependencies": {
    "requiredPacks": ["core"],
    "conflictPacks": ["modern-life"]
  },
  "events": [
    // 战斗事件：遭遇怪物、boss战
    // 探索事件：发现宝藏、解谜
    // 魔法事件：学习法术、施法
  ]
}
```

#### 3.4 混合主题示例
玩家可以同时激活兼容的卡包，创造独特体验：
```
激活: ["core", "modern-life", "supernatural-events"]
效果: 现代人生 + 超自然事件 = 都市异能主题
```

### 4. Event Structure（统一事件结构）

**所有卡包的事件使用相同的配置格式**。事件通过 `packId` 标识所属卡包。

```json
{
  "eventId": "evt_modern_highschool_001",
  "packId": "modern-life",
  "eventName": "文理分科",
  "category": "main | side | random | milestone",
  "priority": 5,

  "trigger": {
    "time": {
      "type": "range | exact | relative",
      "value": [10, 20]
    },

    "conditions": {
      "operator": "AND | OR | NOT",
      "rules": [
        {
          "type": "attribute",
          "attribute": "health",
          "operator": ">= | <= | == | !=",
          "value": 50
        },
        {
          "type": "tag",
          "tag": "occupation",
          "operator": "has | notHas | equals",
          "value": "warrior"
        },
        {
          "type": "expression",
          "expression": "wealth > 1000 && age < 30"
        }
      ]
    },

    "probability": {
      "base": 0.5,
      "modifiers": [
        {"condition": "luck > 70", "multiplier": 1.5}
      ]
    },

    "limits": {
      "maxTriggers": 1,
      "cooldown": 5,
      "mutexGroup": "job_event"
    }
  },

  "content": {
    "title": "事件标题",
    "description": "事件描述",
    "dynamicText": {
      "template": "你有{wealth}金币",
      "variables": {}
    },
    "media": {
      "image": "path/to/image.jpg"
    }
  },

  "choices": [
    {
      "choiceId": "choice_a",
      "text": "选项文本",
      "visibility": {},
      "enabled": {
        "conditions": {},
        "disabledText": "（需要XXX）"
      },
      "outcome": {
        "effects": [],
        "nextEvent": "evt_002",
        "checkEnding": true
      }
    }
  ],

  "defaultOutcome": {
    "effects": []
  }
}
```

### 4. Effect System（效果系统）

支持的效果类型：

```json
{
  "effects": [
    {
      "type": "modifyAttribute",
      "attribute": "health",
      "operator": "add | subtract | set | multiply",
      "value": 10,
      "valueExpression": "wealth * 0.1"
    },
    {
      "type": "modifyTag",
      "operation": "add | remove | set",
      "tag": "occupation",
      "value": "warrior"
    },
    {
      "type": "modifyResource",
      "resource": "inventory",
      "operation": "add | remove",
      "item": "sword",
      "quantity": 1
    },
    {
      "type": "timeJump",
      "amount": 5,
      "skipEvents": false
    },
    {
      "type": "unlock",
      "unlockType": "event | ending | achievement",
      "targetId": "hidden_event_001"
    },
    {
      "type": "conditional",
      "condition": {},
      "trueEffects": [],
      "falseEffects": []
    },
    {
      "type": "random",
      "outcomes": [
        {"probability": 0.5, "effects": []}
      ]
    },
    {
      "type": "delayed",
      "delay": 3,
      "effects": []
    },
    {
      "type": "activatePack",
      "packId": "supernatural",
      "showNotification": true
    },
    {
      "type": "deactivatePack",
      "packId": "modern-life",
      "reason": "进入异世界"
    }
  ]
}
```

**新增效果类型说明：**

- **activatePack**: 动态激活事件卡包
  - `packId`: 要激活的卡包ID
  - `showNotification`: 是否显示激活通知
  - 用例：当玩家触发某个特殊事件时解锁新主题

- **deactivatePack**: 停用事件卡包
  - `packId`: 要停用的卡包ID
  - `reason`: 停用原因（可选，用于UI提示）
  - 用例：进入特殊阶段时排除不相关的事件

### 5. Runtime State（运行时状态）

```typescript
interface RuntimeState {
  // 基础信息
  simulationId: string;
  gameId: string;
  currentTime: number;
  startedAt: timestamp;

  // 激活的卡包
  activePacks: {
    packId: string;
    activatedAt: number;
    isActive: boolean;
  }[];

  // 实体状态
  entity: {
    attributes: Map<string, number>;
    tags: Map<string, string | boolean | string[]>;
    resources: Map<string, any>;
  };

  // 事件历史
  eventHistory: Array<{
    eventId: string;
    packId: string;
    triggeredAt: number;
    choiceId?: string;
    triggerCount: number;
  }>;

  // 待触发事件队列
  forcedEventQueue: string[];

  // 延迟效果
  delayedEffects: Array<{
    effectId: string;
    triggerAt: number;
    effects: Effect[];
  }>;

  // 解锁状态
  unlocked: {
    events: Set<string>;
    achievements: Set<string>;
    endings: Set<string>;
    packs: Set<string>;
  };

  // 存档元数据
  metadata: {
    playCount: number;
    totalPlayTime: number;
    achievementsUnlocked: number;
  };
}
```

---

## 三、核心模块设计

### PackManager（卡包管理器）

```typescript
class PackManager {
  private loadedPacks: Map<string, EventPack>;
  private activePacks: Set<string>;

  /**
   * 加载卡包
   */
  async loadPack(packId: string): Promise<EventPack>;

  /**
   * 激活卡包
   * 检查依赖、冲突，激活卡包并加载事件
   */
  activatePack(packId: string, state: RuntimeState): ActivateResult {
    // 1. 检查依赖是否满足
    const pack = this.loadedPacks.get(packId);
    if (!this.checkDependencies(pack)) {
      return { success: false, reason: "missing dependencies" };
    }

    // 2. 检查冲突
    if (this.hasConflicts(pack)) {
      return { success: false, reason: "pack conflicts" };
    }

    // 3. 检查激活条件
    if (!this.checkActivationCondition(pack, state)) {
      return { success: false, reason: "activation condition not met" };
    }

    // 4. 激活卡包
    this.activePacks.add(packId);
    this.eventEngine.loadEventsFromPack(pack);

    return { success: true };
  }

  /**
   * 停用卡包
   */
  deactivatePack(packId: string): void;

  /**
   * 获取激活的卡包列表
   */
  getActivePacks(): string[];

  /**
   * 检查卡包依赖
   */
  private checkDependencies(pack: EventPack): boolean;

  /**
   * 检查卡包冲突
   */
  private hasConflicts(pack: EventPack): boolean;
}
```

### EventEngine（事件引擎）

```typescript
class EventEngine {
  private events: Map<string, Event>;
  private eventsByPack: Map<string, Event[]>;

  /**
   * 从卡包加载事件
   */
  loadEventsFromPack(pack: EventPack): void {
    pack.events.forEach(event => {
      this.events.set(event.eventId, event);

      if (!this.eventsByPack.has(event.packId)) {
        this.eventsByPack.set(event.packId, []);
      }
      this.eventsByPack.get(event.packId).push(event);
    });
  }

  /**
   * 获取当前可触发的事件
   * 流程：
   * 1. 过滤激活卡包的事件
   * 2. 检查强制后续事件
   * 3. 筛选时间匹配的事件
   * 4. 评估条件
   * 5. 概率过滤
   * 6. 优先级排序
   * 7. 处理互斥组
   * 8. 返回最终事件列表
   */
  getTriggerableEvents(currentTime: number, state: RuntimeState): Event[] {
    // 1. 只从激活的卡包中筛选事件
    const activePackEvents = this.getActivePackEvents(state.activePacks);

    // 2-8. 剩余筛选流程...
    return filteredEvents;
  }

  /**
   * 获取激活卡包的事件
   */
  private getActivePackEvents(activePacks: ActivePack[]): Event[] {
    const activePackIds = activePacks
      .filter(p => p.isActive)
      .map(p => p.packId);

    return Array.from(this.events.values())
      .filter(event => activePackIds.includes(event.packId));
  }

  /**
   * 执行事件
   * 1. 选择结果（choice或default）
   * 2. 应用效果
   * 3. 记录历史（包含packId）
   * 4. 检查结局
   * 5. 处理后续事件
   */
  executeEvent(event: Event, choiceId?: string): EventResult;
}
```

### TimeSystem（时间系统）

```typescript
class TimeSystem {
  /**
   * 推进时间
   * 1. 应用属性衰减
   * 2. 处理延迟效果
   * 3. 触发事件
   * 4. 检查结束条件
   */
  advance(amount: number): TimeAdvanceResult;

  /**
   * 时间跳跃
   */
  jump(targetTime: number, skipEvents: boolean): void;

  /**
   * 格式化时间显示
   */
  formatTime(time: number): string;
}
```

### ConditionEvaluator（条件评估器）

```typescript
class ConditionEvaluator {
  /**
   * 评估条件表达式（支持AND/OR/NOT）
   */
  evaluate(condition: Condition, context: RuntimeState): boolean;

  /**
   * 评估单条规则
   * 支持：attribute, tag, eventHistory, expression
   */
  private evaluateRule(rule: Rule, context: RuntimeState): boolean;

  /**
   * 表达式引擎（安全执行动态表达式）
   */
  private evaluateExpression(expr: string, context: RuntimeState): boolean;
}
```

### EffectApplicator（效果应用器）

```typescript
class EffectApplicator {
  /**
   * 应用效果列表
   */
  applyEffects(effects: Effect[], state: RuntimeState): EffectResult[];

  /**
   * 应用单个效果
   */
  private applySingleEffect(effect: Effect, state: RuntimeState): EffectResult;
}
```

---

## 四、项目目录结构

```
/newlife
  /src
    /core                    # 核心引擎（主题无关）
      /engine
        EventEngine.ts       # 事件引擎
        TimeSystem.ts        # 时间系统
        RuleEngine.ts        # 规则引擎
        PackManager.ts       # 卡包管理器
      /entity
        EntityManager.ts     # 实体管理器
        AttributeManager.ts  # 属性管理
        TagManager.ts        # 标签管理
      /evaluator
        ConditionEvaluator.ts  # 条件评估
        EffectApplicator.ts    # 效果应用
      /state
        RuntimeState.ts      # 运行时状态
        StateManager.ts      # 状态管理器
      /utils
        ExpressionParser.ts  # 表达式解析
        RandomGenerator.ts   # 随机数生成

    /application             # 应用层
      GameManager.ts         # 游戏管理器
      SaveManager.ts         # 存档管理
      ConfigLoader.ts        # 配置加载器

    /configs                 # 配置文件
      game.json              # 全局游戏配置

    /event-packs             # 事件卡包（模块化）
      /core                  # 核心通用事件包
        pack.json            # 卡包元数据
        events.json          # 事件列表
        endings.json         # 结局定义
        achievements.json    # 成就定义

      /modern-life           # 现代人生主题包
        pack.json
        /events
          education.json     # 教育事件
          career.json        # 职业事件
          relationship.json  # 感情事件
        endings.json
        achievements.json

      /fantasy-rpg           # 奇幻冒险主题包
        pack.json
        /events
          combat.json        # 战斗事件
          quest.json         # 任务事件
          magic.json         # 魔法事件
        endings.json
        achievements.json

      /supernatural          # 超自然事件包（可与modern-life混合）
        pack.json
        /events
          paranormal.json    # 灵异事件
          supernatural.json  # 超能力事件
        endings.json

    /ui                      # 表现层（H5前端）
      /components
        EventCard.tsx        # 事件卡片
        AttributeBar.tsx     # 属性条
        ChoiceButton.tsx     # 选项按钮
        PackSelector.tsx     # 卡包选择器
      /views
        GameView.tsx         # 游戏主界面
        MenuView.tsx         # 菜单界面
        PackManageView.tsx   # 卡包管理界面
      /stores
        gameStore.ts         # 游戏状态管理
        packStore.ts         # 卡包状态管理
      /styles

    /types                   # TypeScript类型定义
      game.types.ts
      pack.types.ts
      event.types.ts
      state.types.ts
      effect.types.ts

  /public
    /assets
      /images
      /sounds
      /pack-covers         # 卡包封面图

  /docs                      # 文档
    ARCHITECTURE.md          # 本文档
    API.md                   # API文档
    PACK_GUIDE.md            # 卡包制作指南

  package.json
  tsconfig.json
  README.md
```

---

## 五、卡包组合示例

### 示例1：纯现代人生
```
激活卡包: ["core", "modern-life"]
适用于: 传统人生重开模拟器
```

### 示例2：都市异能
```
激活卡包: ["core", "modern-life", "supernatural"]
效果: 现代人生 + 超自然事件 = 都市奇幻主题
```

### 示例3：纯奇幻冒险
```
激活卡包: ["core", "fantasy-rpg"]
适用于: 传统RPG冒险
```

### 示例4：废土求生（未来扩展）
```
激活卡包: ["core", "zombie-survival", "survival-mechanics"]
效果: 末日生存主题
```

---

## 六、游戏初始化流程

### 方式一：快速开始（使用默认卡包）

```
用户操作: 点击"开始游戏"
  ↓
1. ConfigLoader.loadGameConfig()
   ├─ 加载 game.json（全局配置）
   ├─ 读取 defaultPacks: ["core", "modern-life"]
   └─ 初始化 TimeSystem、EntityManager
  ↓
2. PackManager.loadDefaultPacks()
   ├─ 加载 core 卡包
   ├─ 加载 modern-life 卡包
   ├─ 检查依赖关系
   └─ 激活所有默认卡包
  ↓
3. EventEngine.loadEventsFromActivePacks()
   ├─ 从所有激活卡包加载事件
   ├─ 建立事件索引（按packId、category等）
   └─ 初始化事件池
  ↓
4. EntityManager.initializeEntity()
   ├─ 根据 entitySchema 创建属性
   ├─ 初始化标签
   └─ 创建资源容器
  ↓
5. GameManager.createNewSimulation()
   ├─ 生成 simulationId
   ├─ 创建 RuntimeState
   ├─ 记录激活的卡包
   └─ 触发初始事件（如果有）
  ↓
6. UI.showGameView()
   └─ 展示游戏界面，开始模拟
```

### 方式二：自定义卡包开始

```
用户操作: 点击"自定义模式"
  ↓
1. ConfigLoader.loadGameConfig()
   └─ 加载全局配置
  ↓
2. PackManager.loadAvailablePacks()
   ├─ 扫描 /event-packs 目录
   ├─ 加载所有 pack.json 元数据
   └─ 返回可用卡包列表
  ↓
3. UI.showPackSelector(availablePacks)
   ├─ 显示卡包选择器
   ├─ 用户选择要激活的卡包
   │  （例如：["core", "modern-life", "supernatural"]）
   └─ 用户确认选择
  ↓
4. PackManager.validatePackSelection(selectedPacks)
   ├─ 检查必需卡包（core）是否包含
   ├─ 检查依赖关系是否满足
   ├─ 检查是否存在冲突
   └─ 返回验证结果
  ↓
5. PackManager.activateSelectedPacks(selectedPacks)
   ├─ 按依赖顺序激活卡包
   ├─ 加载每个卡包的事件
   └─ 更新 RuntimeState.activePacks
  ↓
6-7. 同方式一的步骤3-6
```

### 方式三：游戏中动态激活卡包

```
游戏进行中，用户触发某个事件或达成条件
  ↓
1. 事件效果触发 activatePack
   {
     "type": "activatePack",
     "packId": "supernatural"
   }
  ↓
2. PackManager.checkActivationCondition(pack, state)
   ├─ 检查激活条件是否满足
   ├─ 检查依赖和冲突
   └─ 返回是否可激活
  ↓
3. PackManager.activatePack("supernatural")
   ├─ 加载卡包事件
   ├─ 添加到激活列表
   ├─ 触发卡包激活事件（如果有）
   └─ 更新 RuntimeState
  ↓
4. EventEngine.refreshEventPool()
   └─ 重新计算可触发事件列表
  ↓
5. UI.notifyPackActivated(packName)
   └─ 提示用户新卡包已激活
```

### 初始化流程图

```
┌────────────────┐
│  用户启动游戏  │
└───────┬────────┘
        │
        ├─────────────────┬──────────────────┐
        │                 │                  │
   ┌────▼─────┐    ┌─────▼──────┐    ┌──────▼──────┐
   │ 快速开始 │    │ 自定义模式 │    │  读取存档   │
   └────┬─────┘    └─────┬──────┘    └──────┬──────┘
        │                 │                  │
        ▼                 ▼                  │
  加载默认卡包      用户选择卡包             │
        │                 │                  │
        └────────┬────────┘                  │
                 │                           │
         ┌───────▼────────┐                  │
         │  验证卡包依赖  │                  │
         └───────┬────────┘                  │
                 │                           │
         ┌───────▼────────┐                  │
         │  激活选中卡包  │◄─────────────────┘
         └───────┬────────┘
                 │
         ┌───────▼────────┐
         │  加载所有事件  │
         └───────┬────────┘
                 │
         ┌───────▼────────┐
         │  初始化实体    │
         └───────┬────────┘
                 │
         ┌───────▼────────┐
         │  创建运行状态  │
         └───────┬────────┘
                 │
         ┌───────▼────────┐
         │  开始模拟循环  │
         └────────────────┘
```

### 每回合执行流程

```
1. 用户触发时间推进
   ↓
2. TimeSystem.advance(1)
   ├─ 应用属性衰减
   ├─ 处理延迟效果
   └─ 触发 EventEngine.getTriggerableEvents()
   ↓
3. EventEngine 返回可触发事件列表
   ↓
4. UI展示事件给用户
   ↓
5. 用户做出选择（如果有选项）
   ↓
6. EventEngine.executeEvent(event, choiceId)
   ├─ EffectApplicator.applyEffects()
   ├─ 更新 RuntimeState
   ├─ 检查结局条件
   └─ 处理后续事件
   ↓
7. UI更新显示状态
```

### 条件评估流程

```
ConditionEvaluator.evaluate(condition, state)
  ↓
如果是 AND/OR/NOT，递归评估子规则
  ↓
对于每个规则：
  - attribute规则 → 比较属性值
  - tag规则 → 检查标签状态
  - eventHistory规则 → 查询历史记录
  - expression规则 → 执行表达式
  ↓
返回 true/false
```

---

## 七、扩展性设计

### 添加新的效果类型

1. 在 `effect.types.ts` 中定义新类型
2. 在 `EffectApplicator` 中添加处理逻辑
3. 更新文档

### 添加新的条件类型

1. 在 `scenario.types.ts` 中定义新规则类型
2. 在 `ConditionEvaluator` 中添加评估逻辑
3. 更新文档

### 添加新场景

1. 创建 `/scenarios/new-scenario` 目录
2. 编写 `scenario.json` 配置
3. 创建事件文件
4. 定义结局和成就

---

## 八、技术栈建议

### 核心引擎
- TypeScript（类型安全）
- expr-eval（表达式解析）或自实现

### 前端UI
- React + TypeScript
- Zustand/Redux（状态管理）
- TailwindCSS（样式）
- Framer Motion（动画）

### 存储
- LocalStorage（简单存档）
- IndexedDB（大型存档）

### 构建工具
- Vite（快速开发）
- ESLint + Prettier（代码规范）

---

## 九、开发路线图

### Phase 1: 核心引擎（MVP）
- [ ] 数据结构定义
- [ ] EventEngine 基础实现
- [ ] TimeSystem 基础实现
- [ ] ConditionEvaluator（支持基础条件）
- [ ] EffectApplicator（支持基础效果）
- [ ] RuntimeState 管理

### Phase 2: 应用层
- [ ] GameManager
- [ ] SaveManager
- [ ] ConfigLoader
- [ ] 测试场景配置

### Phase 3: UI层（简单版）
- [ ] 事件展示
- [ ] 选项交互
- [ ] 属性显示
- [ ] 时间推进按钮

### Phase 4: 完整功能
- [ ] 复杂条件支持（表达式）
- [ ] 高级效果（条件效果、随机效果、延迟效果）
- [ ] 结局系统
- [ ] 成就系统
- [ ] 存档系统

### Phase 5: 打磨优化
- [ ] UI美化
- [ ] 动画效果
- [ ] 音效
- [ ] 性能优化
- [ ] 完整的场景内容

---

## 十、设计优势

### 1. 高度解耦和模块化
- **引擎与内容完全分离** - 核心引擎主题无关
- **卡包模块化** - 事件以卡包形式组织，独立开发和维护
- **统一事件格式** - 所有主题使用相同的事件配置结构
- **即插即用** - 新卡包无需修改代码，直接加载使用

### 2. 极强的内容可组合性
- **自由混搭** - 可同时激活多个兼容卡包（如：现代人生 + 超自然）
- **动态激活** - 游戏中可根据剧情动态加载/卸载卡包
- **依赖管理** - 自动处理卡包间的依赖和冲突关系
- **主题融合** - 创造独特的游戏体验（都市异能、废土求生等）

### 3. 灵活的时间系统
- 支持任意时间单位（年/月/日/时/分）
- 支持时间跳跃、延迟效果
- 时间相关的属性自动衰减

### 4. 强大的规则引擎
- 支持复杂的逻辑组合（AND/OR/NOT）
- 支持动态表达式评估
- 易于扩展新规则类型和条件

### 5. 丰富的效果系统
- **10种效果类型**：属性、标签、资源、时间、解锁、条件、随机、延迟、卡包激活/停用
- 支持条件效果、随机效果
- 效果可组合、可嵌套

### 6. 良好的可扩展性
- **新卡包开发简单** - 只需创建JSON配置，无需编程
- **MOD友好** - 玩家可自制卡包并分享
- **版本管理** - 卡包独立版本控制
- **热更新支持** - 可在不重启的情况下加载新卡包

### 7. 优秀的可维护性
- TypeScript 类型安全
- 模块化设计，职责清晰
- 清晰的目录结构
- 完整的文档和示例

---

## 十一、与传统设计的对比

| 特性 | 传统设计（场景独立） | 新设计（卡包系统） |
|------|---------------------|-------------------|
| 内容组织 | 每个场景独立配置 | 卡包模块化，可组合 |
| 主题切换 | 需要完全重新加载 | 动态激活/停用卡包 |
| 混合主题 | 不支持 | 支持多卡包组合 |
| 扩展性 | 需要修改代码 | 添加JSON配置即可 |
| MOD支持 | 困难 | 简单，拖放卡包文件 |
| 事件格式 | 各场景可能不同 | 统一格式，通用引擎 |

---

## 十二、下一步

### Phase 1: 核心架构实现
1. ✅ 完成架构设计文档
2. 定义TypeScript类型系统
3. 实现核心引擎类：
   - PackManager（卡包管理器）
   - EventEngine（事件引擎）
   - ConditionEvaluator（条件评估器）
   - EffectApplicator（效果应用器）
   - TimeSystem（时间系统）

### Phase 2: 配置文件和示例卡包
1. 创建 `game.json` 全局配置模板
2. 创建 `core` 核心卡包
3. 创建 `modern-life` 示例卡包（10-20个事件）
4. 编写卡包制作指南

### Phase 3: 基础UI
1. 实现卡包选择器界面
2. 实现游戏主界面
3. 实现事件展示和交互
4. 实现属性和状态显示

### Phase 4: 测试和优化
1. 测试卡包依赖和冲突检测
2. 测试事件触发逻辑
3. 测试动态激活/停用卡包
4. 性能优化

---

**准备好开始实现了吗？建议从定义TypeScript类型系统开始。**
