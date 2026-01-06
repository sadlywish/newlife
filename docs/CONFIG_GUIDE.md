# 游戏配置文件说明 (game.json)

## 概述

`game.json` 是全局游戏配置文件，定义了游戏的核心系统、实体模式、规则等。所有主题卡包共用这一配置。

**文件路径：** `src/configs/game.json`

---

## 配置结构

### 1. 基础信息

```json
{
  "gameId": "life_simulator",
  "version": "1.0.0",
  "metadata": {
    "name": "人生模拟器",
    "description": "一个基于事件驱动的泛用人生模拟器",
    "author": "NewLife Team"
  }
}
```

| 字段 | 类型 | 说明 |
|------|------|------|
| `gameId` | string | 游戏唯一标识符 |
| `version` | string | 配置版本号（语义化版本） |
| `metadata.name` | string | 游戏显示名称 |
| `metadata.description` | string | 游戏描述 |
| `metadata.author` | string | 作者信息 |

---

### 2. 时间系统配置 (timeConfig)

```json
{
  "timeConfig": {
    "timeUnit": "year",
    "timeUnitLabel": "岁",
    "startTime": 0,
    "endTime": 100,
    "timeDisplayFormat": "{time}岁"
  }
}
```

| 字段 | 类型 | 可选值 | 说明 |
|------|------|--------|------|
| `timeUnit` | string | year, month, day, hour, minute | 时间单位 |
| `timeUnitLabel` | string | - | 时间单位的本地化标签 |
| `startTime` | number | - | 游戏开始时间 |
| `endTime` | number/null | - | 游戏结束时间（null为无限） |
| `timeDisplayFormat` | string | - | 时间显示格式，{time}为占位符 |

**示例：**
- 人生模拟器：`"year"`, 0-100岁
- 奇幻冒险：`"day"`, 1-365天
- 太空求生：`"minute"`, 0-120分钟

---

### 3. 实体模式 (entitySchema)

#### 3.1 属性 (attributes)

定义角色的数值型属性。

```json
{
  "id": "health",
  "name": "体质",
  "type": "number",
  "defaultValue": 50,
  "minValue": 0,
  "maxValue": 100,
  "displayMode": "bar",
  "description": "身体健康状况",
  "decay": {
    "rate": -0.5,
    "perTimeUnit": 1,
    "startCondition": "age >= 40",
    "accelerationRate": 1.1
  }
}
```

**字段说明：**

| 字段 | 类型 | 必需 | 说明 |
|------|------|------|------|
| `id` | string | ✓ | 属性唯一标识符 |
| `name` | string | ✓ | 属性显示名称 |
| `type` | string | ✓ | 数据类型（目前仅支持number） |
| `defaultValue` | number | ✓ | 默认初始值 |
| `minValue` | number/null | ✓ | 最小值（null为无限制） |
| `maxValue` | number/null | ✓ | 最大值（null为无限制） |
| `displayMode` | string | ✓ | 显示模式：bar（进度条）、number（数字）、hidden（隐藏） |
| `description` | string | - | 属性描述 |
| `autoIncrement` | object | - | 自动增长配置（如年龄） |
| `decay` | object | - | 自然衰减配置 |

**autoIncrement 配置：**
```json
{
  "rate": 1,              // 每次增长量
  "perTimeUnit": 1        // 每多少时间单位增长一次
}
```

**decay 配置：**
```json
{
  "rate": -0.5,                    // 每次衰减量
  "perTimeUnit": 1,                // 每多少时间单位衰减一次
  "startCondition": "age >= 40",   // 开始衰减的条件
  "accelerationRate": 1.1          // 衰减加速率（可选）
}
```

#### 3.2 标签 (tags)

定义角色的分类型或状态型属性。

```json
{
  "id": "occupation",
  "name": "职业",
  "type": "exclusive",
  "category": "identity",
  "validValues": ["unemployed", "student", "worker"],
  "valueLabels": {
    "unemployed": "无业",
    "student": "学生"
  },
  "defaultValue": "unemployed"
}
```

**字段说明：**

