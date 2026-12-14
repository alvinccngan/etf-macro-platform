/* =========================================================================
   Tab 06: 資產配置理論與效率前緣 (Multi-Asset Allocation Theory & Efficient Frontier)
   100% powered by the platform's built-in data/market_macro_data.json:
   - Built-in 9 ETF asset classes (asset_keys, asset_meta, asset_stats, cov_matrix)
   - Built-in portfolios: 100% US Core (SPY), 60/40 (SPY/AGG), Platform Macro Analog
     Optimal Portfolio (analog_engine.composite_optimal_weights), and 9-ETF Guard-railed Max Sharpe
   - 52-year monthly history (1975–2026) & 6 built-in crisis_windows
   ========================================================================= */
(function () {
  'use strict';

  var rendered = false;
  var macroData = null;
  var corrChart = null;
  var efChart = null;
  var efMode = 'unconstrained';
  var selectedPointIdx = 1;

  var GUARD_BOUNDS = {
    us_eq:    [0.15, 0.50],
    us_tech:  [0.00, 0.20],
    intl_eq:  [0.00, 0.20],
    ig_bond:  [0.05, 0.35],
    long_ust: [0.00, 0.25],
    hy_multi: [0.00, 0.20],
    gold:     [0.05, 0.25],
    reits:    [0.00, 0.15],
    cash:     [0.05, 0.30]
  };

  var SHORT_LABELS = {
    us_eq: '美股', us_tech: '科技', intl_eq: '港/國際', ig_bond: '投級債',
    long_ust: '長債', hy_multi: '高收益', gold: '黃金', reits: 'REITs', cash: '貨幣'
  };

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
      '#panel-theory .th-kpi-val{font-family:var(--font-sans);font-size:1.55rem;font-weight:800;color:var(--accent-blue);line-height:1.2;margin-bottom:6px}',
      '#panel-theory .th-kpi-lbl{font-size:.84rem;font-weight:700;color:var(--ink-primary);margin-bottom:4px}',
      '#panel-theory .th-kpi-sub{font-size:.78rem;color:var(--ink-muted);line-height:1.45}',
      '#panel-theory .th-card{background:#FFFFFF;border:1px solid var(--border-hairline);border-radius:12px;padding:22px 24px;margin-bottom:22px;box-shadow:var(--shadow-xs)}',
      '#panel-theory .th-sec-title{font-family:var(--font-serif);font-size:1.22rem;color:var(--ink-primary);margin:0 0 6px;display:flex;align-items:center;gap:10px;flex-wrap:wrap}',
      '#panel-theory .th-sec-badge{display:inline-flex;align-items:center;justify-content:center;background:var(--bg-navy);color:#D6B26E;font-family:var(--font-sans);font-size:.72rem;font-weight:700;padding:3px 9px;border-radius:999px;letter-spacing:.05em}',
      '#panel-theory .th-live-pill{display:inline-flex;align-items:center;gap:5px;background:#ECFDF5;color:#0F766E;border:1px solid #A7F3D0;font-family:var(--font-sans);font-size:.72rem;font-weight:700;padding:2px 9px;border-radius:999px}',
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
      '#panel-theory .th-ef-chart-wrap{position:relative;height:390px;width:100%}',
      '#panel-theory .th-tabs{display:inline-flex;background:var(--bg-subtle);border:1px solid var(--border-hairline);border-radius:8px;padding:3px;gap:4px;margin-bottom:14px}',
      '#panel-theory .th-tab-btn{border:0;background:transparent;padding:7px 14px;border-radius:6px;font-size:.82rem;font-weight:600;color:var(--ink-secondary);cursor:pointer;transition:all .15s}',
      '#panel-theory .th-tab-btn.active{background:var(--bg-navy);color:#fff}',
      '#panel-theory .th-concepts{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;margin-bottom:18px}',
      '#panel-theory .th-concept{background:var(--bg-subtle);border:1px solid var(--border-hairline);border-radius:8px;padding:13px 15px}',
      '#panel-theory .th-concept h4{margin:0 0 6px;font-size:.88rem;color:var(--ink-primary)}',
      '#panel-theory .th-concept p{margin:0;font-size:.8rem;color:var(--ink-secondary);line-height:1.55}',
      '#panel-theory .th-table-wrap{overflow-x:auto}',
      '#panel-theory table.th-tbl{width:100%;border-collapse:collapse;font-size:.78rem}',
      '#panel-theory table.th-tbl th{background:#F1EFEA;color:var(--ink-primary);font-weight:700;text-align:right;padding:7px 7px;border-bottom:2px solid var(--border-strong);white-space:nowrap}',
      '#panel-theory table.th-tbl th:first-child,#panel-theory table.th-tbl td:first-child{text-align:left}',
      '#panel-theory table.th-tbl td{padding:6px 7px;border-bottom:1px solid var(--border-hairline);text-align:right;font-family:"JetBrains Mono",monospace;color:var(--ink-secondary);white-space:nowrap}',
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

  function portStatsFromCov(wArr, muArr, cov, rf) {
    var n = wArr.length, ret = 0, vari = 0;
    for (var i = 0; i < n; i++) {
      ret += wArr[i] * muArr[i];
      for (var j = 0; j < n; j++) vari += wArr[i] * wArr[j] * cov[i][j];
    }
    var vol = Math.sqrt(Math.max(0, vari)) * 100;
    var retPct = ret * 100;
    var sharpe = vol > 0.001 ? (retPct - rf) / vol : 0;
    return { ret: +retPct.toFixed(2), vol: +vol.toFixed(2), sharpe: +sharpe.toFixed(2) };
  }

  function projectBoundedSimplex(v, lb, ub) {
    var n = v.length, lo = -10, hi = 10;
    for (var it = 0; it < 50; it++) {
      var mid = 0.5 * (lo + hi), sum = 0;
      for (var i = 0; i < n; i++) {
        var val = v[i] - mid;
        if (val < lb[i]) val = lb[i];
        if (val > ub[i]) val = ub[i];
        sum += val;
      }
      if (sum > 1) lo = mid; else hi = mid;
    }
    var lam = 0.5 * (lo + hi), out = new Array(n);
    for (var j = 0; j < n; j++) {
      var x = v[j] - lam;
      out[j] = x < lb[j] ? lb[j] : (x > ub[j] ? ub[j] : x);
    }
    return out;
  }

  function solveMeanVariance(muArr, cov, lb, ub, riskAversion) {
    var n = muArr.length, w = new Array(n), sumLb = 0;
    for (var i = 0; i < n; i++) { w[i] = lb[i]; sumLb += lb[i]; }
    var rem = Math.max(0, 1 - sumLb);
    for (var k = 0; k < n; k++) w[k] += rem / n;
    w = projectBoundedSimplex(w, lb, ub);

    var step = 0.45;
    for (var iter = 0; iter < 600; iter++) {
      var grad = new Array(n);
      for (var r = 0; r < n; r++) {
        var g = -riskAversion * muArr[r];
        for (var c = 0; c < n; c++) g += cov[r][c] * w[c];
        grad[r] = g;
      }
      var next = new Array(n);
      for (var m = 0; m < n; m++) next[m] = w[m] - step * grad[m];
      w = projectBoundedSimplex(next, lb, ub);
      if (iter === 250) step = 0.18;
      if (iter === 450) step = 0.06;
    }
    return w;
  }

  function buildFrontierPoints(keys, muArr, cov, rf, guarded) {
    var lb = keys.map(function (k) { return guarded ? GUARD_BOUNDS[k][0] : 0; });
    var ub = keys.map(function (k) { return guarded ? GUARD_BOUNDS[k][1] : 1; });

    var lambdas = [0.0, 0.004, 0.008, 0.014, 0.022, 0.035, 0.05, 0.075, 0.10, 0.14, 0.19, 0.25, 0.33, 0.43, 0.56, 0.72, 0.92, 1.15, 1.45, 1.85, 2.40, 3.20, 4.50, 7.0, 14.0];
    var rawPts = lambdas.map(function (lam) {
      var w = solveMeanVariance(muArr, cov, lb, ub, lam);
      var st = portStatsFromCov(w, muArr, cov, rf);
      return { w: w, ret: st.ret, vol: st.vol, sharpe: st.sharpe };
    });

    rawPts.sort(function (a, b) { return a.vol - b.vol; });
    var minV = rawPts[0].vol, maxV = rawPts[rawPts.length - 1].vol;
    var picked = [], usedIdx = {};
    for (var p = 0; p < 10; p++) {
      var targetV = minV + (maxV - minV) * (p / 9);
      var bestI = 0, bestD = 1e9;
      for (var q = 0; q < rawPts.length; q++) {
        var d = Math.abs(rawPts[q].vol - targetV);
        if (d < bestD && !usedIdx[q]) { bestD = d; bestI = q; }
      }
      usedIdx[bestI] = true;
      picked.push(rawPts[bestI]);
    }
    picked.sort(function (a, b) { return a.vol - b.vol; });

    var maxShIdx = 0;
    for (var s = 1; s < picked.length; s++) {
      if (picked[s].sharpe > picked[maxShIdx].sharpe) maxShIdx = s;
    }

    var prefix = guarded ? 'B' : 'P';
    return picked.map(function (pt, idx) {
      var wObj = {}, wFrac = {};
      keys.forEach(function (k, ki) {
        wObj[k] = Math.round(pt.w[ki] * 100);
        wFrac[k] = pt.w[ki];
      });
      return {
        pt: prefix + (idx + 1) + (idx === maxShIdx ? ' ★' : ''),
        isMaxSharpe: idx === maxShIdx,
        weights: wObj,
        wFrac: wFrac,
        ret: pt.ret,
        vol: pt.vol,
        sharpe: pt.sharpe
      };
    });
  }

  function backtestPortfolio(months, returnsMap, weightsMap, rebalFreq, costBps) {
    var keys = Object.keys(weightsMap).filter(function (k) { return weightsMap[k] > 0 && returnsMap[k]; });
    var n = months.length, nav = 1.0, peak = 1.0, maxDD = 0;
    var vals = {};
    keys.forEach(function (k) { vals[k] = weightsMap[k]; });
    var mRets = [], totalTurnover = 0, costRate = (costBps || 0) / 10000;

    for (var t = 0; t < n; t++) {
      var prevNav = nav, newNav = 0;
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        vals[k] = vals[k] * (1 + (returnsMap[k][t] || 0));
        newNav += vals[k];
      }
      var mm = parseInt(months[t].slice(5, 7), 10);
      var shouldRebal = (rebalFreq === 12 && mm === 12) || (rebalFreq === 3 && (mm % 3 === 0)) || (rebalFreq === 1);
      if (shouldRebal && newNav > 0) {
        var oneWay = 0;
        for (var j = 0; j < keys.length; j++) {
          var kj = keys[j];
          oneWay += Math.abs(vals[kj] / newNav - weightsMap[kj]) * 0.5;
        }
        totalTurnover += oneWay;
        newNav *= (1 - oneWay * costRate);
        for (var u = 0; u < keys.length; u++) vals[keys[u]] = newNav * weightsMap[keys[u]];
      }
      nav = newNav;
      mRets.push(prevNav > 0 ? (nav / prevNav - 1) : 0);
      if (nav > peak) peak = nav;
      var dd = peak > 0 ? (nav / peak - 1) : 0;
      if (dd < maxDD) maxDD = dd;
    }

    var yrs = n / 12;
    var cagr = (Math.pow(nav, 1 / yrs) - 1) * 100;
    var meanM = mRets.reduce(function (a, b) { return a + b; }, 0) / n;
    var varM = mRets.reduce(function (a, b) { return a + (b - meanM) * (b - meanM); }, 0) / (n - 1);
    var vol = Math.sqrt(varM * 12) * 100;
    var cashRets = returnsMap.cash || [];
    var rfAnn = cashRets.length ? (cashRets.reduce(function (a, b) { return a + b; }, 0) / cashRets.length) * 12 * 100 : 4.1;
    var sharpe = vol > 0 ? (cagr - rfAnn) / vol : 0;

    return { cagr: +cagr.toFixed(2), vol: +vol.toFixed(2), sharpe: +sharpe.toFixed(2), maxDD: +(maxDD * 100).toFixed(1), turnoverYr: +(totalTurnover / yrs * 100).toFixed(1) };
  }

  function computeWindowReturn(months, returnsMap, weightsMap, startYm, endYm) {
    var keys = Object.keys(weightsMap).filter(function (k) { return weightsMap[k] > 0 && returnsMap[k]; });
    var vals = {};
    keys.forEach(function (k) { vals[k] = weightsMap[k]; });
    var nav = 1.0, active = false;
    for (var t = 0; t < months.length; t++) {
      var ym = months[t];
      if (ym >= startYm && ym <= endYm) {
        active = true;
        var sum = 0;
        for (var i = 0; i < keys.length; i++) {
          var k = keys[i];
          vals[k] *= (1 + (returnsMap[k][t] || 0));
          sum += vals[k];
        }
        nav = sum;
      }
    }
    return active ? +((nav - 1) * 100).toFixed(1) : null;
  }

  function fmtPct(v) {
    if (v == null || isNaN(v)) return '—';
    return (v > 0 ? '+' : '') + v.toFixed(1) + '%';
  }

  function buildHTML() {
    return '' +
      '<div class="th-hero">' +
        '<div class="th-eyebrow">MULTI-ASSET ALLOCATION RESEARCH · 投資者教育專頁</div>' +
        '<h2>更平穩的旅程，相同的終點：多元資產配置理論與效率前緣</h2>' +
        '<p>為何機構投資者從不把資金押注在單一市場？本頁以諾貝爾經濟學獎現代投資組合理論（MPT）為基礎，<strong>100% 直接連結本平台內置的 9 大 ETF 資產類別、宏觀類比最優組合與 52 年（1975–2026）真實月度數據</strong>，為投資者直觀拆解<strong>分散投資的數學原理</strong>、<strong>效率前緣曲線</strong>及<strong>六大歷史危機實戰檢驗</strong>。</p>' +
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

      '<div class="th-kpis" id="th-live-kpis">' +
        '<div class="th-kpi"><div class="th-kpi-val">載入中…</div><div class="th-kpi-lbl">正在讀取平台內置 52 年 ETF 數據</div><div class="th-kpi-sub">data/market_macro_data.json</div></div>' +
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
              '<div class="th-step-h">3. 本平台原有基準與宏觀類比組合實證</div>' +
              '<p id="th-part1-proof">正在根據平台內置 9 大 ETF 協方差矩陣計算實際風險降幅…</p>' +
            '</div>' +
            '<div class="th-callout">' +
              '<strong>實戰重點 — 避免「偽分散」：</strong> 只買多隻同類型股票（例如美股＋科技股＋國際股），在危機中相關性會急升；真正有效壓低相關性地板的關鍵，是同時配置與股市低相關的<strong>投資級債（AGG）</strong>、<strong>美國長債（TLT）</strong>、<strong>實物黃金（GLD / 2840.HK）</strong>及<strong>貨幣基金（3096.HK）</strong>。' +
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
        '<h3 class="th-sec-title"><span class="th-sec-badge">PART 02</span> 效率前緣曲線（Efficient Frontier）<span class="th-live-pill">● 實時連結平台內置 9 大 ETF 數據</span></h3>' +
        '<p class="th-sec-sub">直接以本平台內置的 <strong>9 大 ETF 資產類別</strong>（美股核心 SPY/CSPX、美股科技 EQQQ、港股/國際 2800.HK/EFA、投資級債 AGG、美國長債 TLT、高收益 HYG、黃金 GLD/2840.HK、REITs VNQ、貨幣基金 3096.HK）及其真實協方差矩陣，即時運算效率前緣並對照本平台原有基準與宏觀類比組合。</p>' +

        '<div class="th-concepts">' +
          '<div class="th-concept">' +
            '<h4>① 甚麼是效率前緣？</h4>' +
            '<p>曲線上每一點，都代表<strong>「在該波動率水平下，透過組合這 9 類 ETF 所能達到的最高預期回報」</strong>。任何落在曲線下方的單一 ETF 或傳統固定組合，都可透過優化權重改善性價比。</p>' +
          '</div>' +
          '<div class="th-concept">' +
            '<h4>② 最大夏普切線組合（Max Sharpe ★）</h4>' +
            '<p>從本平台貨幣基金無風險利率出發畫一條<strong>資本配置線（CAL）</strong>與效率前緣相切，切點即為<strong>每承擔 1% 波動換取最高超額回報</strong>的黃金配置。</p>' +
          '</div>' +
          '<div class="th-concept">' +
            '<h4>③ 為何實戰需加「護欄約束（Guard-rails）」？</h4>' +
            '<p>純數學無約束優化往往過度集中於少數資產；加入機構上下限護欄（美股核心 15–50%、投級債 5–35%、黃金 5–25%、貨幣基金 5–30% 等）後，組合更貼合真實客戶配置。</p>' +
          '</div>' +
        '</div>' +

        '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:10px">' +
          '<div class="th-tabs">' +
            '<button type="button" class="th-tab-btn active" id="th-ef-btn-unc">無約束 9-ETF 前緣（P1–P10）</button>' +
            '<button type="button" class="th-tab-btn" id="th-ef-btn-grd">實戰護欄 9-ETF 前緣（B1–B10）</button>' +
          '</div>' +
          '<div style="font-size:.78rem;color:var(--ink-muted)">提示：點擊右側表格任意前緣點，即顯示對應 9 大 ETF 權重與代碼</div>' +
        '</div>' +

        '<div class="th-grid-2">' +
          '<div>' +
            '<div class="th-ef-chart-wrap"><canvas id="th-ef-chart"></canvas></div>' +
            '<p class="th-foot" id="th-ef-caption">正在載入平台內置 9 大 ETF 協方差矩陣與預期回報…</p>' +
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
        '<h3 class="th-sec-title"><span class="th-sec-badge">PART 03</span> 52 年六大歷史危機實戰檢驗與再平衡紀律<span class="th-live-pill">● 實時回測 1975–2026 平台數據</span></h3>' +
        '<p class="th-sec-sub">直接調用本平台內置的 <strong>1975–2026 年（624 個月）ETF 基準月度回報序列</strong>、<strong>宏觀類比最優組合</strong>與 <strong>6 大歷史危機窗口</strong>，實時計算不同配置在真實危機中的抗跌能力與再平衡效果。</p>' +
        '<div class="th-grid-2">' +
          '<div class="th-table-wrap">' +
            '<table class="th-tbl" id="th-crisis-table"><thead><tr><th>載入中…</th></tr></thead></table>' +
          '</div>' +
          '<div>' +
            '<div class="th-step">' +
              '<div class="th-step-h">平台內置 52 年（1975–2026）再平衡頻率實測（本平台宏觀類比最優組合，計入 10 bps 成本）</div>' +
              '<div class="th-table-wrap" style="margin-top:8px"><table class="th-tbl" id="th-rebal-table"></table></div>' +
            '</div>' +
            '<div class="th-callout">' +
              '<strong>給投資者的三條實戰鐵律：</strong><br/>' +
              '1. <strong>先定跨資產配置，再選 ETF</strong>：多元配置是壓低最大回撤、縮短修復期的核心引擎。<br/>' +
              '2. <strong>保留真正低相關避險資產</strong>：黃金（GLD / 2840.HK）與貨幣基金（3096.HK）在 1979 滯脹及 2022 股債雙殺中均展現關鍵保護。<br/>' +
              '3. <strong>以年度紀律取代主觀擇時</strong>：每年 12 月底再平衡一次，即可在極低換手率下控制波動並提升夏普比率。' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<p class="th-foot" id="th-part3-foot">資料來源：本平台內置 data/market_macro_data.json（FRED / Yahoo Finance / 1975 年起歷史基準月度序列）；所有前緣點、基準對比、危機區間回報及再平衡指標均由瀏覽器即時運算，與平台 Tab 01–05 數據完全一致。</p>' +
      '</div>';
  }

  function renderCorrChart(userRho, userN) {
    var ctx = document.getElementById('th-corr-chart');
    if (!ctx || typeof Chart === 'undefined') return;

    var labels = [], s0 = [], s03 = [], s07 = [], sUser = [];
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
          { label: '你的設定 (ρ = ' + userRho.toFixed(2) + ')', data: sUser, borderColor: '#9A7432', backgroundColor: '#9A7432', borderWidth: 3, pointRadius: labels.map(function (x) { return x === userN ? 6 : 0; }), pointHoverRadius: 6, tension: 0.25 }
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

  var cachedFrontiers = { unconstrained: [], guardrailed: [] };
  var cachedRefStats = [];
  var cachedRf = 4.12;

  function populateFromLiveData(d) {
    macroData = d;
    var keys = d.asset_keys || [];
    var stats = (d.asset_stats && d.asset_stats.assets) || {};
    var cov = (d.asset_stats && d.asset_stats.cov_matrix) || [];
    var months = (d.history && d.history.months) || [];
    var returnsMap = (d.history && d.history.returns) || {};

    var muArr = keys.map(function (k) { return ((stats[k] && stats[k].exp_return_pct) || 5.0) / 100.0; });
    cachedRf = (stats.cash && stats.cash.exp_return_pct) || 4.12;

    cachedFrontiers.unconstrained = buildFrontierPoints(keys, muArr, cov, cachedRf, false);
    cachedFrontiers.guardrailed = buildFrontierPoints(keys, muArr, cov, cachedRf, true);

    // Build platform's OWN built-in portfolios directly from data/market_macro_data.json
    var wAnalog = {};
    var rawAnalog = (d.analog_engine && d.analog_engine.composite_optimal_weights) || {};
    var sumA = keys.reduce(function (acc, k) { return acc + (Number(rawAnalog[k]) || 0); }, 0);
    keys.forEach(function (k) { wAnalog[k] = sumA > 0 ? (Number(rawAnalog[k]) || 0) / sumA : (1 / keys.length); });

    var wEqual = {};
    keys.forEach(function (k) { wEqual[k] = 1 / keys.length; });

    var w6040 = { us_eq: 0.60, ig_bond: 0.40 };
    var wSp500 = { us_eq: 1.00 };
    var maxGrd = cachedFrontiers.guardrailed.find(function (x) { return x.isMaxSharpe; }) || cachedFrontiers.guardrailed[1];
    var wGrdMax = maxGrd.wFrac;

    var builtInDefs = [
      { id: 'ANALOG', name: '本平台宏觀類比最優組合（9類ETF）', highlight: true,  w: wAnalog },
      { id: 'P6040',  name: '傳統 60/40 基準（60% SPY + 40% AGG）', highlight: false, w: w6040 },
      { id: 'SP500',  name: '100% 美股核心基準（SPY / CSPX）', highlight: false, w: wSp500 },
      { id: 'EQUAL',  name: '9 類內置 ETF 等權重組合', highlight: false, w: wEqual },
      { id: 'GRDMAX', name: '實戰護欄最大夏普組合（' + maxGrd.pt + '）', highlight: false, w: wGrdMax }
    ];

    cachedRefStats = builtInDefs.map(function (rp) {
      var wArr = keys.map(function (k) { return rp.w[k] || 0; });
      var cma = portStatsFromCov(wArr, muArr, cov, cachedRf);
      var bt = backtestPortfolio(months, returnsMap, rp.w, 12, 10);
      return { id: rp.id, name: rp.name, highlight: rp.highlight, w: rp.w, ret: cma.ret, vol: cma.vol, sharpe: cma.sharpe, bt: bt };
    });

    var rAnalog = cachedRefStats[0];
    var r6040 = cachedRefStats[1];
    var rSp500 = cachedRefStats[2];
    var rGrdMax = cachedRefStats[4];
    var maxUnc = cachedFrontiers.unconstrained.find(function (x) { return x.isMaxSharpe; }) || cachedFrontiers.unconstrained[1];

    // 1. Top KPIs (100% live from platform built-in portfolios)
    var kpiEl = document.getElementById('th-live-kpis');
    if (kpiEl) {
      var retRatio = Math.round((rAnalog.bt.cagr / rSp500.bt.cagr) * 100);
      var volRatio = Math.round((rAnalog.bt.vol / rSp500.bt.vol) * 100);
      var yrRange = (d.metadata.history_start || '1975-01').slice(0, 4) + '–' + (d.metadata.history_end || '2026-12').slice(0, 4);
      kpiEl.innerHTML =
        '<div class="th-kpi">' +
          '<div class="th-kpi-val">' + retRatio + '% / ' + volRatio + '%</div>' +
          '<div class="th-kpi-lbl">以約 ' + volRatio + '% 波動，換取 ' + retRatio + '% 美股回報</div>' +
          '<div class="th-kpi-sub">' + yrRange + ' 本平台實測：宏觀類比最優組合年化回報 ' + rAnalog.bt.cagr + '%（純美股 ' + rSp500.bt.cagr + '%），波動率僅 ' + rAnalog.bt.vol + '%（純美股 ' + rSp500.bt.vol + '%）。</div>' +
        '</div>' +
        '<div class="th-kpi">' +
          '<div class="th-kpi-val" style="color:var(--accent-jade)">' + rAnalog.bt.maxDD + '% vs ' + rSp500.bt.maxDD + '%</div>' +
          '<div class="th-kpi-lbl">52 年最深回撤大減逾半</div>' +
          '<div class="th-kpi-sub">跨越多輪滯脹、科網泡沫與金融海嘯，多元配置顯著收窄資產淨值谷底跌幅。</div>' +
        '</div>' +
        '<div class="th-kpi">' +
          '<div class="th-kpi-val" style="color:var(--accent-gold)">' + rAnalog.bt.sharpe.toFixed(2) + ' vs ' + rSp500.bt.sharpe.toFixed(2) + '</div>' +
          '<div class="th-kpi-lbl">52 年實測夏普比率顯著勝出</div>' +
          '<div class="th-kpi-sub">宏觀類比最優組合夏普 ' + rAnalog.bt.sharpe.toFixed(2) + '（60/40 為 ' + r6040.bt.sharpe.toFixed(2) + '、純美股 ' + rSp500.bt.sharpe.toFixed(2) + '）；前瞻 9-ETF 前緣最優達 ' + maxUnc.sharpe.toFixed(2) + '。</div>' +
        '</div>' +
        '<div class="th-kpi">' +
          '<div class="th-kpi-val" style="color:var(--ink-primary)">' + (d.metadata.total_years || 52) + ' 年 / 9 類 ETF</div>' +
          '<div class="th-kpi-lbl">與本平台數據 100% 同步</div>' +
          '<div class="th-kpi-sub">涵蓋 ' + (d.metadata.total_months || 624) + ' 個月真實序列，每日隨平台市場數據自動更新運算。</div>' +
        '</div>';
    }

    // 2. Part 1 Step 3 Proof — 100% using platform's OWN built-in portfolios (60/40 + Macro Analog Optimal)
    var proofEl = document.getElementById('th-part1-proof');
    if (proofEl) {
      var wAvgVol6040 = 0.60 * stats.us_eq.hist_vol_pct + 0.40 * stats.ig_bond.hist_vol_pct;
      var drop6040 = Math.round((1 - r6040.vol / wAvgVol6040) * 100);

      var wAvgVolAnalog = 0;
      keys.forEach(function (k) { wAvgVolAnalog += (wAnalog[k] || 0) * (stats[k] ? stats[k].hist_vol_pct : 0); });
      var dropAnalog = Math.round((1 - rAnalog.vol / wAvgVolAnalog) * 100);

      proofEl.innerHTML =
        '• <strong>本平台傳統 60/40 基準（60% SPY + 40% AGG）</strong>：按兩類資產單獨波動率加權平均為 <strong>' + wAvgVol6040.toFixed(1) + '%</strong> → 實際組合波動率僅 <strong>' + r6040.vol.toFixed(1) + '%</strong>，<strong>風險比加權平均直降 ' + drop6040 + '%</strong>。<br/>' +
        '• <strong>本平台宏觀類比最優組合（Tab 04 內置 9 類 ETF 權重）</strong>：按 9 類資產單獨波動率加權平均為 <strong>' + wAvgVolAnalog.toFixed(1) + '%</strong> → 實際組合波動率僅 <strong>' + rAnalog.vol.toFixed(1) + '%</strong>（52 年實測年化回報 ' + rAnalog.bt.cagr + '%），<strong>風險比各部分平均直降 ' + dropAnalog + '%</strong>！';
    }

    // 3. Part 2 Efficient Frontier
    switchEf(efMode);

    // 4. Part 3 Crisis Stress Test (100% platform built-in portfolios & crisis_windows)
    var cTbl = document.getElementById('th-crisis-table');
    if (cTbl && d.crisis_windows) {
      var cRows = d.crisis_windows.map(function (cw) {
        var r1 = computeWindowReturn(months, returnsMap, wSp500, cw.start, cw.end);
        var r2 = computeWindowReturn(months, returnsMap, w6040, cw.start, cw.end);
        var r3 = computeWindowReturn(months, returnsMap, wAnalog, cw.start, cw.end);
        var r4 = computeWindowReturn(months, returnsMap, wGrdMax, cw.start, cw.end);
        return '<tr>' +
          '<td><strong>' + cw.name + '</strong><div style="font-family:var(--font-sans);font-size:.7rem;color:var(--ink-muted)">' + cw.start + ' 至 ' + cw.end + '</div></td>' +
          '<td class="' + (r1 < 0 ? 'th-neg' : 'th-pos') + '">' + fmtPct(r1) + '</td>' +
          '<td class="' + (r2 < 0 ? 'th-neg' : 'th-pos') + '">' + fmtPct(r2) + '</td>' +
          '<td class="' + (r3 < 0 ? '' : 'th-pos') + '"><strong>' + fmtPct(r3) + '</strong></td>' +
          '<td class="' + (r4 < 0 ? '' : 'th-pos') + '"><strong>' + fmtPct(r4) + '</strong></td>' +
        '</tr>';
      }).join('');

      cTbl.innerHTML =
        '<thead><tr><th>平台內置六大歷史危機窗口</th><th>100% 美股<br/>(SPY)</th><th>傳統 60/40<br/>(SPY/AGG)</th><th>宏觀類比最優<br/>(9類ETF)</th><th>護欄 Max Sharpe<br/>(' + maxGrd.pt + ')</th></tr></thead>' +
        '<tbody>' + cRows +
        '<tr style="background:#F8F6F0"><td><strong>52 年全期最大回撤 (Max DD)</strong></td>' +
          '<td class="th-neg">' + rSp500.bt.maxDD + '%</td>' +
          '<td>' + r6040.bt.maxDD + '%</td>' +
          '<td class="th-pos"><strong>' + rAnalog.bt.maxDD + '%</strong></td>' +
          '<td class="th-pos"><strong>' + rGrdMax.bt.maxDD + '%</strong></td>' +
        '</tr></tbody>';
    }

    // 5. Part 3 52-Year Rebalancing Comparison on platform's OWN Macro Analog Optimal Portfolio
    var rTbl = document.getElementById('th-rebal-table');
    if (rTbl) {
      var rbRows = [
        { lbl: '每年 12 月再平衡（推薦）', res: backtestPortfolio(months, returnsMap, wAnalog, 12, 10), hi: true },
        { lbl: '每季再平衡', res: backtestPortfolio(months, returnsMap, wAnalog, 3, 10), hi: false },
        { lbl: '每月再平衡', res: backtestPortfolio(months, returnsMap, wAnalog, 1, 10), hi: false },
        { lbl: '從不再平衡 (Buy & Hold)', res: backtestPortfolio(months, returnsMap, wAnalog, 0, 10), hi: false }
      ];
      rTbl.innerHTML =
        '<thead><tr><th>再平衡方式</th><th>年化回報</th><th>波動率</th><th>夏普</th><th>最大回撤</th><th>年換手率</th></tr></thead>' +
        '<tbody>' + rbRows.map(function (x) {
          return '<tr style="' + (x.hi ? 'background:#E8F0FE;font-weight:700' : '') + '">' +
            '<td>' + x.lbl + '</td>' +
            '<td>' + x.res.cagr.toFixed(2) + '%</td>' +
            '<td>' + x.res.vol.toFixed(2) + '%</td>' +
            '<td style="color:var(--accent-jade);font-weight:700">' + x.res.sharpe.toFixed(2) + '</td>' +
            '<td>' + x.res.maxDD.toFixed(1) + '%</td>' +
            '<td>' + x.res.turnoverYr.toFixed(1) + '%</td>' +
          '</tr>';
        }).join('') + '</tbody>';
    }
  }

  function renderSelectedCard(pt) {
    var box = document.getElementById('th-selected-card');
    if (!box || !pt || !macroData) return;
    var keys = macroData.asset_keys || [];
    var meta = macroData.asset_meta || {};

    var segs = keys.map(function (k) {
      var m = meta[k] || {};
      return { k: k, lbl: m.name || k, ticker: m.ticker || '', v: pt.weights[k] || 0, c: m.color || '#64748B' };
    }).filter(function (x) { return x.v > 0; });

    var barHtml = segs.map(function (x) {
      return '<div title="' + x.lbl + ' (' + x.ticker + ') ' + x.v + '%" style="width:' + x.v + '%;background:' + x.c + '"></div>';
    }).join('');
    var legHtml = segs.map(function (x) {
      return '<span><i class="th-wt-dot" style="background:' + x.c + '"></i>' + x.lbl + ' <span style="color:var(--ink-muted)">(' + x.ticker.split('/')[0].trim() + ')</span> <strong>' + x.v + '%</strong></span>';
    }).join('');

    box.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px">' +
        '<div style="font-weight:700;color:var(--ink-primary);font-size:.92rem">已選前緣組合：' + pt.pt + (pt.isMaxSharpe ? '（最大夏普最優切點）' : '') + '</div>' +
        '<div style="font-family:JetBrains Mono,monospace;font-size:.82rem;color:var(--accent-blue);font-weight:700">預期回報 ' + pt.ret.toFixed(2) + '% · 波動率 ' + pt.vol.toFixed(2) + '% · 夏普 ' + pt.sharpe.toFixed(2) + '</div>' +
      '</div>' +
      '<div class="th-wt-bar">' + barHtml + '</div>' +
      '<div class="th-wt-legend">' + legHtml + '</div>';
  }

  function renderEfTable(rows) {
    var tbl = document.getElementById('th-ef-table');
    if (!tbl || !macroData) return;
    var keys = macroData.asset_keys || [];
    var head = '<thead><tr><th>前緣點</th>' + keys.map(function (k) { return '<th>' + (SHORT_LABELS[k] || k) + '</th>'; }).join('') + '<th>回報</th><th>波動</th><th>夏普</th></tr></thead>';
    var body = '<tbody>' + rows.map(function (r, idx) {
      var cls = 'th-ef-row' + (idx === selectedPointIdx ? ' selected' : '');
      return '<tr class="' + cls + '" data-idx="' + idx + '">' +
        '<td><strong>' + r.pt + '</strong></td>' +
        keys.map(function (k) {
          var v = r.weights[k] || 0;
          return '<td style="' + (v === 0 ? 'color:#CBD5E1' : '') + '">' + (v > 0 ? v + '%' : '–') + '</td>';
        }).join('') +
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
    if (!ctx || typeof Chart === 'undefined' || !macroData) return;

    var rows = cachedFrontiers[efMode] || [];
    if (!rows.length) return;
    var maxPt = rows.find(function (r) { return r.isMaxSharpe; }) || rows[1];
    var calSlope = maxPt.vol > 0 ? (maxPt.ret - cachedRf) / maxPt.vol : 0;
    var maxVol = Math.max.apply(null, rows.map(function (r) { return r.vol; }).concat([15]));
    var calEndVol = Math.min(maxVol, maxPt.vol * 1.6);

    var lineData = rows.map(function (r) { return { x: r.vol, y: r.ret, meta: r }; });
    var calData = [
      { x: 0, y: cachedRf },
      { x: maxPt.vol, y: maxPt.ret },
      { x: +calEndVol.toFixed(2), y: +(cachedRf + calSlope * calEndVol).toFixed(2) }
    ];

    var singleAssets = (macroData.asset_keys || []).map(function (k) {
      var st = macroData.asset_stats.assets[k];
      var m = macroData.asset_meta[k];
      return { x: st.hist_vol_pct, y: st.exp_return_pct, meta: { name: m.name + ' (' + m.ticker.split('/')[0].trim() + ')', ret: st.exp_return_pct, vol: st.hist_vol_pct, sharpe: +((st.exp_return_pct - cachedRf) / Math.max(0.5, st.hist_vol_pct)).toFixed(2) } };
    });

    var refPts = cachedRefStats.slice(0, 4).map(function (r) { return { x: r.vol, y: r.ret, meta: r }; });
    var selPt = rows[selectedPointIdx] || maxPt;

    if (efChart) { efChart.destroy(); efChart = null; }

    efChart = new Chart(ctx, {
      type: 'scatter',
      data: {
        datasets: [
          {
            label: efMode === 'unconstrained' ? '無約束 9-ETF 效率前緣 (P1–P10)' : '實戰護欄 9-ETF 效率前緣 (B1–B10)',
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
            tension: 0.25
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
            label: '本平台內置組合（宏觀類比最優 / 60-40 / 純美股 / 等權重）',
            data: refPts,
            backgroundColor: '#1D4ED8',
            borderColor: '#FFFFFF',
            borderWidth: 1.8,
            pointRadius: 6.5
          },
          {
            label: '單一 ETF 資產類別（9 類內置 ETF）',
            data: singleAssets,
            backgroundColor: 'rgba(100,116,139,0.28)',
            borderColor: '#475569',
            borderWidth: 1.4,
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
                  return m.pt + ': 預期回報 ' + m.ret + '% · 波動 ' + m.vol + '% · 夏普 ' + m.sharpe;
                }
                if (raw.meta && raw.meta.name) {
                  var f = raw.meta;
                  return f.name + ': 預期回報 ' + f.ret + '% · 波動 ' + f.vol + '% · 夏普 ' + f.sharpe;
                }
                return c.dataset.label + ' (' + c.parsed.x + '%, ' + c.parsed.y + '%)';
              }
            }
          }
        },
        scales: {
          x: { min: 0, max: Math.ceil(maxVol + 2), title: { display: true, text: '年化波動率（風險 %）', font: { size: 11, weight: 'bold' } }, ticks: { callback: function (v) { return v + '%'; } } },
          y: { min: 3.5, max: 11.5, title: { display: true, text: '年化預期回報（CMA %）', font: { size: 11, weight: 'bold' } }, ticks: { callback: function (v) { return v + '%'; } } }
        }
      }
    });

    var cap = document.getElementById('th-ef-caption');
    if (cap) {
      cap.textContent = efMode === 'unconstrained'
        ? '即時運算自本平台 9 大 ETF 資本市場假設與 52 年協方差矩陣（無風險利率 = 貨幣基金 ' + cachedRf.toFixed(2) + '%）。Max Sharpe 切點為 ' + maxPt.pt + '（預期回報 ' + maxPt.ret + '% / 波動 ' + maxPt.vol + '% / 夏普 ' + maxPt.sharpe + '）。'
        : '實戰護欄約束：美股 15–50%、科技 ≤20%、港/國際 ≤20%、投級債 5–35%、長債 ≤25%、高收益 ≤20%、黃金 5–25%、REITs ≤15%、貨幣 5–30%。護欄 Max Sharpe 為 ' + maxPt.pt + '（預期回報 ' + maxPt.ret + '% / 波動 ' + maxPt.vol + '% / 夏普 ' + maxPt.sharpe + '）。';
    }
    renderSelectedCard(selPt);
  }

  function switchEf(mode) {
    efMode = mode;
    var rows = cachedFrontiers[mode] || [];
    var msIdx = rows.findIndex(function (r) { return r.isMaxSharpe; });
    selectedPointIdx = msIdx >= 0 ? msIdx : 1;
    var btnUnc = document.getElementById('th-ef-btn-unc');
    var btnGrd = document.getElementById('th-ef-btn-grd');
    if (btnUnc) btnUnc.classList.toggle('active', mode === 'unconstrained');
    if (btnGrd) btnGrd.classList.toggle('active', mode === 'guardrailed');
    renderEfTable(rows);
    renderEfChart();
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
    if (btnUnc && btnGrd) {
      btnUnc.addEventListener('click', function () { switchEf('unconstrained'); });
      btnGrd.addEventListener('click', function () { switchEf('guardrailed'); });
    }

    fetch('data/market_macro_data.json?t=' + Date.now())
      .then(function (r) { return r.json(); })
      .then(function (d) { populateFromLiveData(d); })
      .catch(function (err) {
        var cap = document.getElementById('th-ef-caption');
        if (cap) cap.textContent = '無法讀取 data/market_macro_data.json：' + err;
      });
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
