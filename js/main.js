/**
 * Uncle Stock - 股票均價追蹤應用
 * 資料儲存於 localStorage
 */

// ===== 資料結構 =====
// stocks: [{ id, name, records: [{ id, date, time, high, low, ma5, ma20_30min, avgPrice }] }]

const STORAGE_KEY = 'uncleStock_data';

// ===== 狀態管理 =====
let appState = {
    stocks: [],
    currentStockId: null
};

// ===== DOM 元素 =====
const elements = {
    tabsContainer: document.getElementById('tabs-container'),
    emptyState: document.getElementById('empty-state'),
    stockContent: document.getElementById('stock-content'),
    currentStockName: document.getElementById('current-stock-name'),
    recordsList: document.getElementById('records-list'),

    // Buttons
    btnAddStock: document.getElementById('btn-add-stock'),
    btnAddRecord: document.getElementById('btn-add-record'),
    btnDeleteStock: document.getElementById('btn-delete-stock'),
    btnConfirmAddStock: document.getElementById('btn-confirm-add-stock'),
    btnConfirmAddRecord: document.getElementById('btn-confirm-add-record'),
    btnExport: document.getElementById('btn-export'),
    btnImport: document.getElementById('btn-import'),
    btnCopyExport: document.getElementById('btn-copy-export'),
    btnConfirmImport: document.getElementById('btn-confirm-import'),

    // Modals
    modalAddStock: document.getElementById('modal-add-stock'),
    modalAddRecord: document.getElementById('modal-add-record'),
    modalExport: document.getElementById('modal-export'),
    modalImport: document.getElementById('modal-import'),

    // Textareas
    exportData: document.getElementById('export-data'),
    importData: document.getElementById('import-data'),

    // Inputs
    inputStockName: document.getElementById('input-stock-name'),
    inputHigh: document.getElementById('input-high'),
    inputLow: document.getElementById('input-low'),
    inputMa5: document.getElementById('input-ma5'),
    inputMa20_30min: document.getElementById('input-ma20-30min')
};

// ===== 初始化 =====
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    renderTabs();
    renderContent();
    bindEvents();
});

// ===== 資料持久化 =====
function loadData() {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
        try {
            appState = JSON.parse(data);
        } catch (e) {
            console.error('載入資料失敗:', e);
            appState = { stocks: [], currentStockId: null };
        }
    }
}

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
}

