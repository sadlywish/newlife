# 配置文件说明

## 已创建的配置文件

### 1. 全局游戏配置

**文件路径：** `src/configs/game.json`

这是游戏的核心配置文件，定义了：
- ⏰ **时间系统**：年为单位，0-100岁
- 👤 **实体模式**：10个核心属性，7个标签类别
- 🎮 **游戏规则**：每回合最多2个事件，自动保存等
- 🎯 **结局系统**：4个预设结局
- 🏆 **成就系统**：5个基础成就

**核心属性（10个）：**
```
年龄(age)、体质(health)、智力(intelligence)、魅力(charisma)
力量(strength)、财富(wealth)、快乐(happiness)、压力(stress)
名望(reputation)、幸运(luck)
```

**标签系统（7类）：**
```
人生阶段、性别、学历、职业、婚姻状态、性格特质、技能、健康状况
```

### 2. 核心事件包 (Core Pack)

**文件路径：** `src/event-packs/core/`

#### pack.json
- 卡包ID: `core`
- 无依赖，自动激活
- 提供通用基础事件

#### events.json
包含3个通用事件：

| 事件ID | 名称 | 类型 | 说明 |
|--------|------|------|------|
| evt_core_001_cold | 感冒了 | random | 健康相关的随机事件 |
| evt_core_002_windfall | 意外之财 | random | 幸运值影响的财富事件 |
| evt_core_003_stress_relief | 压力过大 | milestone | 压力管理事件 |

**事件特色：**
- ✅ 多选项系统（2-3个选择）
- ✅ 条件效果（conditional effects）
- ✅ 延迟效果（delayed effects）
- ✅ 随机结果（random outcomes）

### 3. 现代人生主题包 (Modern Life Pack)

**文件路径：** `src/event-packs/modern-life/`

#### pack.json
- 卡包ID: `modern-life`
- 依赖: `core`
- 冲突: `fantasy-rpg`, `zombie-survival`
- 包含2个专属结局、3个专属成就

#### events/education.json
包含4个教育阶段事件：

| 事件ID | 名称 | 年龄 | 类型 | 说明 |
|--------|------|------|------|------|
| evt_modern_edu_001_elementary | 入学 | 6岁 | milestone | 强制触发 |
| evt_modern_edu_002_middle_school | 升入初中 | 12岁 | milestone | 强制触发 |
| evt_modern_edu_003_gaokao | 高考 | 18岁 | milestone | 人生重要选择 |
| evt_modern_edu_004_graduate | 大学毕业 | 22岁 | milestone | 职业路线分岔 |

**高考事件特色：**
- 智力值影响结果
- 3种选择：正常发挥 / 考前突击 / 放弃高考
- 条件嵌套效果（根据智力值分级结果）

**大学毕业特色：**
- 3种职业路线：工作 / 读研 / 创业
- 创业有30%成功率，可获得10万财富

---

## 配置文件结构

```
newlife/
├── src/
│   ├── configs/
│   │   └── game.json                    # 全局游戏配置 ✅
│   │
│   └── event-packs/
│       ├── core/                         # 核心事件包 ✅
│       │   ├── pack.json                 # 卡包元数据
│       │   └── events.json               # 事件列表（3个事件）
│       │
│       └── modern-life/                  # 现代人生主题包 ✅
│           ├── pack.json                 # 卡包元数据
│           └── events/
│               └── education.json        # 教育类事件（4个事件）
│
└── docs/
    ├── ARCHITECTURE.md                   # 架构设计文档 ✅
    └── CONFIG_GUIDE.md                   # 配置文件详细说明 ✅
```

---

## 快速开始

### 1. 查看全局配置
```bash
cat src/configs/game.json
```

### 2. 查看核心事件包
```bash
cat src/event-packs/core/pack.json
cat src/event-packs/core/events.json
```

### 3. 查看现代人生事件包
```bash
cat src/event-packs/modern-life/pack.json
cat src/event-packs/modern-life/events/education.json
```

---

## 配置文件设计亮点

### 1. 智能属性系统

**自动增长：**
```json
{
  "id": "age",
  "autoIncrement": {
    "rate": 1,
    "perTimeUnit": 1
  }
}
```
年龄每年自动+1

