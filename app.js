const STORAGE_KEY = 'warm_ledger_v1';
const DEFAULT_PLATFORMS = ['微信', '支付宝', '美团', '拼多多', '淘宝'];
const DEFAULT_CATEGORIES = ['餐饮', '购物', '交通', '娱乐', '生活', '医疗', '教育', '其他'];
const CHART_COLORS = ['#e9a48d', '#d8c3b2', '#d7b7d8', '#b9ceb2', '#eec2a4', '#a9c8d8', '#d8d1a5', '#cbb1a7'];

const state = {
  bills: [],
  currentTab: 'dashboardPage',
  filterPlatform: '全部',
  sortMode: 'desc',
  editingId: null,
  touchStartY: 0,
  pullDistance: 0,
  isRefreshing: false
};

const elements = {
  monthTotalValue: document.getElementById('monthTotalValue'),
  monthTotalHint: document.getElementById('monthTotalHint'),
  averageSpendValue: document.getElementById('averageSpendValue'),
  dailySpendHint: document.getElementById('dailySpendHint'),
  topPlatformValue: document.getElementById('topPlatformValue'),
  topPlatformHint: document.getElementById('topPlatformHint'),
  platformOverview: document.getElementById('platformOverview'),
  platformPieChart: document.getElementById('platformPieChart'),
  pieLegend: document.getElementById('pieLegend'),
  billList: document.getElementById('billList'),
  platformFilter: document.getElementById('platformFilter'),
  sortMode: document.getElementById('sortMode'),
  billModal: document.getElementById('billModal'),
  billForm: document.getElementById('billForm'),
  modalTitle: document.getElementById('modalTitle'),
  platformSelect: document.getElementById('platformSelect'),
  categorySelect: document.getElementById('categorySelect'),
  dateInput: document.getElementById('dateInput'),
  amountInput: document.getElementById('amountInput'),
  remarkInput: document.getElementById('remarkInput'),
  customPlatformWrap: document.getElementById('customPlatformWrap'),
  customPlatformInput: document.getElementById('customPlatformInput'),
  addBillBtn: document.getElementById('addBillBtn'),
  toast: document.getElementById('toast'),
  exportBtn: document.getElementById('exportBtn'),
  pullIndicator: document.getElementById('pullIndicator'),
  statsPieChart: document.getElementById('statsPieChart'),
  statsLegend: document.getElementById('statsLegend'),
  trendChart: document.getElementById('trendChart')
};

function safeNumber(value) {
  return Number(Number(value || 0).toFixed(2));
}

function currency(value) {
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency: 'CNY',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
}

function formatTime(dateValue) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '暂无时间';
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(date).replace('/', '月').replace('/', '日');
}

function createId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

function getMonthKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function getDateTimeLocalValue(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function getPreferencesApi() {
  if (!window.Capacitor || !window.Capacitor.isPluginAvailable) return null;
  return window.Capacitor.isPluginAvailable('Preferences') ? window.Capacitor.Plugins?.Preferences : null;
}

async function getRecordsFromStorage() {
  const prefs = getPreferencesApi();
  if (prefs) {
    try {
      const result = await prefs.get({ key: STORAGE_KEY });
      if (result && result.value) {
        const parsed = JSON.parse(result.value);
        return Array.isArray(parsed) ? parsed : null;
      }
    } catch (error) {
      console.warn('读取原生存储失败，回退到 localStorage：', error);
    }
  }

  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch (error) {
    console.error('读取账单失败：', error);
    return null;
  }
}

async function saveRecordsToStorage() {
  const value = JSON.stringify(state.bills);
  const prefs = getPreferencesApi();

  if (prefs) {
    try {
      await prefs.set({ key: STORAGE_KEY, value });
      return;
    } catch (error) {
      console.warn('写入原生存储失败，回退到 localStorage：', error);
    }
  }

  localStorage.setItem(STORAGE_KEY, value);
}

function buildSeedData() {
  const now = new Date();
  const day = (offset) => {
    const d = new Date(now);
    d.setDate(now.getDate() + offset);
    return d;
  };

  const seed = [
    { id: createId(), platform: '微信', amount: 68.5, category: '餐饮', date: day(-1).toISOString(), remark: '午餐外卖' },
    { id: createId(), platform: '支付宝', amount: 218.0, category: '购物', date: day(-3).toISOString(), remark: '日用品采购' },
    { id: createId(), platform: '美团', amount: 49.9, category: '餐饮', date: day(-4).toISOString(), remark: '晚餐团购' },
    { id: createId(), platform: '淘宝', amount: 820.0, category: '购物', date: day(-6).toISOString(), remark: '家居收纳套装' },
    { id: createId(), platform: '拼多多', amount: 120.0, category: '生活', date: day(-8).toISOString(), remark: '洗护用品' },
    { id: createId(), platform: '微信', amount: 25.0, category: '交通', date: day(-10).toISOString(), remark: '地铁票' },
    { id: createId(), platform: '支付宝', amount: 180.0, category: '娱乐', date: day(-13).toISOString(), remark: '电影票' },
    { id: createId(), platform: '美团', amount: 76.0, category: '交通', date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 15).toISOString(), remark: '打车' },
    { id: createId(), platform: '淘宝', amount: 320.0, category: '购物', date: new Date(now.getFullYear(), now.getMonth() - 1, now.getDate() - 3).toISOString(), remark: '夏日服饰' },
    { id: createId(), platform: '微信', amount: 88.0, category: '餐饮', date: new Date(now.getFullYear(), now.getMonth() - 2, now.getDate() - 4).toISOString(), remark: '朋友聚餐' },
    { id: createId(), platform: '支付宝', amount: 112.0, category: '教育', date: new Date(now.getFullYear(), now.getMonth() - 1, now.getDate() - 9).toISOString(), remark: '课程资料' }
  ];

  return seed;
}

