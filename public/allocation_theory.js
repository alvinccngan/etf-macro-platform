/* =========================================================================
   Tab 06: 資產配置理論與效率前緣 (Multi-Asset Allocation Theory & Efficient Frontier)
   Based on "Smoother Ride, Same Destination: The Case for Multi-Asset Allocation"
   (1992–2026 empirical data, Bloomberg / ABCI Research framework)
   ========================================================================= */
(function () {
  'use strict';

  var rendered = false;
  var corrChart = null;
  var efChart = null;
  var efMode = 'unconstrained';
  var selectedPointIdx = 4;

  var FIXED_PORTFOLIOS = [
    { id: 'A', name: 'A 4-3-2-1 基準組合',   ret: 6.9, vol: 6.9, sharpe: 0.61, highlight: true,  desc: '40% 標普500 · 30% 長債 · 20% 短債 · 10% 黃金' },
    { id: 'B', name: 'B 傳統 60/40',         ret: 7.9, vol: 9.4, sharpe: 0.56, highlight: false, desc: '60% 標普500 · 40% 長債' },
    { id: 'C', name: 'C 100% 純美股',        ret: 9.4, vol: 14.6, sharpe: 0.46, highlight: false, desc: '100% 標普500（年化算術均值 9.4%，CAGR 8.7%）' },
    { id: 'D', name: 'D 均衡型',             ret: 7.6, vol: 8.2, sharpe: 0.61, highlight: false, desc: '50% 標普 · 25% 長債 · 10% 短債 · 15% 黃金' },
    { id: 'E', name: 'E 防守型',             ret: 6.3, vol: 5.9, sharpe: 0.62, highlight: false, desc: '30% 標普 · 25% 長債 · 30% 短債 · 15% 黃金' },
    { id: 'F', name: 'F 進取型',             ret: 10.0, vol: 12.9, sharpe: 0.58, highlight: false, desc: '60% 標普 · 20% 納指 · 5% 長債 · 5% 短債 · 10% 黃金' },
    { id: 'G', name: 'G 科技傾向',           ret: 8.6, vol: 9.1, sharpe: 0.68, highlight: false, desc: '30% 標普 · 20% 納指 · 25% 長債 · 15% 短債 · 10% 黃金' },
    { id: 'H', name: 'H 環球股票',           ret: 8.0, vol: 9.4, sharpe: 0.59, highlight: false, desc: '30% 標普 · 10% 納指 · 15% 新興 · 25% 長債 · 10% 短債 · 10% 黃金' },
    { id: 'I', name: 'I 信用增強',           ret: 7.5, vol: 7.5, sharpe: 0.64, highlight: false, desc: '40% 標普 · 20% 長債 · 20% 高收益債 · 10% 短債 · 10% 黃金' },
    { id: 'J', name: 'J 黃金增強',           ret: 7.4, vol: 7.6, sharpe: 0.62, highlight: false, desc: '40% 標普 · 20% 長債 · 15% 短債 · 25% 黃金' },
    { id: 'K', name: 'K 短久期',             ret: 6.5, vol: 6.4, sharpe: 0.60, highlight: false, desc: '40% 標普 · 10% 長債 · 35% 短債 · 15% 黃金' },
    { id: 'L', name: 'L 永久組合',           ret: 6.5, vol: 6.4, sharpe: 0.60, highlight: false, desc: '25% 標普 · 25% 長債 · 25% 短債 · 25% 黃金' },
    { id: 'M', name: 'M 多元資產',           ret: 8.2, vol: 9.2, sharpe: 0.62, highlight: false, desc: '30% 標普 · 10% 納指 · 10% 新興 · 15% 長債 · 10% 短債 · 10% 高收益 · 15% 黃金' }
  ];

  var EF_UNCONSTRAINED = [
    { pt: 'P1',  sp: 0, ndx: 4,  em: 0, tb: 79, ltt: 4,  hy: 10, gold: 3,  ret: 4.0,  vol: 1.7,  sharpe: 0.70 },
    { pt: 'P2',  sp: 0, ndx: 7,  em: 0, tb: 59, ltt: 9,  hy: 18, gold: 7,  ret: 5.1,  vol: 3.3,  sharpe: 0.72 },
    { pt: 'P3',  sp: 0, ndx: 11, em: 0, tb: 39, ltt: 14, hy: 26, gold: 10, ret: 6.3,  vol: 4.8,  sharpe: 0.73 },
    { pt: 'P4',  sp: 0, ndx: 15, em: 0, tb: 20, ltt: 18, hy: 34, gold: 13, ret: 7.4,  vol: 6.4,  sharpe: 0.73 },
    { pt: 'P5 ★',sp: 0, ndx: 19, em: 0, tb: 0,  ltt: 23, hy: 42, gold: 17, ret: 8.6,  vol: 8.0,  sharpe: 0.73, isMaxSharpe: true },
    { pt: 'P6',  sp: 0, ndx: 31, em: 0, tb: 0,  ltt: 19, hy: 28, gold: 22, ret: 9.8,  vol: 9.8,  sharpe: 0.71 },
    { pt: 'P7',  sp: 0, ndx: 44, em: 0, tb: 0,  ltt: 14, hy: 15, gold: 27, ret: 10.9, vol: 12.0, sharpe: 0.68 },
    { pt: 'P8',  sp: 0, ndx: 57, em: 0, tb: 0,  ltt: 10, hy: 2,  gold: 32, ret: 12.1, vol: 14.3, sharpe: 0.65 },
    { pt: 'P9',  sp: 0, ndx: 69, em: 0, tb: 0,  ltt: 0,  hy: 0,  gold: 31, ret: 13.2, vol: 16.8, sharpe: 0.62 },
    { pt: 'P10', sp: 0, ndx: 84, em: 0, tb: 0,  ltt: 0,  hy: 0,  gold: 16, ret: 14.4, vol: 19.7, sharpe: 0.59 }
  ];

  var EF_GUARDRAILED = [
    { pt: 'B1',  sp: 25, ndx: 5,  em: 0, tb: 40, ltt: 17, hy: 4,  gold: 9,  ret: 6.2, vol: 5.5,  sharpe: 0.63 },
    { pt: 'B2',  sp: 20, ndx: 10, em: 0, tb: 39, ltt: 15, hy: 5,  gold: 11, ret: 6.6, vol: 5.9,  sharpe: 0.65 },
    { pt: 'B3',  sp: 20, ndx: 10, em: 0, tb: 30, ltt: 17, hy: 11, gold: 12, ret: 7.0, vol: 6.4,  sharpe: 0.67 },
    { pt: 'B4',  sp: 20, ndx: 10, em: 0, tb: 20, ltt: 19, hy: 17, gold: 13, ret: 7.4, vol: 6.9,  sharpe: 0.68 },
    { pt: 'B5',  sp: 20, ndx: 10, em: 0, tb: 11, ltt: 21, hy: 23, gold: 15, ret: 7.8, vol: 7.4,  sharpe: 0.69 },
    { pt: 'B6 ★',sp: 20, ndx: 12, em: 0, tb: 5,  ltt: 22, hy: 25, gold: 17, ret: 8.2, vol: 7.9,  sharpe: 0.69, isMaxSharpe: true },
    { pt: 'B7',  sp: 20, ndx: 16, em: 0, tb: 5,  ltt: 20, hy: 21, gold: 18, ret: 8.6, vol: 8.5,  sharpe: 0.69 },
    { pt: 'B8',  sp: 20, ndx: 20, em: 0, tb: 5,  ltt: 18, hy: 17, gold: 20, ret: 9.0, vol: 9.2,  sharpe: 0.68 },
    { pt: 'B9',  sp: 20, ndx: 25, em: 0, tb: 5,  ltt: 17, hy: 12, gold: 22, ret: 9.4, vol: 9.9,  sharpe: 0.67 },
    { pt: 'B10', sp: 21, ndx: 25, em: 0, tb: 5,  ltt: 0,  hy: 19, gold: 30, ret: 9.8, vol: 10.8, sharpe: 0.65 }
  ];

  var CRISES = [
    { name: '2000–02 科網泡沫爆破', eq: '-46.3%', p6040: '-20.4%', hy: '-14.9%', p4321: '-10.0%' },
    { name: '2007–09 環球金融海嘯', eq: '-52.6%', p6040: '-27.6%', hy: '-22.7%', p4321: '-16.2%' },
    { name: '2011 歐洲主權債務危機', eq: '-17.0%', p6040: '-0.4%',  hy: '-2.8%',  p4321: '+1.0%'  },
    { name: '2020 新冠疫情衝擊',     eq: '-20.0%', p6040: '-3.6%',  hy: '-5.9%',  p4321: '-1.2%'  },
    { name: '2022 股債雙殺（通脹加息）', eq: '-24.8%', p6040: '-26.4%', hy: '-19.5%', p4321: '-19.4%' },
    { name: '2025 關稅衝擊',         eq: '-7.8%',  p6040: '-3.5%',  hy: '-0.7%',  p4321: '-0.2%'  }
  ];

  function injectStyles() {
    if (document.getElementById('theory-scoped-css')) return;
    var s = document.createElement('style');
    s.id = 'theory-scoped-css';
    s.textContent = [
      '#panel-theory .th-hero{background:linear-gradient(135deg,#0F1E32 0%,#172B45 100%);color:#F8FAFC;border-radius:14px;padding:28px 32px;margin-bottom:22px;box-shadow:0 8px 24px rgba(15,30,50,.12)}',
      '#panel-theory .th-eyebrow{font-size:.74rem;letter-spacing:.12em;text-transform:uppercase;color:#D6B26E;font-weight:700;margin-bottom:8px}',
      '#panel-theory .th-hero h2{font-family:var(--font-serif);font-size:1.65rem;line-height:1.3;margin:0 0 10px;color:#fff}',
      '#panel-theory .th-hero p{margin:0;color:#CBD5E1;font-size:.93rem;max-width:860px;line-height:1.65}',
      '#panel-theory .th-quotes{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:16px;margin-bottom:20px}',
      '#panel-theory .th-quote{background:#FFFFFF;border:1px solid var(--border-hairline);border-left:4px solid var(--accent-gold);border-radius:10px;padding:18px 20px;box-shadow:var(--shadow-xs)}',
      '#panel-theory .th-quote blockquote{margin:0 0 8px;font-family:var(--font-serif);font-size:1.02rem;color:var(--ink-primary);line-height:1.55;font-weight:600}',
      '#panel-theory .th-quote .th-q-en{font-size:.8rem;color:var(--ink-muted);font-style:italic;margin-bottom:8px}',
      '#panel-theory .th-quote .th-q-who{font-size:.82rem;font-weight:700;color:var(--accent-gold)}',
      '#panel-theory .th-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:14px;margin-bottom:24px}',
      '#panel-theory .th-kpi{background:#FFFFFF;border:1px solid var(--border-hairline);border-radius:10px;padding:16px 18px;box-shadow:var(--shadow-xs)}',
      '#panel-theory .th-kpi-val{font-family:var(--font-sans);font-size:1.6rem;font-weight:800;color:var(--accent-blue);line-height:1.2;margin-bottom:6px}',
      '#panel-theory .th-kpi-lbl{font-size:.84rem;font-weight:700;color:var(--ink-primary);margin-bottom:4px}',
      '#panel-theory .th-kpi-sub{font-size:.78rem;color:var(--ink-muted);line-height:1.45}',
      '#panel-theory .th-card{background:#FFFFFF;border:1px solid var(--border-hairline);border-radius:12px;padding:22px 24px;margin-bottom:22px;box-shadow:var(--shadow-xs)}',
      '#panel-theory .th-sec-title{font-family:var(--font-serif);font-size:1.22rem;color:var(--ink-primary);margin:0 0 6px;display:flex;align-items:center;gap:10px}',
      '#panel-theory .th-sec-badge{display:inline-flex;align-items:center;justify-content:center;background:var(--bg-navy);color:#D6B26E;font-family:var(--font-sans);font-size:.72rem;font-weight:700;padding:3px 9px;border-radius:999px;letter-spacing:.05em}',
      '#panel-theory .th-sec-sub{margin:0 0 18px;color:var(--ink-muted);font-size:.86rem;line-height:1.55}',
      '#panel-theory .th-grid-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:20px;align-items:start}',
      '#panel-theory .th-step{background:var(--bg-subtle);border:1px solid var(--border-hairline);border-radius:8px;padding:13px 15px;margin-bottom:10px}',
      '#panel-theory .th-step-h{font-size:.84rem;font-weight:700;color:var(--ink-primary);margin-bottom:4px}',
      '#panel-theory .th-formula{font-family:"JetBrains Mono",monospace;font-size:.84rem;color:var(--accent-blue);background:#EEF4FF;padding:7px 10px;border-radius:6px;margin:6px 0;overflow-x:auto;font-weight:600}',
      '#panel-theory .th-step p{margin:4px 0 0;font-size:.81rem;color:var(--ink-secondary);line-height:1.5}',
      '#panel-theory .th-callout{background:var(--bg-gold-tint);border:1px solid #E8D5B0;border-radius:8px;padding:13px 15px;font-size:.83rem;color:var(--ink-primary);line-height:1.55;margin-top:10px}',
      '#panel-theory .th-ctrl-box{background:var(--bg-subtle);border:1px solid var(--border-hairline);border-radius:8px;padding:14px 16px;margin-bottom:14px}',
      '#panel-theory .th-ctrl-row{display:flex;flex-wrap:wrap;gap:16px;align-items:center;margin-bottom:10px}',
      '#panel-theory .th-ctrl-item{flex:1;min-width:170px}',
      '#panel-theory .th-ctrl-item label{display:flex;justify-content:space-between;font-size:.8rem;font-weight:600;color:var(--ink-primary);margin-bottom:4px}',
      '#panel-theory .th-ctrl-item input[type=range]{width:100%;accent-color:var(--accent-gold)}',
      '#panel-theory .th-sim-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:8px}',
      '#panel-theory .th-sim-stat{background:#fff;border:1px solid var(--border-hairline);border-radius:6px;padding:8px 10px;text-align:center}',
      '#panel-theory .th-sim-stat strong{display:block;font-size:1.05rem;color:var(--accent-blue);font-family:"JetBrains Mono",monospace}',
      '#panel-theory .th-sim-stat span{font-size:.73rem;color:var(--ink-muted)}',
      '#panel-theory .th-chart-wrap{position:relative;height:310px;width:100%}',
      '#panel-theory .th-ef-chart-wrap{position:relative;height:380px;width:100%}',
      '#panel-theory .th-tabs{display:inline-flex;background:var(--bg-subtle);border:1px solid var(--border-hairline);border-radius:8px;padding:3px;gap:4px;margin-bottom:14px}',
      '#panel-theory .th-tab-btn{border:0;background:transparent;padding:7px 14px;border-radius:6px;font-size:.82rem;font-weight:600;color:var(--ink-secondary);cursor:pointer;transition:all .15s}',
      '#panel-theory .th-tab-btn.active{background:var(--bg-navy);color:#fff}',
      '#panel-theory .th-concepts{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;margin-bottom:18px}',
      '#panel-theory .th-concept{background:var(--bg-subtle);border:1px solid var(--border-hairline);border-radius:8px;padding:13px 15px}',
      '#panel-theory .th-concept h4{margin:0 0 6px;font-size:.88rem;color:var(--ink-primary)}',
      '#panel-theory .th-concept p{margin:0;font-size:.8rem;color:var(--ink-secondary);line-height:1.55}',
      '#panel-theory .th-table-wrap{overflow-x:auto}',
      '#panel-theory table.th-tbl{width:100%;border-collapse:collapse;font-size:.8rem}',
      '#panel-theory table.th-tbl th{background:#F1EFEA;color:var(--ink-primary);font-weight:700;text-align:right;padding:8px 9px;border-bottom:2px solid var(--border-strong);white-space:nowrap}',
      '#panel-theory table.th-tbl th:first-child,#panel-theory table.th-tbl td:first-child{text-align:left}',
      '#panel-theory table.th-tbl td{padding:7px 9px;border-bottom:1px solid var(--border-hairline);text-align:right;font-family:"JetBrains Mono",monospace;color:var(--ink-secondary);white-space:nowrap}',
      '#panel-theory table.th-tbl tr.th-ef-row{cursor:pointer;transition:background .12s}',
      '#panel-theory table.th-tbl tr.th-ef-row:hover{background:#F8F6F0}',
      '#panel-theory table.th-tbl tr.th-ef-row.selected{background:#E8F0FE;font-weight:700}',
      '#panel-theory table.th-tbl tr.th-ef-row.selected td{color:var(--ink-primary)}',
      '#panel-theory .th-wt-bar{display:flex;height:20px;border-radius:6px;overflow:hidden;margin:10px 0 8px;border:1px solid var(--border-hairline)}',
      '#panel-theory .th-wt-legend{display:flex;flex-wrap:wrap;gap:8px 14px;font-size:.76rem;color:var(--ink-secondary)}',
      '#panel-theory .th-wt-dot{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;vertical-align:middle}',
      '#panel-theory .th-neg{color:var(--accent-crimson);font-weight:600}',
      '#panel-theory .th-pos{color:var(--accent-jade);font-weight:700}',
      '#panel-theory .th-foot{font-size:.75rem;color:var(--ink-muted);margin-top:10px;line-height:1.5}'
    ].join('\n');
    document.head.appendChild(s);
  }

  function buildHTML() {
    return '' +
      '<div class="th-hero">' +
        '<div class="th-eyebrow">MULTI-ASSET ALLOCATION RESEARCH · 投資者教育專頁</div>' +
        '<h2>更平穩的旅程，相同的終點：多元資產配置理論與效率前緣</h2>' +
        '<p>為何機構投資者從不把資金押注在單一市場？本頁以諾貝爾經濟學獎現代投資組合理論（MPT）為基礎，配合 1992–2026 年長達 34 年跨週期實證數據，為投資者直觀拆解<strong>分散投資的數學原理</strong>、<strong>相關性地板</strong>以及<strong>效率前緣曲線（Efficient Frontier）</strong>的實戰意義。</p>' +
      '</div>' +

      '<div class="th-quotes">' +
        '<div class="th-quote">' +
          '<blockquote>「分散投資是投資界唯一的免費午餐。」</blockquote>' +
          '<div class="th-q-en">“Diversification is the only free lunch in investing.”</div>' +
          '<div class="th-q-who">— Harry Markowitz（1990 年諾貝爾經濟學獎得主，現代投資組合理論創始人）</div>' +
        '</div>' +
        '<div class="th-quote">' +
          '<blockquote>「投資的聖杯，是找到 15 個以上互不相關的優質回報來源。」</blockquote>' +
          '<div class="th-q-en">“The Holy Grail of Investing is to find 15 or more good uncorrelated return streams.”</div>' +
          '<div class="th-q-who">— Ray Dalio（橋水基金 Bridgewater Associates 創辦人）</div>' +
        '</div>' +
      '</div>' +

      '<div class="th-kpis">' +
        '<div class="th-kpi">' +
          '<div class="th-kpi-val">80% / 47%</div>' +
          '<div class="th-kpi-lbl">以不足一半波動，換取八成股市回報</div>' +
          '<div class="th-kpi-sub">1992–2026 年，4-3-2-1 組合年化回報 6.9%（標普500 的 80%），波動率僅 6.9%（純美股 14.6% 的 47%）。</div>' +
        '</div>' +
        '<div class="th-kpi">' +
          '<div class="th-kpi-val" style="color:var(--accent-jade)">0%</div>' +
          '<div class="th-kpi-lbl">任何 5 年滾動持有期零虧損</div>' +
          '<div class="th-kpi-sub">過去 34 年中，4-3-2-1 組合在任何連續 5 年均錄得正回報；同期 100% 純美股有 23% 機率虧損。</div>' +
        '</div>' +
        '<div class="th-kpi">' +
          '<div class="th-kpi-val" style="color:var(--accent-gold)">0.77</div>' +
          '<div class="th-kpi-lbl">最大夏普比率較純美股高出 67%</div>' +
          '<div class="th-kpi-sub">多元優化組合大幅提升每單位風險回報（標普500 夏普僅 0.46，4-3-2-1 達 0.61）。</div>' +
        '</div>' +
        '<div class="th-kpi">' +
          '<div class="th-kpi-val" style="color:var(--ink-primary)">21 vs 49 個月</div>' +
          '<div class="th-kpi-lbl">最差股災後收復失地速度快逾一倍</div>' +
          '<div class="th-kpi-sub">4-3-2-1 最深回撤 −19.4%（21 個月修復）；100% 美股最深回撤 −52.6%（長達 49 個月）。</div>' +
        '</div>' +
      '</div>' +

      '<div class="th-card">' +
        '<h3 class="th-sec-title"><span class="th-sec-badge">PART 01</span> 理論證明：為何分散投資能降低風險卻不稀釋回報？</h3>' +
        '<p class="th-sec-sub">組合的預期回報是各資產的簡單加權平均，但組合風險卻<strong>永遠低於</strong>各資產風險的加權平均——關鍵就在於資產之間的<strong>不完全相關性（ρ &lt; 1）</strong>。</p>' +
        '<div class="th-grid-2">' +
          '<div>' +
            '<div class="th-step">' +
              '<div class="th-step-h">1. 預期回報不被稀釋（線性相加）</div>' +
              '<div class="th-formula">E[R(P)] = w₁·μ₁ + w₂·μ₂</div>' +
              '<p>兩項資產按權重 w₁ + w₂ = 1 組合，期望回報完全等於兩者的加權平均。</p>' +
            '</div>' +
            '<div class="th-step">' +
              '<div class="th-step-h">2. 組合風險必然低於加權平均（非線性抵銷）</div>' +
              '<div class="th-formula">Var(P) = w₁²σ₁² + w₂²σ₂² + 2·w₁w₂·ρ·σ₁σ₂</div>' +
              '<div class="th-formula">(w₁σ₁ + w₂σ₂)² − Var(P) = 2·w₁w₂·σ₁σ₂·(1 − ρ) ≥ 0</div>' +
              '<p>只要相關系數 <strong>ρ &lt; 1</strong>，上述差額必定為正，即 <strong>σ(P) &lt; w₁σ₁ + w₂σ₂</strong>。相關性越低（甚至為負），波動互相抵銷的「免費午餐」就越大。</p>' +
            '</div>' +
            '<div class="th-step">' +
              '<div class="th-step-h">3. 1992–2026 實證數據驗證</div>' +
              '<p>• <strong>50% 標普500 + 50% 長期美債</strong>：加權平均波動率 12.7% → 實際組合波動率僅 <strong>8.9%</strong>（實測 ρ = −0.05）。<br/>' +
              '• <strong>4-3-2-1 基準組合</strong>（40% 標普 / 30% 長債 / 20% 短債 / 10% 黃金）：加權平均波動率 10.8% → 實際僅 <strong>6.9%</strong>，<strong>風險比各部分平均直降 36%</strong>。</p>' +
            '</div>' +
            '<div class="th-callout">' +
              '<strong>實戰陷阱 — 危機中的「相關性趨同」：</strong> 並非隨便買很多隻股票就能分散風險。1992–2026 實證顯示，在市場危機月份，標普500 與新興市場相關性由 0.58 急升至 <strong>0.74</strong>，與高收益債由 0.53 升至 <strong>0.68</strong>；真正能在危機中保持獨立的避險來源是<strong>黃金（平靜 +0.08 → 危機 −0.03）</strong>、<strong>短期美債</strong>，以及通縮型危機中的<strong>長期美債</strong>。' +
            '</div>' +
          '</div>' +

          '<div>' +
            '<div class="th-ctrl-box">' +
              '<div class="th-step-h" style="margin-bottom:8px">互動實驗：資產數量 (n) 與相關性地板 σ(P)/σ = √[1/n + (1 − 1/n)·ρ]</div>' +
              '<div class="th-ctrl-row">' +
                '<div class="th-ctrl-item">' +
                  '<label><span>平均相關系數 ρ</span><strong id="th-rho-val" style="color:var(--accent-gold)">0.20</strong></label>' +
                  '<input id="th-rho-slider" type="range" min="0" max="0.9" step="0.05" value="0.20" />' +
                '</div>' +
                '<div class="th-ctrl-item">' +
                  '<label><span>持有資產數量 n</span><strong id="th-n-val" style="color:var(--accent-gold)">10 隻</strong></label>' +
                  '<input id="th-n-slider" type="range" min="1" max="20" step="1" value="10" />' +
                '</div>' +
              '</div>' +
              '<div class="th-sim-stats">' +
                '<div class="th-sim-stat"><strong id="th-stat-rem">52.9%</strong><span>剩餘風險（相對單一資產）</span></div>' +
                '<div class="th-sim-stat"><strong id="th-stat-cut" style="color:var(--accent-jade)">-47.1%</strong><span>分散帶來的風險降幅</span></div>' +
                '<div class="th-sim-stat"><strong id="th-stat-floor" style="color:var(--accent-crimson)">44.7%</strong><span>相關性地板（n→∞極限）</span></div>' +
              '</div>' +
            '</div>' +
            '<div class="th-chart-wrap"><canvas id="th-corr-chart"></canvas></div>' +
            '<p class="th-foot">圖解：當 ρ = 0.0（Ray Dalio 聖杯），15 個無相關來源可將風險砍至 26%（−74%）；但若資產高度相關（危機時 ρ = 0.7），無論買多少隻，風險地板都卡死在 84%。</p>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="th-card">' +
        '<h3 class="th-sec-title"><span class="th-sec-badge">PART 02</span> 效率前緣曲線（Efficient Frontier）：尋找最優風險回報邊界</h3>' +
        '<p class="th-sec-sub">在給定一組可投資資產（標普500、納指100、新興市場、短期美債、長期美債、高收益債、黃金）後，現代投資組合理論可以計算出所有可行組合的「上邊界」——即效率前緣。</p>' +

        '<div class="th-concepts">' +
          '<div class="th-concept">' +
            '<h4>① 甚麼是效率前緣？</h4>' +
            '<p>曲線上每一點，都代表<strong>「在該波動率水平下，所能獲得的最高預期回報」</strong>（亦即「在該預期回報下，最低的風險」）。任何落在曲線下方的固定組合（如 100% 純美股或 60/40），都存在更佳配置。</p>' +
          '</div>' +
          '<div class="th-concept">' +
            '<h4>② 最大夏普切線組合（Max Sharpe ★）</h4>' +
            '<p>從無風險利率（短期美債 2.8%）出發畫一條<strong>資本配置線（CAL）</strong>與效率前緣相切，切點即為<strong>性價比最高</strong>的投資組合——每承擔 1% 波動所換取的超額回報最高。</p>' +
          '</div>' +
          '<div class="th-concept">' +
            '<h4>③ 為何實戰需加「護欄約束（Guard-rails）」？</h4>' +
            '<p>純數學無約束優化容易極端集中（例如高收益債 42%、標普500 佔 0%）。加入機構上下限護欄（標普 20–65%、納指 ≤25%、黃金 5–30% 等）後，組合更穩健且具可投資性。</p>' +
          '</div>' +
        '</div>' +

        '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:10px">' +
          '<div class="th-tabs">' +
            '<button type="button" class="th-tab-btn active" id="th-ef-btn-unc">無約束效率前緣（P1–P10）</button>' +
            '<button type="button" class="th-tab-btn" id="th-ef-btn-grd">實戰護欄前緣（B1–B10）</button>' +
          '</div>' +
          '<div style="font-size:.78rem;color:var(--ink-muted)">提示：點擊右側表格任意組合點，即可即時檢視其 7 大資產權重結構</div>' +
        '</div>' +

        '<div class="th-grid-2">' +
          '<div>' +
            '<div class="th-ef-chart-wrap"><canvas id="th-ef-chart"></canvas></div>' +
            '<p class="th-foot" id="th-ef-caption">1992–2026 年 7 資產無約束只做多（Long-only）效率前緣；無風險利率 = 短期美債 2.8%。可見所有傳統固定組合（A–M）均位於效率前緣曲線下方。</p>' +
          '</div>' +
          '<div>' +
            '<div id="th-selected-card" class="th-ctrl-box" style="margin-bottom:12px"></div>' +
            '<div class="th-table-wrap">' +
              '<table class="th-tbl" id="th-ef-table"></table>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="th-card">' +
        '<h3 class="th-sec-title"><span class="th-sec-badge">PART 03</span> 歷史危機實戰檢驗與再平衡紀律</h3>' +
        '<p class="th-sec-sub">理論必須經得起真實股災考驗。以下對比 2000 年以來六大市場危機中不同配置的最大回撤，以及紀律再平衡的長期複利價值。</p>' +
        '<div class="th-grid-2">' +
          '<div class="th-table-wrap">' +
            '<table class="th-tbl">' +
              '<thead><tr><th>重大市場危機（峰谷區間）</th><th>100% 純美股</th><th>傳統 60/40</th><th>信用增強</th><th>4-3-2-1 基準</th></tr></thead>' +
              '<tbody>' +
                CRISES.map(function (c) {
                  return '<tr><td><strong>' + c.name + '</strong></td>' +
                    '<td class="th-neg">' + c.eq + '</td>' +
                    '<td>' + c.p6040 + '</td>' +
                    '<td>' + c.hy + '</td>' +
                    '<td class="' + (c.p4321.indexOf('+') === 0 ? 'th-pos' : '') + '"><strong>' + c.p4321 + '</strong></td></tr>';
                }).join('') +
                '<tr style="background:#F8F6F0"><td><strong>最差回撤修復時間（月）</strong></td><td class="th-neg">49 個月</td><td>19 個月</td><td>9 個月</td><td class="th-pos">21 個月</td></tr>' +
              '</tbody>' +
            '</table>' +
          '</div>' +
          '<div>' +
            '<div class="th-step">' +
              '<div class="th-step-h">為何「每年一次再平衡」已經足夠？</div>' +
              '<p>1992–2026 年 4-3-2-1 實證（計入單邊 10 bps 交易成本）：<br/>' +
              '• <strong>每年 12 月底再平衡</strong>：年化回報 <strong>6.94%</strong>、波動率 <strong>6.9%</strong>、夏普 <strong>0.61</strong>、最大回撤 −19.4%，年換手率僅 4.1%。<br/>' +
              '• <strong>從不再平衡（Buy &amp; Hold）</strong>：股市權重隨牛市膨脹，波動率升至 <strong>8.1%</strong>、夏普跌至 <strong>0.54</strong>、最大回撤擴大至 <strong>−23.7%</strong>。<br/>' +
              '• <strong>每季／每月再平衡</strong>：回報與夏普並無顯著優勢，但換手率飆升至 8%–12.6%。</p>' +
            '</div>' +
            '<div class="th-callout">' +
              '<strong>給投資者的三條實戰鐵律：</strong><br/>' +
              '1. <strong>先定資產配置，再選個股/ETF</strong>：跨資產低相關性是降低組合回撤的第一引擎。<br/>' +
              '2. <strong>配置真正的避險緩衝</strong>：黃金與短期美債在 2022 年股債雙殺中證明其不可替代性。<br/>' +
              '3. <strong>用紀律取代擇時</strong>：每年底一次或權重偏離 ±10% 時觸發再平衡，自動落實「高沽低買」。' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<p class="th-foot">資料來源：Bloomberg 月度數據（1992 年 1 月 – 2026 年 10 月，美元計價，扣除 10 bps 單邊再平衡交易成本，股票指數為價格指數）；僅供投資者教育及研究參考，過往回測不代表未來表現。</p>' +
      '</div>';
  }

  function renderCorrChart(userRho, userN) {
    var ctx = document.getElementById('th-corr-chart');
    if (!ctx || typeof Chart === 'undefined') return;

    var labels = [];
    var s0 = [], s03 = [], s07 = [], sUser = [];
    for (var n = 1; n <= 20; n++) {
      labels.push(n);
      s0.push(+(Math.sqrt(1 / n) * 100).toFixed(1));
      s03.push(+(Math.sqrt(1 / n + (1 - 1 / n) * 0.3) * 100).toFixed(1));
      s07.push(+(Math.sqrt(1 / n + (1 - 1 / n) * 0.7) * 100).toFixed(1));
      sUser.push(+(Math.sqrt(1 / n + (1 - 1 / n) * userRho) * 100).toFixed(1));
    }

    var rem = Math.sqrt(1 / userN + (1 - 1 / userN) * userRho) * 100;
    var flr = Math.sqrt(userRho) * 100;
    var elRem = document.getElementById('th-stat-rem');
    var elCut = document.getElementById('th-stat-cut');
    var elFlr = document.getElementById('th-stat-floor');
    if (elRem) elRem.textContent = rem.toFixed(1) + '%';
    if (elCut) elCut.textContent = '-' + (100 - rem).toFixed(1) + '%';
    if (elFlr) elFlr.textContent = flr.toFixed(1) + '%';

    if (corrChart) {
      corrChart.data.datasets[3].label = '你的設定 (ρ = ' + userRho.toFixed(2) + ')';
      corrChart.data.datasets[3].data = sUser;
      corrChart.data.datasets[3].pointRadius = labels.map(function (x) { return x === userN ? 6 : 0; });
      corrChart.update('none');
      return;
    }

    corrChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          { label: '理想無相關 (ρ = 0.0)', data: s0, borderColor: '#1D4ED8', backgroundColor: 'transparent', borderWidth: 2.2, pointRadius: 0, tension: 0.25 },
          { label: '低相關 (ρ = 0.3)',     data: s03, borderColor: '#64748B', backgroundColor: 'transparent', borderWidth: 2, borderDash: [4, 4], pointRadius: 0, tension: 0.25 },
          { label: '危機高相關 (ρ = 0.7)', data: s07, borderColor: '#B42318', backgroundColor: 'transparent', borderWidth: 2, pointRadius: 0, tension: 0.25 },
          {
            label: '你的設定 (ρ = ' + userRho.toFixed(2) + ')',
            data: sUser,
            borderColor: '#9A7432',
            backgroundColor: '#9A7432',
            borderWidth: 3,
            pointRadius: labels.map(function (x) { return x === userN ? 6 : 0; }),
            pointHoverRadius: 6,
            tension: 0.25
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top', labels: { boxWidth: 14, font: { size: 11 } } },
          tooltip: {
            callbacks: {
              title: function (items) { return '持有 ' + items[0].label + ' 隻等權重資產'; },
              label: function (c) { return c.dataset.label + ': 剩餘 ' + c.parsed.y + '% 風險'; }
            }
          }
        },
        scales: {
          x: { title: { display: true, text: '資產數量 (n)', font: { size: 11, weight: 'bold' } }, grid: { display: false } },
          y: { min: 0, max: 105, title: { display: true, text: '佔單一資產風險 (%)', font: { size: 11, weight: 'bold' } }, ticks: { callback: function (v) { return v + '%'; } } }
        }
      }
    });
  }

  function renderSelectedCard(pt) {
    var box = document.getElementById('th-selected-card');
    if (!box || !pt) return;
    var segs = [
      { k: 'sp',   lbl: '標普500',   v: pt.sp,   c: '#0F1E32' },
      { k: 'ndx',  lbl: '納指100',   v: pt.ndx,  c: '#1D4ED8' },
      { k: 'em',   lbl: '新興市場',  v: pt.em,   c: '#60A5FA' },
      { k: 'tb',   lbl: '短期美債',  v: pt.tb,   c: '#CBD5E1' },
      { k: 'ltt',  lbl: '長期美債',  v: pt.ltt,  c: '#64748B' },
      { k: 'hy',   lbl: '高收益債',  v: pt.hy,   c: '#B08D57' },
      { k: 'gold', lbl: '黃金',      v: pt.gold, c: '#EAB308' }
    ].filter(function (x) { return x.v > 0; });

    var barHtml = segs.map(function (x) {
      return '<div title="' + x.lbl + ' ' + x.v + '%" style="width:' + x.v + '%;background:' + x.c + '"></div>';
    }).join('');
    var legHtml = segs.map(function (x) {
      return '<span><i class="th-wt-dot" style="background:' + x.c + '"></i>' + x.lbl + ' <strong>' + x.v + '%</strong></span>';
    }).join('');

    box.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px">' +
        '<div style="font-weight:700;color:var(--ink-primary);font-size:.92rem">已選前緣組合：' + pt.pt + (pt.isMaxSharpe ? '（最大夏普最優切點）' : '') + '</div>' +
        '<div style="font-family:JetBrains Mono,monospace;font-size:.82rem;color:var(--accent-blue);font-weight:700">預期回報 ' + pt.ret.toFixed(1) + '% · 波動率 ' + pt.vol.toFixed(1) + '% · 夏普 ' + pt.sharpe.toFixed(2) + '</div>' +
      '</div>' +
      '<div class="th-wt-bar">' + barHtml + '</div>' +
      '<div class="th-wt-legend">' + legHtml + '</div>';
  }

  function renderEfTable(rows) {
    var tbl = document.getElementById('th-ef-table');
    if (!tbl) return;
    var head = '<thead><tr><th>前緣點</th><th>標普</th><th>納指</th><th>短債</th><th>長債</th><th>高收益</th><th>黃金</th><th>回報</th><th>波動</th><th>夏普</th></tr></thead>';
    var body = '<tbody>' + rows.map(function (r, idx) {
      var cls = 'th-ef-row' + (idx === selectedPointIdx ? ' selected' : '');
      return '<tr class="' + cls + '" data-idx="' + idx + '">' +
        '<td><strong>' + r.pt + '</strong></td>' +
        '<td>' + r.sp + '%</td><td>' + r.ndx + '%</td><td>' + r.tb + '%</td><td>' + r.ltt + '%</td><td>' + r.hy + '%</td><td>' + r.gold + '%</td>' +
        '<td style="color:var(--accent-blue);font-weight:700">' + r.ret.toFixed(1) + '%</td>' +
        '<td>' + r.vol.toFixed(1) + '%</td>' +
        '<td style="color:var(--accent-jade);font-weight:700">' + r.sharpe.toFixed(2) + '</td>' +
      '</tr>';
    }).join('') + '</tbody>';
    tbl.innerHTML = head + body;

    tbl.querySelectorAll('tr.th-ef-row').forEach(function (tr) {
      tr.addEventListener('click', function () {
        selectedPointIdx = parseInt(tr.getAttribute('data-idx'), 10);
        renderEfTable(rows);
        renderSelectedCard(rows[selectedPointIdx]);
        renderEfChart();
      });
    });
  }

  function renderEfChart() {
    var ctx = document.getElementById('th-ef-chart');
    if (!ctx || typeof Chart === 'undefined') return;

    var rows = efMode === 'unconstrained' ? EF_UNCONSTRAINED : EF_GUARDRAILED;
    var rf = 2.8;
    var maxPt = rows.find(function (r) { return r.isMaxSharpe; }) || rows[4];
    var calSlope = (maxPt.ret - rf) / maxPt.vol;
    var maxX = efMode === 'unconstrained' ? 21 : 16;
    var calEndVol = efMode === 'unconstrained' ? 14 : 12;

    var lineData = rows.map(function (r) { return { x: r.vol, y: r.ret, meta: r }; });
    var calData = [
      { x: 0, y: rf },
      { x: maxPt.vol, y: maxPt.ret },
      { x: calEndVol, y: +(rf + calSlope * calEndVol).toFixed(2) }
    ];
    var fixedOthers = FIXED_PORTFOLIOS.filter(function (p) { return !p.highlight; }).map(function (p) {
      return { x: p.vol, y: p.ret, meta: p };
    });
    var p4321 = FIXED_PORTFOLIOS[0];
    var selPt = rows[selectedPointIdx] || maxPt;

    if (efChart) { efChart.destroy(); efChart = null; }

    efChart = new Chart(ctx, {
      type: 'scatter',
      data: {
        datasets: [
          {
            label: efMode === 'unconstrained' ? '無約束效率前緣 (P1–P10)' : '實戰護欄效率前緣 (B1–B10)',
            data: lineData,
            showLine: true,
            borderColor: efMode === 'unconstrained' ? '#0F1E32' : '#0F766E',
            backgroundColor: '#FFFFFF',
            borderWidth: 2.8,
            pointRadius: rows.map(function (_, i) { return i === selectedPointIdx ? 7 : 4.5; }),
            pointBackgroundColor: rows.map(function (r, i) {
              if (i === selectedPointIdx) return '#9A7432';
              return r.isMaxSharpe ? '#0F1E32' : '#FFFFFF';
            }),
            pointBorderColor: efMode === 'unconstrained' ? '#0F1E32' : '#0F766E',
            pointBorderWidth: 2,
            tension: 0.28
          },
          {
            label: '資本配置線 (CAL · Max Sharpe 切線)',
            data: calData,
            showLine: true,
            borderColor: '#1D4ED8',
            borderDash: [5, 5],
            borderWidth: 1.6,
            pointRadius: 0
          },
          {
            label: '4-3-2-1 基準組合',
            data: [{ x: p4321.vol, y: p4321.ret, meta: p4321 }],
            backgroundColor: '#1D4ED8',
            borderColor: '#FFFFFF',
            borderWidth: 2,
            pointRadius: 7.5
          },
          {
            label: '其他固定組合（B 60/40、C 純美股等）',
            data: fixedOthers,
            backgroundColor: 'rgba(100,116,139,0.22)',
            borderColor: '#475569',
            borderWidth: 1.5,
            pointRadius: 5
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top', labels: { boxWidth: 12, font: { size: 11 } } },
          tooltip: {
            callbacks: {
              label: function (c) {
                var raw = c.raw || {};
                if (raw.meta && raw.meta.pt) {
                  var m = raw.meta;
                  return m.pt + ': 回報 ' + m.ret + '% · 波動 ' + m.vol + '% · 夏普 ' + m.sharpe;
                }
                if (raw.meta && raw.meta.name) {
                  var f = raw.meta;
                  return f.name + ': 回報 ' + f.ret + '% · 波動 ' + f.vol + '% · 夏普 ' + f.sharpe;
                }
                return c.dataset.label + ' (' + c.parsed.x + '%, ' + c.parsed.y + '%)';
              }
            }
          }
        },
        scales: {
          x: { min: 0, max: maxX, title: { display: true, text: '年化波動率（風險 %）', font: { size: 11, weight: 'bold' } }, ticks: { callback: function (v) { return v + '%'; } } },
          y: { min: 3, max: efMode === 'unconstrained' ? 16 : 11.5, title: { display: true, text: '年化預期回報（%）', font: { size: 11, weight: 'bold' } }, ticks: { callback: function (v) { return v + '%'; } } }
        }
      }
    });

    var cap = document.getElementById('th-ef-caption');
    if (cap) {
      cap.textContent = efMode === 'unconstrained'
        ? '1992–2026 年 7 資產無約束效率前緣（無風險利率 2.8%）。Max Sharpe 切點為 P5 ★（回報 8.6% / 波動 8.0% / 夏普 0.73）；所有傳統固定組合均位於曲線下方。'
        : '實戰護欄約束：標普 20–65%、納指 ≤25%、新興 ≤20%、短債 5–40%、長債 ≤40%、高收益 ≤25%、黃金 5–30%、股票合計 30–70%。護欄 Max Sharpe 約在 B6 ★（回報 8.2% / 波動 7.9% / 夏普 0.69）。';
    }
    renderSelectedCard(selPt);
  }

  function initPanel() {
    var panel = document.getElementById('panel-theory');
    if (!panel || rendered) return;
    rendered = true;
    injectStyles();
    panel.innerHTML = buildHTML();

    var rhoSlider = document.getElementById('th-rho-slider');
    var nSlider = document.getElementById('th-n-slider');
    var rhoVal = document.getElementById('th-rho-val');
    var nVal = document.getElementById('th-n-val');

    function updateSim() {
      var r = parseFloat(rhoSlider.value);
      var n = parseInt(nSlider.value, 10);
      rhoVal.textContent = r.toFixed(2);
      nVal.textContent = n + ' 隻';
      renderCorrChart(r, n);
    }
    if (rhoSlider && nSlider) {
      rhoSlider.addEventListener('input', updateSim);
      nSlider.addEventListener('input', updateSim);
      updateSim();
    }

    var btnUnc = document.getElementById('th-ef-btn-unc');
    var btnGrd = document.getElementById('th-ef-btn-grd');
    function switchEf(mode) {
      efMode = mode;
      selectedPointIdx = mode === 'unconstrained' ? 4 : 5;
      btnUnc.classList.toggle('active', mode === 'unconstrained');
      btnGrd.classList.toggle('active', mode === 'guardrailed');
      var rows = mode === 'unconstrained' ? EF_UNCONSTRAINED : EF_GUARDRAILED;
      renderEfTable(rows);
      renderEfChart();
    }
    if (btnUnc && btnGrd) {
      btnUnc.addEventListener('click', function () { switchEf('unconstrained'); });
      btnGrd.addEventListener('click', function () { switchEf('guardrailed'); });
    }
    switchEf('unconstrained');
  }

  function bindTabHook() {
    var btn = document.getElementById('tab-btn-theory');
    if (!btn) return;
    btn.addEventListener('click', function () {
      setTimeout(function () {
        initPanel();
        if (corrChart) corrChart.resize();
        if (efChart) efChart.resize();
      }, 30);
    });
    var panel = document.getElementById('panel-theory');
    if (panel && panel.classList.contains('active')) {
      initPanel();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindTabHook);
  } else {
    bindTabHook();
  }
})();
