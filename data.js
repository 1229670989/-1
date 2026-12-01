/* 速算技巧 · 八关数据与题目生成器
 * 每关：id / 名称 / 一句话 / 原理讲解 / 题目生成器 gen()
 * gen() 每次生成一道题：{ title, expr, ans, opts, tip }
 */
(function () {
  const rnd = (n) => Math.floor(Math.random() * n);
  const ri = (a, b) => a + rnd(b - a + 1);
  const pick = (a) => a[rnd(a.length)];
  const shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = rnd(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const r1 = (v) => (Math.round(v * 10) / 10).toFixed(1);
  // 显示用：整数值去掉多余的 .0
  const fx = (v) => {
    const s = r1(v);
    return s.slice(-2) === '.0' ? s.slice(0, -2) : s;
  };
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);

  // 把正确答案 + 干扰项凑成 4 个不重复选项并打乱
  function optsFrom(ans, list) {
    ans = String(ans);
    const set = new Set([ans]);
    for (const c of list) {
      if (set.size >= 4) break;
      if (c !== undefined && c !== null) set.add(String(c));
    }
    let guard = 0;
    const base = Number(ans);
    while (set.size < 4 && guard++ < 80) {
      const d = (guard % 2 ? 1 : -1) * (Math.floor(guard / 2) + 1);
      if (!Number.isFinite(base)) break;
      set.add(ans.indexOf('.') >= 0 ? (base + d * 0.1).toFixed(1) : String(base + d));
    }
    return shuffle([...set]);
  }

  /* ---------------- 第一关 · 放缩法 ---------------- */
  const L1 = {
    id: 'fangsuo',
    cn: '一',
    name: '放缩法',
    emoji: '🧠',
    color: '#7c5cff',
    tagline: '先学会把难算式子变成顺手式子',
    learn: {
      sections: [
        {
          title: '一、基本原理', tag: '原理', type: 'text',
          body: '分子、分母同比例增减，分数数值不变。'
        },
        {
          title: '二、两条缩放规则', tag: '规则', type: 'list',
          intro: '计算统一截取前三位有效数字。',
          items: [
            '分母 ± 前一位 n 倍，分子同步 ± 自身前一位 n 倍。',
            '分母 ± 前两位 n 倍，分子同步 ± 自身前两位 n 倍。'
          ]
        },
        {
          title: '三、适用题型', tag: '题型', type: 'text',
          body: '资料分析乘除、分数、比重、基期、平均数估算。'
        },
        {
          title: '例题 1', tag: '例题', type: 'example', expr: '310 / 103',
          rows: [
            ['思路', '分母 103 减 3（前一位 1 倍）凑 100，分子同步减 3 × 3 = 9。'],
            ['计算', '(310 − 9) / (103 − 3) = 301 / 100 = 3.01'],
            ['解析', '化分母为整百，简化除法。']
          ]
        },
        {
          title: '例题 2', tag: '例题', type: 'example', expr: '310 / 182',
          rows: [
            ['思路', '分母 182 加 18（前两位 1 倍）凑 200，分子同步加 31。'],
            ['计算', '(310 + 31) / (182 + 18) = 341 / 200 = 1.705'],
            ['解析', '使用前两位缩放，误差更小，优先推荐。']
          ]
        },
        {
          title: '例题 3 · 复合型拆分', tag: '例题', type: 'example', expr: '310 / 113',
          rows: [
            ['思路', '分母 113 需减 13，拆分为 11 + 2；11 = 分母前两位 1 倍，2 = 分母前一位 2 倍；分子对应同步减 31、6。'],
            ['计算', '(310 − 31 − 6) / (113 − 11 − 2) = 273 / 100 = 2.73'],
            ['解析', '无单一倍数时拆分缩放，以两位修正为主、一位微调为辅。']
          ]
        },
        {
          title: '例题 4 · 误差反例', tag: '例题', type: 'example', expr: '294 / 109',
          rows: [
            ['思路', '目标分母 109 − 9 = 100。这里专门演示避坑：如果直接拿分子首位去硬乘差值，容易失真。'],
            ['错误算法', '分子首位 2 × 9 = 18，分子 294 − 18 = 276，结果 2.76，会匹配错误选项。'],
            ['正确算法', '分子前三位 294，分母变动 9，对应变动比例约 9%；修正值 = 294 × 9% ≈ 2.9 × 9 = 27，分子 294 − 27 = 267，所以 (294 − 27) / (109 − 9) = 267 / 100 = 2.67。'],
            ['解析', '差值较大时，不能只取首位相乘，应该按整体比例估修正值，才能规避精度失衡。该题最终应匹配更接近的正确答案 2.69。']
          ]
        }
      ],
      tips: {
        title: '补充提示', tag: '做题提醒',
        items: [
          '仅做估算，无精确值，结合选项判断。',
          '优先使用前两位缩放，单纯用个位缩放易出现精度失衡。',
          '差值无法匹配倍数时，可分步拆分修正。',
          '若凑整时差值偏大，不要直接拿首位硬乘，优先按整体比例估修正值。'
        ]
      }
    },
    gen() {
      // 三位数除法：被除数、除数都是三位数。
      // 结果小于 1 的题占多数（约 2/3），结果大于 1 的少一些。
      const wantSmall = Math.random() < 0.68;
      let R, B, A, diff;

      if (wantSmall) {
        R = pick([200, 300, 400, 500, 600, 700, 800, 900]);
        diff = ri(3, Math.max(4, Math.round(R * 0.06)));
        if (Math.random() < 0.5) diff = -diff;
        B = R + diff;
        const lo = Math.max(100, Math.ceil(B * 0.55));
        A = ri(lo, B - 1);
      } else {
        R = pick([100, 200, 300, 400, 500, 600]);
        diff = ri(3, Math.max(4, Math.round(R * 0.06)));
        if (Math.random() < 0.5) diff = -diff;
        B = R + diff;
        if (B < 100) { B = 100 + Math.abs(diff); diff = B - R; }
        const hi = Math.min(999, Math.round(B * 2.4));
        A = ri(B + 1, Math.max(B + 1, hi));
      }

      const exact = A / B;
      const ans = exact.toFixed(2);
      const adj = Math.round((A * Math.abs(diff)) / B);   // 分子同步调整量
      const newA = diff > 0 ? A - adj : A + adj;
      const approx = (newA / R).toFixed(2);
      const up = diff > 0;                                // 分母是减还是加
      return {
        title: '用放缩法把分母凑成 ' + R + '，结果最接近',
        expr: A + ' ÷ ' + B,
        ans,
        opts: optsFrom(ans, [
          (exact * 1.03).toFixed(2), (exact * 0.97).toFixed(2),
          (exact * 1.07).toFixed(2), (exact * 0.93).toFixed(2),
          (exact * 1.14).toFixed(2), (exact * 0.86).toFixed(2)
        ]),
        tip: '分母 ' + B + (up ? ' 减 ' : ' 加 ') + Math.abs(diff) + ' 凑 ' + R +
          '，分子同比例' + (up ? '减 ' : '加 ') + adj + ' → ' + newA + ' ÷ ' + R +
          ' = ' + approx + '，精确值 ' + ans
      };
    }
  };

  /* ---------------- 第二关 · 截位直除 ---------------- */
  const L2 = {
    id: 'jiewei',
    cn: '二',
    name: '截位直除',
    emoji: '✂️',
    color: '#22c55e',
    tagline: '大数除法先看首位和有效位',
    learn: [
      { t: '什么时候用', p: '资料分析里最常见的一步：大数除以小数，求比重、求倍数、求基期。' },
      { t: '怎么做', p: '分子分母都只留前 3 位有效数字（或除数截成 1 位小数），然后直接除到 2~3 位。截位带来的误差通常在 1% 以内，足够在 4 个选项里挑出唯一一个。' },
      { t: '例题', p: '312.7 ÷ 4.83 → 313 ÷ 4.8 ≈ 65.2，实际 64.7。选项只有一个在 65 左右，选它。' },
      { t: '注意', p: '截位要「四舍五入」而不是全砍掉；分子截位后变小、分母截位后变小，误差方向要心里有数。' }
    ],
    gen() {
      const A = ri(1000, 9990) / 10;
      const B = ri(105, 995) / 100;
      const v = A / B;
      const ans = fx(v);
      const B1 = Number(B.toFixed(1));
      const approx = fx(A / B1);
      return {
        title: '用截位直除，结果最接近',
        expr: A.toFixed(1) + ' ÷ ' + B.toFixed(2),
        ans,
        opts: optsFrom(ans, [
          fx(v * 1.04), fx(v * 0.96), fx(v * 1.1), fx(v * 0.9), fx(v * 1.18), fx(v * 0.82)
        ]),
        tip: '除数截成一位小数：' + A.toFixed(1) + ' ÷ ' + B1 + ' ≈ ' + approx +
          '，与精确值 ' + ans + ' 只差一点点，足够定选项'
      };
    }
  };

  /* ---------------- 第三关 · 特殊分数法 ---------------- */
  // [百分数, 分子, 分母]
  const SPEC = [
    [12.5, 1, 8], [16.7, 1, 6], [20, 1, 5], [25, 1, 4], [33.3, 1, 3],
    [14.3, 1, 7], [11.1, 1, 9], [37.5, 3, 8], [62.5, 5, 8], [6.25, 1, 16],
    [75, 3, 4], [40, 2, 5], [60, 3, 5], [80, 4, 5], [50, 1, 2], [10, 1, 10]
  ];
  const L3 = {
    id: 'teshu',
    cn: '三',
    name: '特殊分数法',
    emoji: '📐',
    color: '#f59e0b',
    tagline: '把百分数快速翻译成熟悉分数',
    learn: [
      { t: '什么时候用', p: '题目里出现 12.5%、16.7%、25%、37.5% 这类百分数，乘除法立刻可以变简单。' },
      { t: '必背对照', p: '12.5% = 1/8　16.7% ≈ 1/6　20% = 1/5　25% = 1/4　33.3% ≈ 1/3　37.5% = 3/8　40% = 2/5　60% = 3/5　62.5% = 5/8　75% = 3/4　6.25% = 1/16　11.1% ≈ 1/9　14.3% ≈ 1/7' },
      { t: '例题', p: '768 × 12.5% → 768 × 1/8 = 96，比 768×0.125 快得多。' },
      { t: '注意', p: '「≈」的那几个是循环小数，只在选项差距大时用；选项挨得近就老实算。' }
    ],
    gen() {
      const isB = Math.random() < 0.4;
      if (isB) {
        const s = pick(SPEC);
        const wrong = shuffle(SPEC.filter((x) => x[1] / x[2] !== s[1] / s[2]))
          .slice(0, 4)
          .map((x) => x[1] + '/' + x[2]);
        const ans = s[1] + '/' + s[2];
        return {
          title: '下面哪个分数最接近这个百分数？',
          expr: s[0] + '%',
          ans,
          opts: optsFrom(ans, wrong),
          tip: s[0] + '% ≈ ' + s[1] + '/' + s[2] + '，因为 ' + s[1] + ' ÷ ' + s[2] + ' ≈ ' + (s[1] / s[2] * 100).toFixed(1) + '%'
        };
      }
      const s = pick(SPEC);
      const p = s[0], m = s[1], n = s[2];
      const k = ri(2, 26);
      const x = n * k;
      const ans = String(m * k);
      const exact = Math.abs((m / n) * 100 - p) < 1e-9;
      const wrongs = [(m + 1) * k, (m + 2) * k, (m - 1) * k, (m + 3) * k]
        .filter((v) => v > 0 && v !== m * k)
        .map(String);
      return {
        title: '用特殊分数法计算',
        expr: x + ' × ' + p + '%',
        ans,
        opts: optsFrom(ans, wrongs),
        tip: p + '% ' + (exact ? '=' : '≈') + ' ' + m + '/' + n + ' → ' + x + ' ÷ ' + n + ' × ' + m + ' = ' + ans
      };
    }
  };

  /* ---------------- 第四关 · 分数比较 ---------------- */
  const L4 = {
    id: 'fenbi',
    cn: '四',
    name: '分数比较',
    emoji: '⚖️',
    color: '#a855f7',
    tagline: '少算甚至不算，直接判断大小',
    learn: [
      { t: '什么时候用', p: '要比较两个（或多个）分数谁大，而算成小数又慢又容易错。' },
      { t: '四个办法', p: '① 交叉相乘：a/b 与 c/d 比 a×d 和 c×b，谁大谁就大；② 分母相同比分子、分子相同比分母；③ 都靠近 1 时，比「和 1 的差距」；④ 两数之间插一个中间值。' },
      { t: '例题', p: '13/41 与 12/37 → 13×37 = 481，12×41 = 492，481 < 492，所以 12/37 更大。' },
      { t: '注意', p: '交叉相乘只适合正分数；分母为负或正负混排时先统一符号。' }
    ],
    gen() {
      // 四个分数都落在 0.45~0.84 这个窄带里，且已约分，
      // 逼着人真的用交叉相乘比，而不是一眼看分母。
      const fr = [];
      let guard = 0;
      while (fr.length < 4 && guard++ < 800) {
        const d = ri(41, 97);
        const a = Math.round(d * (0.45 + rnd(40) / 100));
        if (a < 12 || a >= d) continue;
        const g = gcd(a, d);
        const aa = a / g;
        const dd = d / g;
        const val = aa / dd;
        if (fr.some((f) => Math.abs(f.v - val) < 0.012)) continue;
        fr.push({ a: aa, d: dd, v: val, s: aa + '/' + dd });
      }
      const sorted = [...fr].sort((x, y) => y.v - x.v);
      const w = sorted[0], r = sorted[1];
      return {
        title: '下面四个分数中，最大的是',
        expr: '',
        ans: w.s,
        opts: shuffle(fr.map((f) => f.s)),
        tip: '交叉相乘比前两名：' + w.a + '×' + r.d + ' = ' + w.a * r.d +
          ' > ' + r.a + '×' + w.d + ' = ' + r.a * r.d + '，所以 ' + w.s + ' 最大'
      };
    }
  };

  /* ---------------- 第五关 · 假设分配法 ---------------- */
  const L5 = {
    id: 'jiashe',
    cn: '五',
    name: '假设分配法',
    emoji: '🧩',
    color: '#ef4444',
    tagline: '用假设和分配代替除法',
    learn: [
      { t: '什么时候用', p: '两组数据合并求平均、求总体比重，人数（权重）不一样时。' },
      { t: '怎么做', p: '先假设全部都用第一组的水平，再把第二组与第一组的差距，按第二组占总人数的比例「分配」上去。全程只做加减，不做大除法。' },
      { t: '例题', p: '甲 100 人平均 70 分，乙 50 人平均 85 分。假设都 70，差的 15 分只作用在 50/150 = 1/3 的人身上 → 70 + 15×1/3 = 75。' },
      { t: '注意', p: '结果一定落在两个平均值之间，而且更靠近人多的那一组——先靠这条排掉两个选项。' }
    ],
    gen() {
      const n1 = ri(2, 9) * 20;
      let n2 = ri(2, 9) * 20;
      if (n2 === n1) n2 += 20;
      const a1 = ri(55, 88);
      let a2 = ri(45, 99);
      while (a2 === a1) a2 = ri(45, 99);
      const avg = (n1 * a1 + n2 * a2) / (n1 + n2);
      const ans = fx(avg);
      const mid = fx((a1 + a2) / 2);
      return {
        title: '甲组 ' + n1 + ' 人平均 ' + a1 + ' 分，乙组 ' + n2 + ' 人平均 ' + a2 + ' 分，两组总平均是',
        expr: '',
        ans,
        opts: optsFrom(ans, [mid, String(a1), String(a2), fx(avg + 1.8), fx(avg - 1.8), fx(avg + 3.4)]),
        tip: '以 ' + a1 + ' 为基准：差距 ' + (a2 - a1) + ' 分只按 ' + n2 + '/' + (n1 + n2) +
          ' 的权重分配 → ' + a1 + ' + ' + (a2 - a1) + '×' + ((n2 / (n1 + n2)).toFixed(2)) +
          ' ≈ ' + ans
      };
    }
  };

  /* ---------------- 第六关 · 415份数法 ---------------- */
  // [增长分子 m, 分母 n, 百分数]
  const FRAC = [
    [1, 4, 25], [1, 5, 20], [1, 2, 50], [1, 8, 12.5], [3, 8, 37.5],
    [1, 10, 10], [3, 4, 75], [2, 5, 40], [5, 8, 62.5], [1, 20, 5],
    [3, 5, 60], [4, 5, 80], [1, 16, 6.25]
  ];
  const L6 = {
    id: 'f415',
    cn: '六',
    name: '415份数法',
    emoji: '🔢',
    color: '#0ea5e9',
    tagline: '把增长率改写成份数关系',
    learn: [
      { t: '名字的来历', p: '增长率 1/4 时，基期占 4 份、增长量占 1 份、现期占 5 份，记作 4 : 1 : 5，所以叫 415 份数法。' },
      { t: '怎么做', p: '把增长率化成最简分数 m/n，则 基期 : 增长量 : 现期 = n : m : (n+m)。已知现期求基期，就用现期 ÷ (n+m) 得 1 份，再 × n。' },
      { t: '例题', p: '现期 1200，增长 25%（=1/4）。5 份 = 1200，1 份 = 240，基期 4 份 = 960。' },
      { t: '注意', p: '先判断是求基期还是求增长量，别把份数用反；下降时把 m 当负数处理。' }
    ],
    gen() {
      const f = pick(FRAC);
      const m = f[0], n = f[1], pct = f[2];
      const parts = m + n;
      const k = ri(4, 38);
      const P = parts * k;
      const base = n * k;
      const grow = m * k;
      return {
        title: '某地今年产值 ' + P + ' 亿元，同比增长 ' + pct + '%，去年为',
        expr: P + ' ÷ (1 + ' + pct + '%)',
        ans: String(base),
        opts: optsFrom(String(base), [String(grow), String(P), String(base + k), String(base - k), String(base + 2 * k)]),
        tip: '增长 ' + m + '/' + n + ' → 基期:增长:现期 = ' + n + ':' + m + ':' + parts +
          '。现期 ' + P + ' 是 ' + parts + ' 份，1 份 = ' + k + '，基期 ' + n + ' 份 = ' + base
      };
    }
  };

  /* ---------------- 第七关 · 包子法 ---------------- */
  const L7 = {
    id: 'baozi',
    cn: '七',
    name: '包子法',
    emoji: '🥟',
    color: '#f97316',
    tagline: '先拆大块，再用 1% 把尾巴补齐',
    learn: [
      { t: '什么时候用', p: '求一个数的百分之几，百分数不是好记的特殊分数（如 23%、47%、86%）。' },
      { t: '怎么做', p: '像咬包子：先把百分数拆成整十的大块（10% 的倍数），剩下的零头用 1% 一块块补齐，最后相加。全程心算，不用列竖式。' },
      { t: '例题', p: '384 × 23% → 384×20% = 76.8，384×3% = 11.52 → 合计 88.3。' },
      { t: '注意', p: '先拆大块再补零头，能减少心算位数；选项差距大时零头可以只保留一位小数。' }
    ],
    gen() {
      const a = ri(12, 89) * 10 + ri(0, 9);
      const t = ri(1, 8);
      const o = ri(1, 9);
      const p = t * 10 + o;
      const ans = fx((a * p) / 100);
      const big = fx((a * t * 10) / 100);
      const tail = fx((a * o) / 100);
      return {
        title: '用包子法计算',
        expr: a + ' × ' + p + '%',
        ans,
        opts: optsFrom(ans, [
          fx((a * p) / 100 + 3), fx((a * p) / 100 - 3), big,
          fx((a * (p + 10)) / 100), fx((a * (p - 10)) / 100)
        ]),
        tip: '大块 ' + a + '×' + t * 10 + '% = ' + big + '，零头 ' + a + '×' + o + '% = ' + tail +
          '，合计 ' + ans
      };
    }
  };

  /* ---------------- 第八关 · 小丑法 ---------------- */
  const L8 = {
    id: 'xiaochou',
    cn: '八',
    name: '小丑法',
    emoji: '🎭',
    color: '#ec4899',
    tagline: '整体在中间，偏向量大的一边',
    learn: [
      { t: '什么时候用', p: '求混合后的整体水平（平均分、混合增长率、总体比重），不想精确算，只想快速锁定答案。' },
      { t: '怎么做', p: '像小丑的脸：整体值永远夹在两张脸中间，不会跑到外面；而且一定偏向分量更大的那一侧。先用这两条把不可能的选项划掉。' },
      { t: '例题', p: '350 人平均 62 分，150 人平均 88 分 → 结果必在 62~88 之间，且在 75 的中位数之下、更靠近 62。' },
      { t: '注意', p: '这个方法只给区间和方向，选不出唯一答案时要回到假设分配法补一步。' }
    ],
    gen() {
      const n1 = ri(4, 9) * 100;
      const n2 = ri(2, 4) * 100;
      const a1 = ri(50, 78);
      const a2 = ri(80, 98);
      const avg = (n1 * a1 + n2 * a2) / (n1 + n2);
      const ans = fx(avg);
      const mid = fx((a1 + a2) / 2);
      return {
        title: '甲组 ' + n1 + ' 人平均 ' + a1 + ' 分，乙组 ' + n2 + ' 人平均 ' + a2 + ' 分，两组总平均是',
        expr: '',
        ans,
        opts: optsFrom(ans, [
          mid, fx(a1 - ri(3, 8)), fx(a2 + ri(3, 8)), fx(avg + 2.2), fx(avg - 2.2), fx(a2 - 2)
        ]),
        tip: '总平均必在 ' + a1 + '~' + a2 + ' 之间，先划掉越界的；甲组人多（' + n1 + ' > ' + n2 +
          '），结果更靠近 ' + a1 + ' → ' + ans
      };
    }
  };

  const LEVELS = [L1, L2, L3, L4, L5, L6, L7, L8];

  /* ---------------- 首页模块 ---------------- */
  // ready: true 表示内容已就绪，其余先占位，等后续补充
  const MODULES = [
    { id: 'yuyan', name: '言语理解闯关', ch: '语', color: '#3aa0e8', ready: false,
      desc: '把高频词和常见语境一组组啃下来，读题会更稳，选词会更准，分也会慢慢追上来。' },
    { id: 'suan', name: '速算技巧闯关', ch: '算', color: '#e8663a', ready: true,
      desc: '把常用速算技巧一关关练熟，让你在考场上少一点慌张，多一点抢分的从容。' },
    { id: 'baihua', name: '百化分闯关', ch: '百', color: '#3aa06a', ready: false,
      desc: '把百化分和常用速记底盘真正背进脑子里，看到数字能立刻反应，资料分析才更敢下手。' },
    { id: 'ziliao', name: '资料分析闯关', ch: '资', color: '#3a78d8', ready: false,
      desc: '把资料分析里最常考的公式和关系一点点练顺，算得更快，判断更稳，提分会更踏实。' },
    { id: 'sudu', name: '速读训练', ch: '读', color: '#2aa8a0', ready: false,
      desc: '用找主语、找要素、找数据和主旨概括四个专项，把材料读得更快，也把关键信息抓得更准。' },
    { id: 'leibi', name: '类比推理闯关', ch: '类', color: '#8a5ad8', ready: false,
      desc: '把那些总记不牢的常识代称反复刷成熟反应，考场上看到选项时，你会比从前更有把握。' },
    { id: 'changshi', name: '常识速记', ch: '常', color: '#e8a020', ready: false,
      desc: '把高频常识拆成随时能刷的小卡片，先快速过一遍，再把没记牢的内容逐步拿下。' },
    { id: 'tuxing', name: '图形推理闯关', ch: '图', color: '#d84080', ready: false,
      desc: '14 大考点、38 个小关卡，助你轻松拿捏图推。' },
    { id: 'luoji', name: '逻辑判断闯关', ch: '逻', color: '#3d4a8a', ready: false,
      desc: '29 个章节关卡、481 道精选题目，沿着知识脉络逐步练透支持、削弱与推理判断。' },
    { id: 'dingyi', name: '定义判断闯关', ch: '定', color: '#c0324f', ready: false,
      desc: '6 个章节关卡、109 道精选题目，抓准定义要件，快速排除不符合项。' },
    { id: 'shuliang', name: '数量关系闯关', ch: '数', color: '#b8860b', ready: false,
      desc: '15 个章节关卡、176 道精选题目，逐步练透方程、行程、工程、概率与排列组合。' }
  ];

  const root = typeof window !== 'undefined' ? window : globalThis;
  root.XS_LEVELS = LEVELS;
  root.XS_MODULES = MODULES;
  if (typeof module !== 'undefined') module.exports = { LEVELS, MODULES };
})();