**自然衰减：**
```json
{
  "id": "health",
  "decay": {
    "rate": -0.5,
    "perTimeUnit": 1,
    "startCondition": "age >= 40",
    "accelerationRate": 1.1
  }
}
```
40岁后体质开始衰减，每年-0.5，且逐年加速

### 2. 智能标签系统

**自动更新：**
```json
{
  "id": "life_stage",
  "autoUpdate": {
    "rules": [
      {"condition": "age >= 18 && age <= 30", "value": "young_adult"}
    ]
  }
}
```
根据年龄自动切换人生阶段

### 3. 复杂事件效果

**条件嵌套：**
```json
{
  "type": "conditional",
  "condition": {"rules": [{"type": "attribute", "attribute": "intelligence", "operator": ">=", "value": 70}]},
  "trueEffects": [
    {"type": "modifyTag", "tag": "education", "value": "bachelor"}
  ],
  "falseEffects": [
    // 嵌套另一个条件判断
  ]
}
```

**延迟效果：**
```json
{
  "type": "delayed",
  "delay": 3,
  "effects": [
    {"type": "modifyTag", "tag": "education", "value": "master"}
  ]
}
```
3年后自动获得硕士学位

**随机结果：**
```json
{
  "type": "random",
  "outcomes": [
    {"probability": 0.3, "effects": [/* 成功 */]},
    {"probability": 0.5, "effects": [/* 普通 */]},
    {"probability": 0.2, "effects": [/* 失败 */]}
  ]
}
```

### 4. 灵活的触发系统

**精确时间触发：**
```json
"trigger": {
  "time": {"type": "exact", "exactValue": 18},
  "probability": {"base": 1.0}
}
```
18岁必定触发（高考）

**条件触发：**
```json
"trigger": {
  "time": {"type": "range", "value": [15, 80]},
  "conditions": {
    "rules": [
      {"type": "attribute", "attribute": "stress", "operator": ">=", "value": 70}
    ]
  }
}
```
压力≥70时可能触发

**冷却机制：**
```json
"limits": {
  "maxTriggers": 3,
  "cooldown": 5
}
```
最多触发3次，每次间隔5年

---

## 事件统计

### 当前事件数量
- **Core Pack**: 3个事件
- **Modern Life Pack**: 4个事件（教育类）
- **总计**: 7个事件

### 事件类别分布
- **milestone（里程碑）**: 5个
- **random（随机）**: 2个

### 选项复杂度
- **无选项事件**: 2个（自动触发）
- **2选项事件**: 1个
- **3选项事件**: 4个

---

## 下一步扩展计划

### 1. 完善 modern-life 卡包
- [ ] 添加职业类事件（career.json）
- [ ] 添加感情类事件（relationship.json）
- [ ] 添加财富类事件（wealth.json）
- [ ] 添加社交类事件（social.json）

### 2. 创建新卡包
- [ ] fantasy-rpg（奇幻冒险）
- [ ] supernatural（超自然）
- [ ] zombie-survival（僵尸求生）

### 3. 系统完善
- [ ] 创建 JSON Schema 验证
- [ ] 编写卡包制作指南
- [ ] 创建事件编辑器工具

---

## 配置文件质量检查

✅ **语法检查**
```bash
# 验证JSON格式
cat src/configs/game.json | python -m json.tool
cat src/event-packs/core/events.json | python -m json.tool
```

✅ **字段完整性**
- 所有必需字段都已定义
- 所有事件都包含packId
- 所有条件都包含operator

✅ **逻辑一致性**
- 属性ID在game.json中定义
- 标签值在validValues中
- 事件条件引用的属性/标签都存在

---

## 参考文档

- [架构设计文档](docs/ARCHITECTURE.md) - 系统整体架构
- [配置文件指南](docs/CONFIG_GUIDE.md) - 详细配置说明
- [卡包制作指南](docs/PACK_GUIDE.md) - 如何创建新卡包（待编写）

---

**最后更新：** 2026-01-06
**配置版本：** 1.0.0
**状态：** ✅ Phase 2 完成 - 配置文件和示例卡包已就绪