| 字段 | 类型 | 必需 | 说明 |
|------|------|------|------|
| `id` | string | ✓ | 标签唯一标识符 |
| `name` | string | ✓ | 标签显示名称 |
| `type` | string | ✓ | 标签类型：exclusive（互斥）、stackable（可叠加） |
| `category` | string | - | 标签分类（用于UI分组） |
| `validValues` | array | ✓ | 有效值列表 |
| `valueLabels` | object | - | 值的本地化标签 |
| `defaultValue` | string/array | - | 默认值（exclusive为string，stackable为array） |
| `maxCount` | number | - | stackable类型的最大数量 |
| `autoUpdate` | object | - | 自动更新规则 |

**标签类型：**
- **exclusive（互斥）**：同一时间只能有一个值（如职业、婚姻状态）
- **stackable（可叠加）**：可以同时拥有多个值（如技能、性格特质）

**autoUpdate 配置：**
```json
{
  "rules": [
    {"condition": "age >= 18 && age <= 30", "value": "young_adult"},
    {"condition": "age >= 31 && age <= 50", "value": "adult"}
  ]
}
```

#### 3.3 资源 (resources)

定义角色拥有的集合型资源。

```json
{
  "id": "inventory",
  "name": "物品栏",
  "type": "collection",
  "description": "拥有的物品",
  "maxCapacity": 50
}
```

**资源类型：**
- **collection**：物品集合（如背包）
- **map**：键值对映射（如NPC关系值）

---

### 4. 游戏规则 (gameRules)

```json
{
  "gameRules": {
    "maxEventsPerTurn": 2,
    "allowManualTimeAdvance": true,
    "autoSave": true,
    "autoSaveInterval": 5,
    "allowPackDynamicLoading": true,
    "eventSelectionMode": "weighted_random",
    "deathConditions": [...],
    "criticalThresholds": {...}
  }
}
```

| 字段 | 类型 | 说明 |
|------|------|------|
| `maxEventsPerTurn` | number | 每回合最多触发的事件数量 |
| `allowManualTimeAdvance` | boolean | 是否允许手动推进时间 |
| `autoSave` | boolean | 是否自动保存 |
| `autoSaveInterval` | number | 自动保存间隔（时间单位） |
| `allowPackDynamicLoading` | boolean | 是否允许游戏中动态加载卡包 |
| `eventSelectionMode` | string | 事件选择模式（weighted_random / priority） |

#### 4.1 死亡条件 (deathConditions)

```json
{
  "type": "attribute",
  "attribute": "health",
  "operator": "<=",
  "value": 0,
  "probability": 1.0,
  "message": "由于健康耗尽而去世"
}
```

支持的条件类型：
- `attribute`：属性条件
- `tag`：标签条件
- `expression`：表达式条件

#### 4.2 临界阈值 (criticalThresholds)

定义属性的警告和危险阈值。

```json
{
  "health": {
    "critical": 20,    // 低于此值为危险
    "warning": 40      // 低于此值为警告
  }
}
```

---

### 5. 默认卡包 (defaultPacks)

```json
{
  "defaultPacks": [
    "core",
    "modern-life"
  ]
}
```

快速开始模式下默认激活的卡包列表。

---

### 6. 结局定义 (endings)

```json
{
  "endingId": "wealthy_ending",
  "name": "富甲一方",
  "description": "你积累了巨额财富，成为了人生赢家",
  "condition": {
    "operator": "AND",
    "rules": [
      {"type": "attribute", "attribute": "wealth", "operator": ">=", "value": 1000000}
    ]
  },
  "priority": 5,
  "unlockAchievement": "billionaire"
}
```

**字段说明：**
- `endingId`：结局唯一ID
- `name`：结局名称
- `description`：结局描述
- `condition`：触发条件（同事件条件系统）
- `priority`：优先级（数字越大优先级越高）
- `unlockAchievement`：解锁的成就ID（可选）

**结局优先级：**
当多个结局条件同时满足时，选择优先级最高的。

---

### 7. 成就定义 (achievements)

```json
{
  "achievementId": "billionaire",
  "name": "亿万富翁",
  "description": "积累财富超过100万",
  "icon": "💰",
  "condition": {
    "rules": [
      {"type": "attribute", "attribute": "wealth", "operator": ">=", "value": 1000000}
    ]
  },
  "points": 50
}
```

**字段说明：**
- `achievementId`：成就唯一ID
- `name`：成就名称
- `description`：成就描述
- `icon`：成就图标（emoji或图片路径）
- `condition`：解锁条件
- `points`：成就分数