// ===== 工具函數 =====
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}/${month}/${day}`;
}

function formatTime(timeStr) {
    return timeStr;
}

function calculateAvgPrice(high, low, ma5, ma20_30min) {
    // 均價 = ((當日最高+當日最低)/2 + 5日線 + 30分20MA) / 3
    const midPrice = (high + low) / 2;
    const avgPrice = (midPrice + ma5 + ma20_30min) / 3;
    return Math.round(avgPrice * 100) / 100; // 四捨五入到小數點後兩位
}

function getCurrentStock() {
    return appState.stocks.find(s => s.id === appState.currentStockId);
}

// ===== 渲染函數 =====
function renderTabs() {
    elements.tabsContainer.innerHTML = '';

    appState.stocks.forEach(stock => {
        const tab = document.createElement('button');
        tab.className = 'tab-item' + (stock.id === appState.currentStockId ? ' active' : '');
        tab.textContent = stock.name;
        tab.dataset.stockId = stock.id;
        tab.addEventListener('click', () => selectStock(stock.id));
        elements.tabsContainer.appendChild(tab);
    });
}

function renderContent() {
    if (appState.stocks.length === 0) {
        elements.emptyState.style.display = 'flex';
        elements.stockContent.style.display = 'none';
        return;
    }

    elements.emptyState.style.display = 'none';
    elements.stockContent.style.display = 'flex';

    const stock = getCurrentStock();
    if (!stock) {
        // 如果沒有選中的股票，選擇第一個
        if (appState.stocks.length > 0) {
            selectStock(appState.stocks[0].id);
        }
        return;
    }

    elements.currentStockName.textContent = stock.name;
    renderRecords(stock.records);
}

function renderRecords(records) {
    if (!records || records.length === 0) {
        elements.recordsList.innerHTML = '<div class="no-records">尚無資料，點擊「新增資料」開始記錄</div>';
        return;
    }

    // 按日期時間倒序排列（最新的在上面）
    const sortedRecords = [...records].sort((a, b) => {
        const dateTimeA = new Date(`${a.date} ${a.time}`);
        const dateTimeB = new Date(`${b.date} ${b.time}`);
        return dateTimeB - dateTimeA;
    });

    // 取得均價顏色 class
    function getPriceClass(currentIndex) {
        // 最後一筆（最舊的）或只有一筆時，顯示藍色
        if (currentIndex === sortedRecords.length - 1) {
            return 'price-same';
        }
        const currentPrice = sortedRecords[currentIndex].avgPrice;
        const prevPrice = sortedRecords[currentIndex + 1].avgPrice; // 前一筆（較舊的）

        if (currentPrice > prevPrice) {
            return 'price-up';    // 紅色 - 上漲
        } else if (currentPrice < prevPrice) {
            return 'price-down';  // 綠色 - 下跌
        } else {
            return 'price-same';  // 藍色 - 持平
        }
    }

    elements.recordsList.innerHTML = sortedRecords.map((record, index) => `
        <div class="record-card" data-record-id="${record.id}">
            <div class="record-header">
                <span class="record-id">#${records.length - index}</span>
                <div class="record-datetime">
                    <span class="date">${formatDate(record.date)}</span>
                    <span class="time">${formatTime(record.time)}</span>
                </div>
            </div>
            <div class="record-avg">
                <span class="label">均價</span>
                <span class="value ${getPriceClass(index)}">${record.avgPrice.toFixed(2)}</span>
            </div>
            <div class="record-details">
                <div class="detail-item">
                    <span class="detail-label">最高</span>
                    <span class="detail-value">${record.high}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">最低</span>
                    <span class="detail-value">${record.low}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">5日線</span>
                    <span class="detail-value">${record.ma5}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">30分20MA</span>
                    <span class="detail-value">${record.ma20_30min}</span>
                </div>
            </div>
            <div class="record-actions">
                <button class="btn-delete-record" data-record-id="${record.id}">刪除</button>
            </div>
        </div>
    `).join('');

    // 綁定刪除按鈕事件
    elements.recordsList.querySelectorAll('.btn-delete-record').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const recordId = e.target.dataset.recordId;
            deleteRecord(recordId);
        });
    });
}

// ===== 股票操作 =====
function selectStock(stockId) {
    appState.currentStockId = stockId;
    saveData();
    renderTabs();
    renderContent();
}

function addStock(name) {
    const newStock = {
        id: generateId(),
        name: name.trim(),
        records: []
    };

    appState.stocks.push(newStock);
    appState.currentStockId = newStock.id;
    saveData();
    renderTabs();
    renderContent();
}

function deleteStock(stockId) {
    const index = appState.stocks.findIndex(s => s.id === stockId);
    if (index === -1) return;

    appState.stocks.splice(index, 1);

    // 如果刪除的是當前選中的股票，選擇第一個
    if (appState.currentStockId === stockId) {
        appState.currentStockId = appState.stocks.length > 0 ? appState.stocks[0].id : null;
    }

    saveData();
    renderTabs();
    renderContent();
}

// ===== 資料記錄操作 =====
function addRecord(high, low, ma5, ma20_30min) {
    const stock = getCurrentStock();
    if (!stock) return;

    const now = new Date();
    const date = now.toISOString().split('T')[0];
    const time = now.toTimeString().split(' ')[0].substring(0, 8);

    const avgPrice = calculateAvgPrice(
        parseFloat(high),
        parseFloat(low),
        parseFloat(ma5),
        parseFloat(ma20_30min)
    );

    const newRecord = {
        id: generateId(),
        date: date,
        time: time,
        high: parseFloat(high),
        low: parseFloat(low),
        ma5: parseFloat(ma5),
        ma20_30min: parseFloat(ma20_30min),
        avgPrice: avgPrice
    };

    stock.records.push(newRecord);
    saveData();
    renderRecords(stock.records);
}

function deleteRecord(recordId) {
    const stock = getCurrentStock();
    if (!stock) return;

    if (!confirm('確定要刪除這筆資料嗎？')) return;

    const index = stock.records.findIndex(r => r.id === recordId);
    if (index !== -1) {
        stock.records.splice(index, 1);
        saveData();
        renderRecords(stock.records);
    }
}

// ===== 匯出/匯入功能 =====
function exportData() {
    if (appState.stocks.length === 0) {
        alert('目前沒有資料可匯出');
        return;
    }

    const exportObj = {
        version: '1.0',
        exportDate: new Date().toISOString(),
        data: appState
    };

    const jsonString = JSON.stringify(exportObj);
    elements.exportData.value = jsonString;
    openModal(elements.modalExport);
}

function copyExportData() {
    elements.exportData.select();
    elements.exportData.setSelectionRange(0, 99999); // 手機支援

    navigator.clipboard.writeText(elements.exportData.value).then(() => {
        alert('已複製到剪貼簿！');
    }).catch(() => {
        // 備用方案
        document.execCommand('copy');
        alert('已複製到剪貼簿！');
    });
}

function importData() {
    const jsonString = elements.importData.value.trim();

    if (!jsonString) {
        alert('請貼上備份代碼');
        return;
    }

    try {
        const importedData = JSON.parse(jsonString);

        // 驗證資料格式
        if (!importedData.data || !Array.isArray(importedData.data.stocks)) {
            throw new Error('無效的資料格式');
        }

        // 確認是否覆蓋現有資料
        if (appState.stocks.length > 0) {
            if (!confirm('匯入將覆蓋現有資料，確定要繼續嗎？')) {
                return;
            }
        }

        // 匯入資料
        appState = importedData.data;

        // 確保 currentStockId 有效
        if (appState.stocks.length > 0) {
            const currentExists = appState.stocks.some(s => s.id === appState.currentStockId);
            if (!currentExists) {
                appState.currentStockId = appState.stocks[0].id;
            }
        } else {
            appState.currentStockId = null;
        }

        saveData();
        renderTabs();
        renderContent();

        closeModal(elements.modalImport);
        elements.importData.value = '';
        alert('資料匯入成功！');
    } catch (error) {
        console.error('匯入失敗:', error);
        alert('匯入失敗：代碼格式不正確');
    }
}

// ===== Modal 控制 =====
function openModal(modal) {
    modal.classList.add('show');
}

function closeModal(modal) {
    modal.classList.remove('show');
}

function clearModalInputs(modal) {
    modal.querySelectorAll('input').forEach(input => {
        input.value = '';
    });
}

// ===== 事件綁定 =====
function bindEvents() {
    // 新增股票按鈕
    elements.btnAddStock.addEventListener('click', () => {
        clearModalInputs(elements.modalAddStock);
        openModal(elements.modalAddStock);
        elements.inputStockName.focus();
    });

    // 新增資料按鈕
    elements.btnAddRecord.addEventListener('click', () => {
        clearModalInputs(elements.modalAddRecord);

        // 自動帶入上一筆資料
        const stock = getCurrentStock();
        if (stock && stock.records.length > 0) {
            // 取得最新一筆記錄
            const sortedRecords = [...stock.records].sort((a, b) => {
                const dateTimeA = new Date(`${a.date} ${a.time}`);
                const dateTimeB = new Date(`${b.date} ${b.time}`);
                return dateTimeB - dateTimeA;
            });
            const lastRecord = sortedRecords[0];

            elements.inputHigh.value = lastRecord.high;
            elements.inputLow.value = lastRecord.low;
            elements.inputMa5.value = lastRecord.ma5;
            elements.inputMa20_30min.value = lastRecord.ma20_30min;
        }

        openModal(elements.modalAddRecord);
        elements.inputHigh.focus();
    });

    // 刪除股票按鈕
    elements.btnDeleteStock.addEventListener('click', () => {
        const stock = getCurrentStock();
        if (stock && confirm(`確定要刪除「${stock.name}」及其所有資料嗎？`)) {
            deleteStock(stock.id);
        }
    });

    // 確認新增股票
    elements.btnConfirmAddStock.addEventListener('click', () => {
        const name = elements.inputStockName.value.trim();
        if (!name) {
            alert('請輸入股票名稱');
            return;
        }
        addStock(name);
        closeModal(elements.modalAddStock);
    });

    // 確認新增資料
    elements.btnConfirmAddRecord.addEventListener('click', () => {
        const high = elements.inputHigh.value;
        const low = elements.inputLow.value;
        const ma5 = elements.inputMa5.value;
        const ma20_30min = elements.inputMa20_30min.value;

        if (!high || !low || !ma5 || !ma20_30min) {
            alert('請填寫所有欄位');
            return;
        }

        if (parseFloat(high) < parseFloat(low)) {
            alert('最高價不能低於最低價');
            return;
        }

        addRecord(high, low, ma5, ma20_30min);
        closeModal(elements.modalAddRecord);
    });

    // Modal 關閉按鈕
    document.querySelectorAll('[data-close]').forEach(btn => {
        btn.addEventListener('click', () => {
            const modalId = btn.dataset.close;
            const modal = document.getElementById(modalId);
            if (modal) closeModal(modal);
        });
    });

    // 點擊 Modal 背景關閉
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeModal(modal);
            }
        });
    });

    // Enter 鍵提交
    elements.inputStockName.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            elements.btnConfirmAddStock.click();
        }
    });

    elements.inputMa20_30min.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            elements.btnConfirmAddRecord.click();
        }
    });

    // 匯出按鈕
    elements.btnExport.addEventListener('click', () => {
        exportData();
    });

    // 複製匯出資料按鈕
    elements.btnCopyExport.addEventListener('click', () => {
        copyExportData();
    });

    // 匯入按鈕
    elements.btnImport.addEventListener('click', () => {
        elements.importData.value = '';
        openModal(elements.modalImport);
    });

    // 確認匯入按鈕
    elements.btnConfirmImport.addEventListener('click', () => {
        importData();
    });
}