async function initializeData() {
  const stored = await getRecordsFromStorage();
  if (stored && stored.length) {
    state.bills = stored;
    return;
  }

  state.bills = buildSeedData();
  await saveRecordsToStorage();
}

function getAllPlatforms() {
  const names = [...DEFAULT_PLATFORMS, ...state.bills.map((bill) => bill.platform)];
  return [...new Set(names.filter(Boolean))];
}

function updatePlatformOptions() {
  const platformList = getAllPlatforms();
  const options = ['全部', ...platformList, '自定义'];

  elements.platformFilter.innerHTML = options
    .map((item) => '<option value="' + item + '">' + item + '</option>')
    .join('');

  elements.platformSelect.innerHTML = ['微信', '支付宝', '美团', '拼多多', '淘宝', '自定义']
    .map((item) => '<option value="' + item + '">' + item + '</option>')
    .join('');

  elements.platformFilter.value = state.filterPlatform;
  if (!options.includes(state.filterPlatform)) {
    state.filterPlatform = '全部';
    elements.platformFilter.value = '全部';
  }

  elements.platformSelect.value = '微信';
  toggleCustomPlatform();
}

function getCurrentMonthBills() {
  const currentMonth = getMonthKey();
  return state.bills.filter((bill) => getMonthKey(new Date(bill.date)) === currentMonth);
}

function renderDashboard() {
  const monthBills = getCurrentMonthBills();
  const total = monthBills.reduce((sum, bill) => sum + safeNumber(bill.amount), 0);
  const average = monthBills.length ? total / monthBills.length : 0;

  elements.monthTotalValue.textContent = currency(total);
  elements.monthTotalHint.textContent = `累计 ${monthBills.length} 笔`;
  elements.averageSpendValue.textContent = currency(average);
  elements.dailySpendHint.textContent = '日均支出';

  const platformMap = {};
  monthBills.forEach((bill) => {
    if (!platformMap[bill.platform]) {
      platformMap[bill.platform] = 0;
    }
    platformMap[bill.platform] += safeNumber(bill.amount);
  });

  const entries = Object.entries(platformMap).sort((a, b) => b[1] - a[1]);
  const topEntry = entries[0];
  if (topEntry) {
    elements.topPlatformValue.textContent = topEntry[0];
    elements.topPlatformHint.textContent = currency(topEntry[1]);
  } else {
    elements.topPlatformValue.textContent = '—';
    elements.topPlatformHint.textContent = '暂无数据';
  }

  const totalAmount = entries.reduce((sum, item) => sum + item[1], 0) || 1;
  const platformList = entries.map(([name, value], index) => ({
    name,
    value,
    percentage: totalAmount === 0 ? 0 : (value / totalAmount) * 100,
    color: CHART_COLORS[index % CHART_COLORS.length]
  }));

  elements.platformOverview.innerHTML = platformList.length
    ? platformList.map((item) => `
      <div class="platform-progress-card">
        <div class="platform-row">
          <div class="platform-meta">
            <span class="platform-dot" style="background:${item.color};"></span>
            <span class="platform-name">${item.name}</span>
          </div>
          <div class="platform-value">
            <strong>${currency(item.value)}</strong>
            <span>${item.percentage.toFixed(1)}%</span>
          </div>
        </div>
        <div class="progress-bar" aria-hidden="true">
          <div class="progress-fill" style="width:${item.percentage}%; background:${item.color};"></div>
        </div>
      </div>
    `).join('')
    : '<div class="empty-state">暂无本月消费记录</div>';

  renderPieChart(elements.platformPieChart, platformList, elements.pieLegend);
}

