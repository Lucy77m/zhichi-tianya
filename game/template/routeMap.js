// 防剧透「书卷命途图」：聚合本机所有已通路线码，仅点亮亲身走过的分支与结局。
// 未走过的节点一律以暗墨虚线格显示「未曾行至」，绝不剧透未见文案或结局名。
import { playPageFlip, playUiClick, suppressEscapePanic } from './cues.js';

const { createElement: h, useEffect, useMemo } = globalThis.__WEBGAL_UI_SDK__.react;

const ROUTE_STAGES = [
  {
    id: 'day1',
    era: '第一日',
    sub: '腊月二十八 · 灯灭',
    groups: [
      {
        id: 'deng',
        title: '灯阁',
        index: 0,
        replayIndex: 0,
        branches: [
          { val: '1', label: '写进灯簿' },
          { val: '2', label: '油灯顶上' },
        ],
      },
      {
        id: 'da',
        title: '早课',
        index: 1,
        replayIndex: 1,
        branches: [
          { val: '1', label: '答「诸灯安好」' },
          { val: '2', label: '请单独禀报' },
          { val: '3', label: '当众报灭灯' },
        ],
      },
      {
        id: 'meng',
        title: '回廊',
        index: 2,
        replayIndex: 2,
        branches: [
          { val: '1', label: '对孟铎说实话' },
          { val: '2', label: '一直瞒着孟铎' },
          { val: '3', label: '雪亭才说实话' },
        ],
      },
      {
        id: 'tan',
        title: '午后登阁',
        index: 3,
        branches: [
          { val: '1', label: '当面点破' },
          { val: '2', label: '装作不知' },
        ],
      },
    ],
  },
  {
    id: 'day2',
    era: '第二日',
    sub: '腊月二十九 · 索灯',
    groups: [
      {
        id: 'zhou',
        title: '核灯',
        index: 4,
        replayIndex: 3,
        branches: [
          { val: '1', label: '告诉周莹一半' },
          { val: '2', label: '赶周莹下楼' },
        ],
      },
      {
        id: 'xian',
        title: '午时先往',
        index: 5,
        branches: [
          { val: '1', label: '先去寒泉药庐' },
          { val: '2', label: '先去雪亭' },
        ],
      },
      {
        id: 'xin',
        title: '敲门',
        index: 6,
        replayIndex: 4,
        branches: [
          { val: '1', label: '开了门' },
          { val: '2', label: '没有开门' },
        ],
      },
    ],
  },
  {
    id: 'day3',
    era: '第三日',
    sub: '除夕白昼 · 当面问卷',
    groups: [
      {
        id: 'lin',
        title: '药庐',
        index: 7,
        replayIndex: 5,
        branches: [
          { val: '1', label: '问开了林素' },
          { val: '2', label: '未问开林素' },
        ],
      },
      {
        id: 'hall',
        title: '大殿',
        index: 8,
        replayIndex: 6,
        branches: [
          { val: '1', label: '问开了师尊' },
          { val: '2', label: '未问开师尊' },
        ],
      },
    ],
  },
  {
    id: 'end',
    era: '除夕终局',
    sub: '红泥坡与上元',
    groups: [
      {
        id: 'ending',
        title: '五盏灯',
        index: 9,
        branches: [
          { val: '1', label: '结局一 · 熄灯' },
          { val: '2', label: '结局二 · 借火', replayIndex: 7 },
          { val: '3', label: '结局三 · 长夜' },
          { val: '4', label: '结局四 · 破局' },
          { val: '5', label: '真结局 · 再点', replayIndex: 7 },
        ],
      },
    ],
  },
];

