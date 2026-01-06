/**
 * 类型检查示例
 * 演示如何使用类型定义验证配置文件
 */

import {
  GameConfig,
  EventDefinition,
  EventPack,
  RuntimeState,
  Effect,
  Condition,
} from '../src/types';

// ===== 示例1：游戏配置类型检查 =====
const gameConfig: GameConfig = {
  gameId: 'life_simulator',
  version: '1.0.0',

  timeConfig: {
    timeUnit: 'year',
    timeUnitLabel: '岁',
    startTime: 0,
    endTime: 100,
    timeDisplayFormat: '{time}岁',
  },

  entitySchema: {
    attributes: [
      {
        id: 'health',
        name: '体质',
        type: 'number',
        defaultValue: 50,
        minValue: 0,
        maxValue: 100,
        displayMode: 'bar',
      },
    ],
    tags: [
      {
        id: 'occupation',
        name: '职业',
        type: 'exclusive',
        validValues: ['student', 'worker'],
      },
    ],
    resources: [],
  },

  gameRules: {
    maxEventsPerTurn: 2,
    allowManualTimeAdvance: true,
    autoSave: true,
    allowPackDynamicLoading: true,
    eventSelectionMode: 'weighted_random',
  },

  defaultPacks: ['core', 'modern-life'],
  endings: [],
  achievements: [],
};

console.log('✅ GameConfig 类型检查通过');

// ===== 示例2：事件定义类型检查 =====
const event: EventDefinition = {
  eventId: 'evt_test_001',
  packId: 'core',
  eventName: '测试事件',
  category: 'random',
  priority: 5,

  trigger: {
    time: {
      type: 'range',
      value: [10, 20],
    },
    probability: {
      base: 0.5,
    },
    limits: {
      maxTriggers: 1,
      cooldown: 5,
    },
  },

  content: {
    title: '测试标题',
    description: '测试描述',
  },

  choices: [
    {
      choiceId: 'choice_1',
      text: '选项1',
      outcome: {
        effects: [
          {
            type: 'modifyAttribute',
            attribute: 'health',
            operator: 'add',
            value: 10,
          },
        ],
      },
    },
  ],
};

console.log('✅ EventDefinition 类型检查通过');

// ===== 示例3：效果类型检查 =====
const effects: Effect[] = [
  {
    type: 'modifyAttribute',
    attribute: 'wealth',
    operator: 'add',
    value: 1000,
  },
  {
    type: 'modifyTag',
    operation: 'add',
    tag: 'skills',
    value: 'programming',
  },
  {
    type: 'conditional',
    condition: {
      rules: [
        {
          type: 'attribute',
          attribute: 'intelligence',
          operator: '>=',
          value: 70,
        },
      ],
    },
    trueEffects: [
      {
        type: 'modifyAttribute',
        attribute: 'reputation',
        operator: 'add',
        value: 20,
      },
    ],
    falseEffects: [],
  },
  {
    type: 'random',
    outcomes: [
      {
        probability: 0.5,
        effects: [
          {
            type: 'modifyAttribute',
            attribute: 'luck',
            operator: 'add',
            value: 10,
          },
        ],
      },
      {
        probability: 0.5,
        effects: [
          {
            type: 'modifyAttribute',
            attribute: 'luck',
            operator: 'subtract',
            value: 10,
          },
        ],
      },
    ],
  },
  {
    type: 'delayed',
    delay: 3,
    effects: [
      {
        type: 'modifyTag',
        operation: 'set',
        tag: 'education',
        value: 'bachelor',
      },
    ],
  },
  {
    type: 'activatePack',
    packId: 'supernatural',
    showNotification: true,
  },
];

console.log('✅ Effect[] 类型检查通过');

// ===== 示例4：条件类型检查 =====
const condition: Condition = {
  operator: 'AND',
  rules: [
    {
      type: 'attribute',
      attribute: 'age',
      operator: '>=',
      value: 18,
    },
    {
      type: 'tag',
      tag: 'education',
      operator: 'equals',
      value: 'high_school',
    },
    {
      type: 'eventHistory',
      eventId: 'evt_gaokao',
      operator: 'triggered',
    },
    {
      type: 'expression',
      expression: 'wealth > 1000 && happiness > 50',
    },
  ],
};

console.log('✅ Condition 类型检查通过');

// ===== 示例5：卡包定义类型检查 =====
const pack: EventPack = {
  packId: 'test-pack',
  metadata: {
    name: '测试卡包',
    description: '用于测试的卡包',
    version: '1.0.0',
  },

  dependencies: {
    requiredPacks: ['core'],
    conflictPacks: [],
    optionalPacks: [],
  },

  requiredAttributes: ['health', 'wealth'],
  requiredTags: ['occupation'],

  activation: {
    autoActivate: false,
  },

  events: [event],
  endings: [],
  achievements: [],
};

console.log('✅ EventPack 类型检查通过');

// ===== 示例6：运行时状态类型检查 =====
const runtimeState: RuntimeState = {
  simulationId: 'sim_001',
  gameId: 'life_simulator',
  currentTime: 18,
  startedAt: Date.now(),

  activePacks: [
    {
      packId: 'core',
      activatedAt: 0,
      isActive: true,
    },
  ],

  entity: {
    attributes: new Map([
      ['age', 18],
      ['health', 80],
      ['wealth', 1000],
    ]),
    tags: new Map([
      ['occupation', 'student'],
      ['education', 'high_school'],
    ]),
    resources: new Map(),
  },

  eventHistory: [
    {
      eventId: 'evt_001',
      packId: 'core',
      triggeredAt: 10,
      choiceId: 'choice_1',
      triggerCount: 1,
    },
  ],

  forcedEventQueue: [],
  delayedEffects: [],

  unlocked: {
    events: new Set(['evt_001']),
    achievements: new Set(),
    endings: new Set(),
    packs: new Set(['core']),
  },

  metadata: {
    playCount: 1,
    totalPlayTime: 3600,
    achievementsUnlocked: 0,
  },
};

console.log('✅ RuntimeState 类型检查通过');

// ===== 类型守卫示例 =====
function processEffect(effect: Effect): void {
  switch (effect.type) {
    case 'modifyAttribute':
      console.log(`修改属性: ${effect.attribute} ${effect.operator} ${effect.value}`);
      break;
    case 'modifyTag':
      console.log(`修改标签: ${effect.tag} ${effect.operation} ${effect.value}`);
      break;
    case 'conditional':
      console.log('条件效果');
      effect.trueEffects.forEach(processEffect);
      effect.falseEffects.forEach(processEffect);
      break;
    case 'random':
      console.log('随机效果');
      effect.outcomes.forEach(outcome => {
        outcome.effects.forEach(processEffect);
      });
      break;
    default:
      console.log(`其他效果类型: ${effect.type}`);
  }
}

effects.forEach(processEffect);
console.log('✅ 类型守卫测试通过');

console.log('\n🎉 所有类型检查通过！');