function renderPieChart(target, entries, legendTarget) {
  if (!entries.length) {
    target.style.background = 'conic-gradient(#e8e1dc 0 100%)';
    legendTarget.innerHTML = '<div class="empty-state">暂无数据</div>';
    return;
  }

  const gradient = entries.map((item, index) => {
    const start = entries.slice(0, index).reduce((acc, entry) => acc + entry.percentage, 0);
    const end = start + item.percentage;
    return `${item.color} ${start}% ${end}%`;
  }).join(', ');

  target.style.background = `conic-gradient(${gradient})`;

  legendTarget.innerHTML = entries.map((entry) => `
    <div class="legend-item">
      <span class="legend-left">
        <span class="legend-color" style="background:${entry.color};"></span>
        <span>${entry.name}</span>
      </span>
      <strong>${entry.percentage.toFixed(1)}%</strong>
    </div>
  `).join('');
}

function renderRecords() {
  const filteredBills = [...state.bills]
    .filter((bill) => state.filterPlatform === '全部' || bill.platform === state.filterPlatform)
    .sort((a, b) => {
      const timeA = new Date(a.date).getTime();
      const timeB = new Date(b.date).getTime();
      return state.sortMode === 'asc' ? timeA - timeB : timeB - timeA;
    });

  if (!filteredBills.length) {
    elements.billList.innerHTML = '<div class="empty-state">暂无符合条件的账单，快记一笔吧。</div>';
    return;
  }

  elements.billList.innerHTML = filteredBills.map((bill) => `
    <article class="bill-item">
      <div class="bill-top">
        <div class="bill-platform">
          <span class="platform-dot" style="background:${pickColorForPlatform(bill.platform)};"></span>
          <span>${bill.platform}</span>
        </div>
        <div class="bill-amount">-${currency(bill.amount)}</div>
      </div>
      <div class="bill-meta">
        <span class="bill-tag">${bill.category}</span>
        <span>${formatTime(bill.date)}</span>
      </div>
      ${bill.remark ? `<div class="muted-text">${escapeHtml(bill.remark)}</div>` : ''}
      <div class="bill-actions">
        <button type="button" class="bill-edit-btn" data-id="${bill.id}">编辑</button>
        <button type="button" class="bill-delete-btn" data-id="${bill.id}">删除</button>
      </div>
    </article>
  `).join('');
}

function pickColorForPlatform(platform) {
  const names = getAllPlatforms();
  const index = names.indexOf(platform);
  return CHART_COLORS[index % CHART_COLORS.length];
}

function renderStats() {
  const platformMap = {};
  state.bills.forEach((bill) => {
    platformMap[bill.platform] = safeNumber(platformMap[bill.platform] || 0) + safeNumber(bill.amount);
  });

  const entries = Object.entries(platformMap).map(([name, value], index) => ({
    name,
    value,
    color: CHART_COLORS[index % CHART_COLORS.length],
    percentage: totalPlatformValue(platformMap) === 0 ? 0 : (value / totalPlatformValue(platformMap)) * 100
  })).sort((a, b) => b.value - a.value);

  renderPieChart(elements.statsPieChart, entries, elements.statsLegend);

  const monthlySummary = getSixMonthTrend();
  renderTrendChart(monthlySummary);
}

function totalPlatformValue(platformMap) {
  return Object.values(platformMap).reduce((sum, value) => sum + safeNumber(value), 0) || 1;
}

function getSixMonthTrend() {
  const months = [];
  const now = new Date();

  for (let i = 5; i >= 0; i -= 1) {
    const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthKey = getMonthKey(monthDate);
    const total = state.bills
      .filter((bill) => getMonthKey(new Date(bill.date)) === monthKey)
      .reduce((sum, bill) => sum + safeNumber(bill.amount), 0);

    months.push({
      label: `${monthDate.getMonth() + 1}月`,
      value: total
    });
  }

  return months;
}