export function RouteMap({ routes = [], currentRoute = '', onClose, onReplay }) {
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        suppressEscapePanic();
        playPageFlip();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  const pool = useMemo(() => {
    const list = [];
    if (currentRoute) list.push(currentRoute);
    for (const r of routes) {
      if (r && !list.includes(r)) list.push(r);
    }
    return list;
  }, [routes, currentRoute]);

  const stats = useMemo(() => {
    let unlockedNodes = 0;
    let totalNodes = 0;
    for (const col of ROUTE_STAGES) {
      for (const g of col.groups) {
        for (const b of g.branches) {
          totalNodes++;
          if (pool.some(code => code[g.index] === b.val)) unlockedNodes++;
        }
      }
    }
    return { unlockedNodes, totalNodes };
  }, [pool]);

  const findRouteFor = (digitIndex, val) => {
    if (currentRoute && currentRoute[digitIndex] === val) return currentRoute;
    return pool.find(code => code[digitIndex] === val) || null;
  };

  return h('section', {
    className: 'journal routeMap',
    'aria-label': '书卷命途图',
    'data-route': currentRoute,
  },
    h('div', { className: 'routeMapTop' },
      h('div', { className: 'routeMapHeading' },
        h('span', { className: 'routeMapSeal', 'aria-hidden': true }, '命途'),
        h('h2', null, '书卷命途图'),
        h('small', null, `已行 ${stats.unlockedNodes} / ${stats.totalNodes} 处 · 已录 ${pool.length} 趟`)),
      h('button', {
        type: 'button',
        className: 'routeMapBack',
        onClick: () => { playPageFlip(); onClose(); },
      }, '返回回望')),
    h('div', { className: 'routeMapColumns' },
      ...ROUTE_STAGES.map((col, colIdx) => h('div', {
        key: col.id,
        className: 'routeCol' + (col.id === 'end' ? ' routeColEnd' : ''),
      },
        h('div', { className: 'routeColHead' },
          h('span', { className: 'routeColStep' }, `卷${'一二三四'[colIdx]}`),
          h('strong', null, col.era),
          h('small', null, col.sub)),
        h('div', { className: 'routeColBody' },
          ...col.groups.map(group => h('div', { key: group.id, className: 'routeGroup' },
            h('div', { className: 'routeGroupHead' },
              h('h3', null, group.title),
              typeof group.replayIndex === 'number' && onReplay && h('span', { className: 'routeAnchorTag' }, '可重走')),
            h('div', { className: 'routeNodes' },
              ...group.branches.map(branch => {
                const matched = findRouteFor(group.index, branch.val);
                if (!matched) {
                  return h('div', {
                    key: branch.val,
                    className: 'routeNode locked',
                    'data-locked': 'true',
                    'aria-label': `${group.title}：未曾行至`,
                  }, h('span', null, '未曾行至'));
                }
                const isCurrent = Boolean(currentRoute && currentRoute[group.index] === branch.val);
                // 红泥坡挂在两盏上过坡的灯上，没走到时和别的格子一样只写「未曾行至」。
                const replayIndex = branch.replayIndex ?? group.replayIndex;
                const canJump = typeof replayIndex === 'number' && typeof onReplay === 'function';
                if (canJump) {
                  return h('button', {
                    key: branch.val,
                    type: 'button',
                    className: 'routeNode unlocked clickable' + (isCurrent ? ' current' : '') + (col.id === 'end' ? ' endingNode' : ''),
                    'data-unlocked': 'true',
                    'data-replay-node': replayIndex,
                    'data-node-route': matched,
                    onClick: () => {
                      playUiClick();
                      onReplay(replayIndex, matched);
                    },
                  },
                    h('span', { className: 'routeNodeLabel' }, branch.label),
                    h('em', { className: 'routeNodeGo' }, branch.replayIndex ? '重回坡上 ›' : '重走 ›'));
                }
                return h('div', {
                  key: branch.val,
                  className: 'routeNode unlocked' + (isCurrent ? ' current' : '') + (col.id === 'end' ? ' endingNode' : ''),
                  'data-unlocked': 'true',
                },
                  h('span', { className: 'routeNodeLabel' }, branch.label),
                  isCurrent && h('em', { className: 'routeNodeMark' }, '此行'));
              })))))))),
    h('footer', { className: 'routeMapFoot' },
      h('span', null, '仅亮亲身走过的脉络；点选标有「重走」的已行节点，可直接从该处续写新途。')));
}