---

## 配置示例对比

### 人生模拟器配置
```json
{
  "timeConfig": {
    "timeUnit": "year",
    "startTime": 0,
    "endTime": 100
  },
  "entitySchema": {
    "attributes": [
      {"id": "age", "name": "年龄"},
      {"id": "wealth", "name": "财富"},
      {"id": "intelligence", "name": "智力"}
    ]
  }
}
```

### 奇幻冒险配置
```json
{
  "timeConfig": {
    "timeUnit": "day",
    "startTime": 1,
    "endTime": null
  },
  "entitySchema": {
    "attributes": [
      {"id": "hp", "name": "生命值", "maxValue": 100},
      {"id": "mana", "name": "法力值", "maxValue": 50},
      {"id": "level", "name": "等级"}
    ],
    "tags": [
      {"id": "class", "name": "职业", "validValues": ["warrior", "mage"]}
    ]
  }
}
```

### 太空求生配置
```json
{
  "timeConfig": {
    "timeUnit": "minute",
    "startTime": 0,
    "endTime": 120
  },
  "entitySchema": {
    "attributes": [
      {
        "id": "oxygen",
        "name": "氧气",
        "decay": {"rate": -1, "perTimeUnit": 1}
      }
    ]
  },
  "gameRules": {
    "maxEventsPerTurn": 1,
    "allowManualTimeAdvance": false
  }
}
```

---

## 最佳实践

### 1. 属性设计建议

**核心属性（6-10个）：**
- 健康类：health, stamina, energy
- 精神类：happiness, stress, sanity
- 社交类：charisma, reputation
- 能力类：intelligence, strength, creativity
- 资源类：wealth, experience, mana

**显示模式选择：**
- `bar`：适合0-100范围的百分比属性
- `number`：适合无上限或大范围的数值（如财富、经验）
- `hidden`：适合内部计算用的属性（如幸运值）

### 2. 标签设计建议

**互斥标签（exclusive）：**
- 身份类：职业、学历、婚姻状态
- 阶段类：人生阶段、游戏阶段
- 状态类：健康状态（单一主要状态）

**叠加标签（stackable）：**
- 能力类：技能、特长
- 性格类：性格特质
- 收集类：称号、buff/debuff

### 3. 时间系统建议

| 主题类型 | 时间单位 | 范围 | 事件频率 |
|---------|---------|------|---------|
| 人生模拟 | year | 0-100 | 1-2事件/年 |
| RPG冒险 | day | 无限 | 2-3事件/天 |
| 生存游戏 | hour/minute | 有限 | 1事件/时间单位 |

### 4. 平衡性建议

**属性初始值：**
- 大部分属性默认值设为50（满值100）
- 给玩家成长空间
- 避免初始过强或过弱

**衰减设计：**
- 体质等属性40岁后开始衰减
- 加速率设为1.05-1.1（每年增加5-10%衰减速度）
- 给予玩家中年危机感

**死亡条件：**
- 多条件综合判断
- 给予一定概率（而非必死）
- 提供抢救/逆转机会

---

## 验证和测试

### 使用JSON Schema验证

```bash
# 安装验证工具
npm install -g ajv-cli

# 验证配置文件
ajv validate -s game.schema.json -d game.json
```

### 常见错误

1. **属性ID重复**
   ```json
   // ❌ 错误
   {"id": "health", ...}
   {"id": "health", ...}  // 重复ID
   ```

2. **时间单位不匹配**
   ```json
   // ❌ 错误
   "timeUnit": "year",
   "autoIncrement": {"perTimeUnit": 1}  // 年龄每年+1 ✓
   "decay": {"rate": -1, "perTimeUnit": 1}  // 健康每年-1太快 ✗
   ```

3. **条件表达式错误**
   ```json
   // ❌ 错误
   "startCondition": "age > 40"  // 应为 >=
   ```

---

## 下一步

1. 阅读 [卡包制作指南](PACK_GUIDE.md) 了解如何创建事件卡包
2. 查看 [事件配置指南](EVENT_GUIDE.md) 学习事件定义
3. 参考 [API文档](API.md) 了解引擎接口

---

**修订历史：**
- v1.0.0 (2026-01-06) - 初始版本