function renderTrendChart(data) {
  const svg = elements.trendChart;
  const width = 320;
  const height = 170;
  const padding = 20;

  const maxValue = Math.max(...data.map((item) => item.value), 1);

  const points = data.map((item, index) => {
    const x = padding + (index * (width - padding * 2)) / (data.length - 1 || 1);
    const y = height - padding - (item.value / maxValue) * (height - padding * 2);
    return { ...item, x, y };
  });

  const linePath = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`;

  svg.innerHTML = `
    <defs>
      <linearGradient id="trendFill" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0%" stop-color="rgba(215,124,98,0.25)" />
        <stop offset="100%" stop-color="rgba(215,124,98,0.02)" />
      </linearGradient>
    </defs>
    <g>
      ${points.map((point) => `
        <line x1="${point.x}" y1="${padding}" x2="${point.x}" y2="${height - padding}" stroke="rgba(132,110,103,0.08)" stroke-width="1" />
      `).join('')}
      <path d="${areaPath}" fill="url(#trendFill)"></path>
      <path d="${linePath}" fill="none" stroke="#d77c62" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></path>
      ${points.map((point) => `
        <circle cx="${point.x}" cy="${point.y}" r="4" fill="#fff" stroke="#d77c62" stroke-width="2"></circle>
        <text x="${point.x}" y="${height - 4}" text-anchor="middle" fill="#7f6b63" font-size="9">${point.label}</text>
      `).join('')}
    </g>
  `;
}

function showTab(target) {
  state.currentTab = target;
  document.querySelectorAll('.page').forEach((page) => {
    page.classList.toggle('active', page.id === target);
  });

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.target === target);
  });
}

function openBillModal(mode = 'add', bill = null) {
  elements.billModal.classList.remove('hidden');
  elements.billModal.setAttribute('aria-hidden', 'false');
  elements.billForm.reset();
  elements.platformSelect.value = '微信';
  elements.categorySelect.value = '餐饮';
  elements.dateInput.value = getDateTimeLocalValue();
  elements.customPlatformInput.value = '';

  if (mode === 'edit' && bill) {
    state.editingId = bill.id;
    elements.modalTitle.textContent = '编辑账单';
    const selectedPlatform = DEFAULT_PLATFORMS.includes(bill.platform) ? bill.platform : '自定义';
    elements.platformSelect.value = selectedPlatform;
    elements.customPlatformInput.value = selectedPlatform === '自定义' ? bill.platform : '';
    elements.amountInput.value = bill.amount;
    elements.categorySelect.value = bill.category;
    elements.dateInput.value = getDateTimeLocalValue(new Date(bill.date));
    elements.remarkInput.value = bill.remark || '';
  } else {
    state.editingId = null;
    elements.modalTitle.textContent = '新增账单';
  }

  toggleCustomPlatform();
}

function closeBillModal() {
  elements.billModal.classList.add('hidden');
  elements.billModal.setAttribute('aria-hidden', 'true');
  elements.billForm.reset();
  state.editingId = null;
}

function toggleCustomPlatform() {
  const selected = elements.platformSelect.value;
  const showCustom = selected === '自定义';
  elements.customPlatformWrap.classList.toggle('hidden', !showCustom);
}

function validateBillForm(payload) {
  if (!payload.platform) return '请选择消费平台';
  if (!payload.amount || Number(payload.amount) <= 0) return '金额必须大于 0';
  if (!payload.category) return '请选择消费类型';
  if (!payload.date) return '请选择日期时间';
  return null;
}

async function handleFormSubmit(event) {
  event.preventDefault();

  const customPlatform = elements.customPlatformInput.value.trim();
  const selectedPlatform = elements.platformSelect.value;
  const platform = selectedPlatform === '自定义' ? customPlatform : selectedPlatform;

  const payload = {
    platform: platform || '其他',
    amount: safeNumber(elements.amountInput.value),
    category: elements.categorySelect.value,
    date: elements.dateInput.value ? new Date(elements.dateInput.value).toISOString() : new Date().toISOString(),
    remark: elements.remarkInput.value.trim()
  };

  const error = validateBillForm(payload);
  if (error) {
    showToast(error);
    return;
  }

  if (state.editingId) {
    state.bills = state.bills.map((bill) => bill.id === state.editingId ? { ...bill, ...payload } : bill);
    showToast('账单已更新');
  } else {
    const addBill = { id: createId(), ...payload };
    state.bills.unshift(addBill);
    showToast('账单已保存');
  }

  await saveRecordsToStorage();
  updatePlatformOptions();
  renderAll();
  closeBillModal();
}

async function deleteBill(id) {
  state.bills = state.bills.filter((bill) => bill.id !== id);
  await saveRecordsToStorage();
  updatePlatformOptions();
  renderAll();
  showToast('账单已删除');
}

function editBill(id) {
  const bill = state.bills.find((item) => item.id === id);
  if (bill) openBillModal('edit', bill);
}

function exportJson() {
  if (!state.bills.length) {
    showToast('暂无账单可导出');
    return;
  }

  const blob = new Blob([JSON.stringify(state.bills, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const fileName = `ledger-backup-${new Date().toISOString().slice(0, 10)}.json`;
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast('已导出 JSON 备份');
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add('show');
  window.clearTimeout(showToast.timeoutId);
  showToast.timeoutId = window.setTimeout(() => {
    elements.toast.classList.remove('show');
  }, 1800);
}

function renderAll() {
  renderDashboard();
  renderRecords();
  renderStats();
}

function attachEventListeners() {
  document.querySelectorAll('.nav-btn').forEach((button) => {
    button.addEventListener('click', () => showTab(button.dataset.target));
  });

  elements.addBillBtn.addEventListener('click', () => openBillModal('add'));
  elements.closeModalBtn = document.getElementById('closeModalBtn');
  elements.cancelBtn = document.getElementById('cancelBtn');

  elements.closeModalBtn.addEventListener('click', closeBillModal);
  elements.cancelBtn.addEventListener('click', closeBillModal);
  elements.billModal.addEventListener('click', (event) => {
    if (event.target === elements.billModal) closeBillModal();
  });

  elements.billForm.addEventListener('submit', handleFormSubmit);
  elements.platformSelect.addEventListener('change', toggleCustomPlatform);
  elements.platformFilter.addEventListener('change', (event) => {
    state.filterPlatform = event.target.value;
    renderRecords();
  });
  elements.sortMode.addEventListener('change', (event) => {
    state.sortMode = event.target.value;
    renderRecords();
  });

  elements.exportBtn.addEventListener('click', exportJson);

  document.addEventListener('click', (event) => {
    const editBtn = event.target.closest('.bill-edit-btn');
    const deleteBtn = event.target.closest('.bill-delete-btn');

    if (editBtn) {
      editBill(editBtn.dataset.id);
    }

    if (deleteBtn) {
      deleteBill(deleteBtn.dataset.id);
    }
  });

  window.addEventListener('touchstart', (event) => {
    if (window.scrollY <= 0) {
      state.touchStartY = event.touches[0].clientY;
      state.pullDistance = 0;
    }
  }, { passive: true });

  window.addEventListener('touchmove', (event) => {
    if (window.scrollY > 0 || state.isRefreshing) return;
    const delta = event.touches[0].clientY - state.touchStartY;
    if (delta > 0) {
      state.pullDistance = Math.min(delta, 120);
      elements.pullIndicator.style.transform = `translate(-50%, ${Math.min(18 + delta * 0.6, 60)}px)`;
      elements.pullIndicator.classList.add('visible');
    }
  }, { passive: true });

  window.addEventListener('touchend', () => {
    if (state.pullDistance > 70) {
      triggerRefresh();
    } else {
      resetPullIndicator();
    }
  });
}

async function triggerRefresh() {
  if (state.isRefreshing) return;
  state.isRefreshing = true;
  elements.pullIndicator.textContent = '刷新中...';
  setTimeout(async () => {
    state.bills = [...state.bills];
    await saveRecordsToStorage();
    renderAll();
    state.isRefreshing = false;
    elements.pullIndicator.textContent = '刷新完成';
    setTimeout(() => {
      resetPullIndicator();
      elements.pullIndicator.textContent = '下拉刷新';
    }, 700);
  }, 300);
}

function resetPullIndicator() {
  state.pullDistance = 0;
  elements.pullIndicator.classList.remove('visible');
  elements.pullIndicator.style.transform = 'translate(-50%, -100%)';
}

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function initializeFormOptions() {
  const categoryOptions = DEFAULT_CATEGORIES.map((item) => `<option value="${item}">${item}</option>`).join('');
  elements.categorySelect.innerHTML = categoryOptions;
  elements.categorySelect.value = '餐饮';

  elements.dateInput.value = getDateTimeLocalValue();
  updatePlatformOptions();
}

async function init() {
  await initializeData();
  initializeFormOptions();
  attachEventListeners();
  renderAll();
  showTab('dashboardPage');
}

init();
