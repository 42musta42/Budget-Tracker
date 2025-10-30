// Ensure jsPDF is loaded before use
const { jsPDF } = window.jspdf;

document.addEventListener('DOMContentLoaded', function() {
    // === 1. INITIALIZE ELEMENTS ===
    const tableBody = document.getElementById('tableBody');
    const addRowBtn = document.getElementById('addRowBtn');
    const suggestionsBox = document.getElementById('suggestions');
    const suggestionText = document.getElementById('suggestionText');
    const earningsInput = document.getElementById('earningsInput');
    const totalBudgetedEl = document.getElementById('totalBudgeted');
    const totalSpentEl = document.getElementById('totalSpent');
    const totalSavedEl = document.getElementById('totalSaved');
    const doughnutCtx = document.getElementById('spendingDoughnutChart').getContext('2d');
    const barCtx = document.getElementById('remainingBarChart').getContext('2d');
    const darkModeToggle = document.getElementById('darkModeToggle');
    const lightIcon = darkModeToggle.querySelector('.light-icon');
    const darkIcon = darkModeToggle.querySelector('.dark-icon');

    // Welcome Modal
    const welcomeModal = document.getElementById('welcomeModal');
    const modalEarningsInput = document.getElementById('modalEarningsInput');
    const saveInitialIncomeBtn = document.getElementById('saveInitialIncomeBtn');

    // Data Management Buttons
    const exportCsvBtn = document.getElementById('exportCsvBtn');
    const exportJsonBtn = document.getElementById('exportJsonBtn');
    const importCsvInput = document.getElementById('importCsvInput');
    const importJsonInput = document.getElementById('importJsonInput');
    const generateReportBtn = document.getElementById('generateReportBtn');
    const clearAllBtn = document.getElementById('clearAllBtn');

    // AI Elements
    const getAIAdviceBtn = document.getElementById('getAIAdviceBtn');
    const aiConsentText = document.getElementById('aiConsentText');
    const aiLoadingText = document.getElementById('aiLoadingText');
    const aiSectionTitle = document.getElementById('aiSectionTitle');

    // New Sections
    const forecastText = document.getElementById('forecastText');
    const savingsGoalsContainer = document.getElementById('savingsGoalsContainer');
    const countdownTimerEl = document.getElementById('countdownTimer');
    const motivationalMessageEl = document.getElementById('motivationalMessage');

    let spendingDoughnutChart = null;
    let remainingBarChart = null;
    let countdownInterval = null;
    let appData = {
        tableRows: [],
        earnings: 0,
        darkMode: false,
        welcomeShown: false
    };

    // === 2. LOAD & INITIALIZE APP ===
    loadFromLocalStorage();
    initializeDarkMode();
    checkWelcomeScreen();
    startCountdownTimer();

    // === 3. EVENT LISTENERS ===
    addRowBtn.addEventListener('click', () => addNewRow(true));

    earningsInput.addEventListener('input', handleEarningsChange);
    earningsInput.addEventListener('change', () => {
        const value = parseFloat(earningsInput.value) || 0;
        appData.earnings = value;
        saveToLocalStorage();
    });

    darkModeToggle.addEventListener('click', toggleDarkMode);
    saveInitialIncomeBtn.addEventListener('click', handleSaveInitialIncome);
    exportCsvBtn.addEventListener('click', exportDataAsCSV);
    exportJsonBtn.addEventListener('click', exportDataAsJSON);
    importCsvInput.addEventListener('change', handleImportCSV);
    importJsonInput.addEventListener('change', handleImportJSON);
    generateReportBtn.addEventListener('click', generatePDFReport);
    clearAllBtn.addEventListener('click', handleClearAllData);
    getAIAdviceBtn.addEventListener('click', handleGetAIAdvice);

    // === 4. CORE FUNCTIONS ===

    function addNewRow(isUserAction = false, rowData = null) {
        const row = document.createElement('tr');
        row.className = 'table-row bg-white dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-slate-700';
        if (isUserAction) row.classList.add('new-row');

        const category = rowData?.category || '';
        const budget = rowData?.budget || '';
        const spent = rowData?.spent || '';
        const dueDate = rowData?.dueDate || '';
        const budgetNum = parseFloat(budget) || 0;
        const spentNum = parseFloat(spent) || 0;
        const remaining = budgetNum - spentNum;
        const percentage = budgetNum > 0 ? ((spentNum / budgetNum) * 100) : 0;
        const daysDue = calculateDaysUntil(dueDate);

        row.innerHTML = `
            <td class="px-4 py-3 border-b border-gray-200 dark:border-slate-700">
                <input type="text" class="category-input w-full px-2 py-1 border rounded bg-transparent border-gray-300 dark:border-slate-600 focus:ring-1 focus:ring-indigo-400" placeholder="e.g. Groceries" value="${category}">
            </td>
            <td class="px-4 py-3 border-b border-gray-200 dark:border-slate-700">
                <input type="number" class="budget-input w-full px-2 py-1 border rounded bg-transparent border-gray-300 dark:border-slate-600 focus:ring-1 focus:ring-indigo-400" placeholder="0.00" min="0" step="0.01" value="${budget}">
            </td>
            <td class="px-4 py-3 border-b border-gray-200 dark:border-slate-700">
                <input type="number" class="spent-input w-full px-2 py-1 border rounded bg-transparent border-gray-300 dark:border-slate-600 focus:ring-1 focus:ring-indigo-400" placeholder="0.00" min="0" step="0.01" value="${spent}">
            </td>
            <td class="px-4 py-3 border-b border-gray-200 dark:border-slate-700">
                <span class="remaining-amount calculated-field">${formatCurrency(remaining)}</span>
            </td>
            <td class="px-4 py-3 border-b border-gray-200 dark:border-slate-700">
                <span class="spent-percentage calculated-field">${percentage.toFixed(0)}%</span>
            </td>
            <td class="px-4 py-3 border-b border-gray-200 dark:border-slate-700">
                <input type="date" class="due-date-input w-full px-2 py-1 border rounded bg-transparent border-gray-300 dark:border-slate-600 focus:ring-1 focus:ring-indigo-400" value="${dueDate}">
            </td>
            <td class="px-4 py-3 border-b border-gray-200 dark:border-slate-700">
                <span class="days-due calculated-field">${daysDue}</span>
            </td>
            <td class="px-4 py-3 border-b border-gray-200 dark:border-slate-700 text-center">
                <button class="paid-btn p-2 rounded-full bg-green-100 dark:bg-green-800 hover:bg-green-200 dark:hover:bg-green-700 text-green-700 dark:text-green-300 transition" title="Mark as Paid">
                    <i data-feather="check" class="w-4 h-4"></i>
                </button>
            </td>
            <td class="px-4 py-3 border-b border-gray-200 dark:border-slate-700">
                <button class="delete-row-btn bg-red-100 dark:bg-red-800 hover:bg-red-200 dark:hover:bg-red-700 text-red-700 dark:text-red-300 px-3 py-1 rounded transition flex items-center">
                    <i data-feather="trash-2" class="w-4 h-4 mr-1"></i> Delete
                </button>
            </td>
        `;

        tableBody.appendChild(row);
        feather.replace();

        const inputs = row.querySelectorAll('input:not(.due-date-input)');
        inputs.forEach(input => {
            input.addEventListener('input', () => updateRowData(row));
            input.addEventListener('change', () => updateRowData(row));
        });
        row.querySelector('.due-date-input').addEventListener('change', () => updateRowData(row, true));
        row.querySelector('.delete-row-btn').addEventListener('click', handleRowDelete);
        row.querySelector('.paid-btn').addEventListener('click', handlePaidClick);

        if (isUserAction) {
            row.querySelector('.category-input').focus();
            setTimeout(() => row.classList.remove('new-row'), 300);
            saveToLocalStorage();
        }
        applyBudgetAlerts(row);
    }

    function updateRowData(row, checkDate = false) {
        if (!row) return;
        const budgetInput = row.querySelector('.budget-input');
        const spentInput = row.querySelector('.spent-input');
        const dueDateInput = row.querySelector('.due-date-input');
        const budget = parseFloat(budgetInput.value) || 0;
        const spent = parseFloat(spentInput.value) || 0;
        const dueDate = dueDateInput.value;

        const remaining = budget - spent;
        const remainingEl = row.querySelector('.remaining-amount');
        remainingEl.textContent = formatCurrency(remaining);
        remainingEl.classList.toggle('text-red-600', remaining < 0);
        remainingEl.classList.toggle('dark:text-red-400', remaining < 0);
        remainingEl.classList.toggle('font-medium', remaining < 0);

        const percentage = budget > 0 ? ((spent / budget) * 100) : 0;
        row.querySelector('.spent-percentage').textContent = `${percentage.toFixed(0)}%`;

        applyBudgetAlerts(row);
        row.querySelector('.days-due').textContent = calculateDaysUntil(dueDate);

        if (checkDate) {
            const diffDays = getDaysDiff(dueDate);
            if (diffDays !== null && diffDays > 31) {
                const userConfirmed = confirm("This due date is more than a month away. This tool is for *monthly* budgeting. Do you still want to add it?");
                if (!userConfirmed) {
                    row.remove();
                    updateAllCalculations();
                    return;
                }
            }
        }

        updateAllCalculations();
    }

    function applyBudgetAlerts(row) {
        const budget = parseFloat(row.querySelector('.budget-input').value) || 0;
        const spent = parseFloat(row.querySelector('.spent-input').value) || 0;
        const percentageEl = row.querySelector('.spent-percentage');
        const percentage = budget > 0 ? (spent / budget) * 100 : 0;

        percentageEl.classList.remove('budget-warning', 'budget-exceeded');
        if (percentage >= 100) {
            percentageEl.classList.add('budget-exceeded');
        } else if (percentage >= 80) {
            percentageEl.classList.add('budget-warning');
        }
    }

    function updateAllCalculations() {
        const summaryData = updateSummary();
        updateForecast(summaryData.totalSpent);
        updateSavingsGoals(summaryData.totalSaved, summaryData.earnings);
        updateVisualizations();
        checkForSuggestions();
        saveToLocalStorage();
    }

    function updateSummary() {
        let totalBudget = 0;
        let totalSpent = 0;
        appData.tableRows = [];

        const rows = Array.from(tableBody.querySelectorAll('tr'));
        for (const row of rows) {
            const budgetVal = parseFloat(row.querySelector('.budget-input').value) || 0;
            const spentVal = parseFloat(row.querySelector('.spent-input').value) || 0;
            totalBudget += budgetVal;
            totalSpent += spentVal;
            appData.tableRows.push({
                category: row.querySelector('.category-input').value,
                budget: budgetVal.toString(),
                spent: spentVal.toString(),
                dueDate: row.querySelector('.due-date-input').value
            });
        }

        const earnings = parseFloat(earningsInput.value) || 0;
        appData.earnings = earnings;
        const totalSaved = earnings - totalSpent;

        totalBudgetedEl.textContent = formatCurrency(totalBudget);
        totalSpentEl.textContent = formatCurrency(totalSpent);
        totalSavedEl.textContent = formatCurrency(totalSaved);

        totalSavedEl.classList.toggle('text-red-600', totalSaved < 0);
        totalSavedEl.classList.toggle('dark:text-red-400', totalSaved < 0);
        totalSavedEl.classList.toggle('text-green-600', totalSaved >= 0);
        totalSavedEl.classList.toggle('dark:text-green-400', totalSaved >= 0);

        return { totalBudget, totalSpent, totalSaved, earnings };
    }

    function checkForSuggestions() {
        const suggestions = [];
        const { totalSpent, totalSaved, earnings } = updateSummary();
        const rows = appData.tableRows;

        if (earnings > 0) {
            if (totalSaved > 0) {
                suggestions.push(`Great job! On track to save <strong>${formatCurrency(totalSaved)}</strong>.`);
            } else {
                suggestions.push(`Warning: Spending <strong>${formatCurrency(Math.abs(totalSaved))}</strong> more than earned!`);
            }
        } else if (totalSpent > 0) {
            suggestions.push("Tip: Enter monthly earnings for savings calc & goals.");
        }

        let largestCategory = { name: 'N/A', amount: 0 };
        let overBudgetCategory = null;

        rows.forEach(row => {
            const spentNum = parseFloat(row.spent) || 0;
            const budgetNum = parseFloat(row.budget) || 0;
            if (spentNum > largestCategory.amount) {
                largestCategory = { name: row.category || 'Uncategorized', amount: spentNum };
            }
            if ((budgetNum - spentNum) < 0 && !overBudgetCategory) {
                overBudgetCategory = row.category || 'Uncategorized';
            }
        });

        if (totalSpent > 0 && largestCategory.amount > 0) {
            const percentage = ((largestCategory.amount / totalSpent) * 100).toFixed(0);
            suggestions.push(`Largest spending: <strong>"${largestCategory.name}"</strong> (${percentage}% of total). Review for savings.`);
        }

        if (overBudgetCategory) {
            suggestions.push(`Over budget in <strong>"${overBudgetCategory}"</strong>!`);
        }

        if (earnings > 0) {
            const transportRow = rows.find(r => (r.category || '').toLowerCase().includes('transport'));
            if (transportRow && (parseFloat(transportRow.spent) / earnings) > 0.20) {
                suggestions.push(`Insight: Transport uses >20% income. Explore alternatives?`);
            }
            const foodRow = rows.find(r => (r.category || '').toLowerCase().includes('food') || (r.category || '').toLowerCase().includes('restaurant'));
            if (foodRow && (parseFloat(foodRow.spent) / earnings) > 0.15) {
                suggestions.push(`Insight: Food/Dining >15% income. Meal planning could help.`);
            }
        }

        if (suggestions.length > 0) {
            suggestionText.innerHTML = suggestions.map(s => `<li>${s}</li>`).join('');
            suggestionsBox.classList.remove('hidden');
        } else {
            suggestionText.innerHTML = '<li>No specific suggestions right now. Keep tracking!</li>';
            suggestionsBox.classList.remove('hidden');
        }
    }

    function updateVisualizations() {
        const categories = appData.tableRows.map(r => r.category || 'Uncategorized');
        const spentAmounts = appData.tableRows.map(r => parseFloat(r.spent) || 0);
        const remainingAmounts = appData.tableRows.map(r => (parseFloat(r.budget) || 0) - (parseFloat(r.spent) || 0));
        const textColor = appData.darkMode ? '#cbd5e1' : '#4b5563';
        const gridColor = appData.darkMode ? '#334155' : '#e5e7eb';

        if (spendingDoughnutChart) spendingDoughnutChart.destroy();
        spendingDoughnutChart = new Chart(doughnutCtx, {
            type: 'doughnut',
            data: { labels: categories, datasets: [{ data: spentAmounts, backgroundColor: generateColors(categories.length), borderColor: (appData.darkMode ? '#1e293b' : '#ffffff'), borderWidth: 2 }] },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom', labels: { color: textColor} },
                    tooltip: { callbacks: { label: (c) => `${c.label}: ${formatCurrency(c.raw)}` } }
                }
            }
        });

        if (remainingBarChart) remainingBarChart.destroy();
        remainingBarChart = new Chart(barCtx, {
            type: 'bar',
            data: { labels: categories, datasets: [{ data: remainingAmounts, backgroundColor: remainingAmounts.map(v => v < 0 ? '#f87171' : '#4ade80'), borderColor: remainingAmounts.map(v => v < 0 ? '#ef4444' : '#22c55e'), borderWidth: 1 }] },
            options: {
                indexAxis: 'y', responsive: true, maintainAspectRatio: false,
                scales: {
                    x: { beginAtZero: true, ticks: { callback: (v) => formatCurrency(v), color: textColor }, grid: { color: gridColor } },
                    y: { ticks: { color: textColor }, grid: { color: gridColor } }
                },
                plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => `Remaining: ${formatCurrency(c.raw)}` } } }
            }
        });
    }

    function updateForecast(totalSpentSoFar) {
        const today = new Date();
        const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
        const dayOfMonth = today.getDate();

        if (dayOfMonth < daysInMonth && totalSpentSoFar > 0 && dayOfMonth > 0) {
            const spendingPerDay = totalSpentSoFar / dayOfMonth;
            const projectedTotalSpending = spendingPerDay * daysInMonth;
            const projectedSavings = appData.earnings - projectedTotalSpending;

            forecastText.innerHTML = `Based on current trends, projected spending is ~<strong>${formatCurrency(projectedTotalSpending)}</strong>. Est. Savings: <strong>${formatCurrency(projectedSavings)}</strong>.`;
        } else if (totalSpentSoFar === 0) {
            forecastText.textContent = "Add expenses to see forecast.";
        } else {
            forecastText.textContent = "End of month or insufficient data.";
        }
    }

    function updateSavingsGoals(totalSavedThisMonth, monthlyIncome) {
        savingsGoalsContainer.innerHTML = '';

        if (monthlyIncome <= 0) {
            savingsGoalsContainer.innerHTML = '<p class="text-gray-500 dark:text-gray-400 text-sm">Enter income to track goals.</p>';
            return;
        }

        const goals = [
            { name: "Save 10% of Income", target: monthlyIncome * 0.10 },
            { name: "Emergency Fund (1 Month)", target: monthlyIncome }
        ];

        goals.forEach(goal => {
            if (goal.target <= 0) return;
            const goalEl = document.createElement('div');
            goalEl.className = 'mb-4';
            const progress = Math.max(0, Math.min(100, (totalSavedThisMonth / goal.target) * 100));
            const achieved = totalSavedThisMonth >= goal.target;

            goalEl.innerHTML = `
                <div class="flex justify-between items-center mb-1">
                    <span class="text-sm font-medium text-gray-700 dark:text-gray-300">${goal.name} (${formatCurrency(goal.target)})</span>
                    <span class="text-sm font-semibold ${achieved ? 'text-green-600 dark:text-green-400' : 'text-indigo-600 dark:text-indigo-400'}">
                        ${achieved ? 'Achieved!' : `${progress.toFixed(0)}%`}
                    </span>
                </div>
                <div class="progress-bar-container w-full bg-gray-200 dark:bg-slate-700 rounded-full h-2.5">
                    <div class="progress-bar-fill ${achieved ? 'bg-green-500 dark:bg-green-400' : 'bg-indigo-600 dark:bg-indigo-400'} h-2.5 rounded-full" style="width: ${progress}%"></div>
                </div>
            `;
            savingsGoalsContainer.appendChild(goalEl);
        });
        if (goals.every(g => g.target <= 0)) {
            savingsGoalsContainer.innerHTML = '<p class="text-gray-500 dark:text-gray-400 text-sm">Default goals calculated based on income.</p>';
        }
    }

    function saveToLocalStorage() {
        updateSummary();
        localStorage.setItem('pennyPincherData', JSON.stringify(appData));
    }

    function loadFromLocalStorage() {
        const savedDataString = localStorage.getItem('pennyPincherData');
        let savedData = {};
        if (savedDataString) {
            try { savedData = JSON.parse(savedDataString); } catch (e) { console.error("Error parsing localStorage:", e); }
        }

        appData = {
            tableRows: savedData.tableRows || [],
            earnings: parseFloat(savedData.earnings) || 0,
            darkMode: savedData.darkMode === true,
            welcomeShown: savedData.welcomeShown === true
        };

        console.log("Data loaded:", appData);

        earningsInput.value = appData.earnings > 0 ? appData.earnings : '';

        reloadTableFromData();
    }

    function reloadTableFromData() {
        tableBody.innerHTML = '';
        if (appData.tableRows.length > 0) {
            appData.tableRows.forEach(rowData => addNewRow(false, rowData));
        } else {
            addNewRow(false);
        }
        updateAllCalculations();
    }

    function checkWelcomeScreen() {
        if (!appData.welcomeShown && appData.earnings <= 0) {
            welcomeModal.classList.remove('hidden');
        } else {
            welcomeModal.classList.add('hidden');
        }
    }

    // === 5. EVENT HANDLERS ===

    function handleEarningsChange() {
        const newEarnings = parseFloat(earningsInput.value) || 0;
        if (newEarnings !== appData.earnings) {
            appData.earnings = newEarnings;
            updateSummary();
            updateForecast(updateSummary().totalSpent);
            updateSavingsGoals(updateSummary().totalSaved, newEarnings);
            checkForSuggestions();
        }
    }

    function handleSaveInitialIncome() {
        const initialIncome = parseFloat(modalEarningsInput.value) || 0;
        if (initialIncome > 0) {
            earningsInput.value = initialIncome;
            appData.earnings = initialIncome;
            appData.welcomeShown = true;
            saveToLocalStorage();
            welcomeModal.classList.add('hidden');
            updateAllCalculations();
        } else {
            alert("Please enter a valid monthly income.");
        }
    }

    function handlePaidClick(e) {
        const row = e.currentTarget.closest('tr'); if (!row) return;
        const budgetInput = row.querySelector('.budget-input');
        const spentInput = row.querySelector('.spent-input');
        spentInput.value = budgetInput.value;
        updateRowData(row, false);
    }

    function handleRowDelete(e) {
        const row = e.currentTarget.closest('tr'); if (!row) return;
        if (confirm("Are you sure you want to delete this expense row?")) {
            row.remove();
            updateAllCalculations();
        }
    }

    function toggleDarkMode() {
        appData.darkMode = !appData.darkMode;
        document.documentElement.classList.toggle('dark', appData.darkMode);
        localStorage.setItem('darkMode', appData.darkMode.toString());
        updateDarkModeIcons();
        updateVisualizations();
        saveToLocalStorage();
    }

    function handleClearAllData() {
        if (confirm("Are you sure you want to clear all expense data and start a new month? Your income will be kept.")) {
            appData.tableRows = [];
            reloadTableFromData();
            alert("Expense data cleared. Ready for the new month!");
        }
    }

    async function handleGetAIAdvice() {
        getAIAdviceBtn.disabled = true;
        aiLoadingText.classList.remove('hidden');
        
        const loadingItem = document.createElement('li');
        loadingItem.innerHTML = '<i>Fetching AI advice...</i>';
        loadingItem.id = 'ai-loading-item';
        suggestionText.appendChild(loadingItem);

        const summary = updateSummary();
        const categorySpending = appData.tableRows
            .filter(row => parseFloat(row.spent) > 0)
            .map(row => ({
                category: row.category || 'Uncategorized',
                spent: parseFloat(row.spent) || 0,
                budget: parseFloat(row.budget) || 0
            }));

        const dataForAI = {
            monthlyIncome: summary.earnings,
            totalBudgeted: summary.totalBudget,
            totalSpent: summary.totalSpent,
            spendingByCategory: categorySpending,
        };

        try {
            // Call your Netlify function
            console.log("Calling Netlify function with data:", dataForAI);
            const response = await fetch('/.netlify/functions/get-ai-advice', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(dataForAI)
            });
            console.log("Shahd in script file",response.statuscode)

            // Remove loading message
            const loadingEl = document.getElementById('ai-loading-item');
            if (loadingEl) loadingEl.remove();

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || `Server error: ${response.status}`);
            }

            const result = await response.json();
            const advice = result.advice || generateSimulatedAIAdvice(dataForAI);

            const adviceItem = document.createElement('li');
            adviceItem.className = 'mt-2 pt-2 border-t border-blue-200 dark:border-sky-700';
            adviceItem.innerHTML = `<strong>AI Suggestion:</strong> ${advice}`;
            suggestionText.appendChild(adviceItem);

        } catch (error) {
            console.error("Error getting AI advice:", error);
            
            // Remove loading message if still there
            const loadingEl = document.getElementById('ai-loading-item');
            if (loadingEl) loadingEl.remove();
            
            const errorItem = document.createElement('li');
            errorItem.className = 'text-red-600 dark:text-red-400';
            errorItem.textContent = `Could not get AI advice: ${error.message}`;
            suggestionText.appendChild(errorItem);
        } finally {
            getAIAdviceBtn.disabled = false;
            aiLoadingText.classList.add('hidden');
        }
    }

    function generateSimulatedAIAdvice(data) {
        let advice = [];
        if (data.totalSpent > data.monthlyIncome) {
            advice.push("You're spending more than your income. Focus on reducing non-essential categories.");
        } else {
            advice.push("Good job staying within your income!");
        }

        const highSpending = data.spendingByCategory.filter(c => c.spent > (data.monthlyIncome * 0.15));
        if (highSpending.length > 0) {
            advice.push(`Consider reviewing spending in: ${highSpending.map(c => `"${c.category}"`).join(', ')}.`);
        }

        const overBudget = data.spendingByCategory.filter(c => c.spent > c.budget && c.budget > 0);
        if (overBudget.length > 0) {
            advice.push(`You went over budget in: ${overBudget.map(c => `"${c.category}"`).join(', ')}. Adjust budgets or spending next month.`);
        }

        return advice.length > 0 ? advice.join(' ') : "Your spending looks balanced based on the data provided.";
    }

    // === 6. DATA IMPORT/EXPORT & REPORT FUNCTIONS ===

    function exportDataAsCSV() {
        updateSummary();
        const csvData = appData.tableRows.map(row => ({
            category: row.category,
            budget: row.budget,
            spent: row.spent,
            dueDate: row.dueDate
        }));
        const csv = Papa.unparse(csvData);
        const csvWithEarnings = `# Monthly Earnings: ${appData.earnings}\n${csv}`;
        downloadFile(csvWithEarnings, 'penny_pincher_budget.csv', 'text/csv;charset=utf-8;');
    }

    function exportDataAsJSON() {
        updateSummary();
        const dataToExport = { earnings: appData.earnings, expenses: appData.tableRows };
        const json = JSON.stringify(dataToExport, null, 2);
        downloadFile(json, 'penny_pincher_budget.json', 'application/json;charset=utf-8;');
    }

    function handleImportCSV(event) {
        const file = event.target.files[0]; if (!file) return;
        Papa.parse(file, {
            header: true, skipEmptyLines: true,
            complete: (results) => {
                try {
                    let importedEarnings = appData.earnings;
                    const reader = new FileReader();
                    reader.onload = function(e) {
                        const firstLine = (e.target.result.split('\n')[0] || '').trim();
                        if (firstLine.startsWith('# Monthly Earnings: ')) {
                            importedEarnings = parseFloat(firstLine.replace('# Monthly Earnings: ', '')) || appData.earnings;
                        }

                        const importedRows = results.data.map(row => ({
                            category: row.category || '', budget: row.budget || '', spent: row.spent || '', dueDate: row.dueDate || ''
                        })).filter(r => r.category || r.budget || r.spent || r.dueDate);

                        if (importedRows.length > 0 || importedEarnings !== appData.earnings) {
                            if (confirm(`Import ${importedRows.length} rows & set earnings to ${formatCurrency(importedEarnings)}? Replaces current data.`)) {
                                appData.tableRows = importedRows;
                                appData.earnings = importedEarnings;
                                earningsInput.value = importedEarnings > 0 ? importedEarnings : '';
                                reloadTableFromData();
                                alert('CSV imported!');
                            }
                        } else { alert('No valid data found in CSV.'); }
                        event.target.value = null;
                    };
                    reader.readAsText(file);
                } catch (error) {
                    console.error("Error processing CSV:", error); alert("Error processing CSV."); event.target.value = null;
                }
            },
            error: (error) => {
                console.error("Error parsing CSV:", error); alert("Error parsing CSV."); event.target.value = null;
            }
        });
    }

    function handleImportJSON(event) {
        const file = event.target.files[0]; if (!file) return;
        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const importedData = JSON.parse(e.target.result);
                const importedRows = importedData.expenses || [];
                const importedEarnings = parseFloat(importedData.earnings) || 0;
                if (!Array.isArray(importedRows)) throw new Error("Invalid JSON: 'expenses' must be an array.");

                const validatedRows = importedRows.map(row => ({
                    category: row.category || '', budget: row.budget || '', spent: row.spent || '', dueDate: row.dueDate || ''
                })).filter(r => r.category || r.budget || r.spent || r.dueDate);

                if (validatedRows.length > 0 || importedEarnings > 0) {
                    if (confirm(`Import ${validatedRows.length} rows & set earnings to ${formatCurrency(importedEarnings)}? Replaces current data.`)) {
                        appData.tableRows = validatedRows;
                        appData.earnings = importedEarnings;
                        earningsInput.value = importedEarnings > 0 ? importedEarnings : '';
                        reloadTableFromData();
                        alert('JSON imported!');
                    }
                } else { alert('No valid data found in JSON.'); }

            } catch (error) {
                console.error("Error processing JSON:", error); alert(`Error processing JSON: ${error.message}`);
            } finally { event.target.value = null; }
        };
        reader.readAsText(file);
    }

    function downloadFile(content, fileName, contentType) {
        const a = document.createElement("a");
        const file = new Blob([content], { type: contentType });
        a.href = URL.createObjectURL(file);
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(a.href);
    }

    function generatePDFReport() {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        const summary = updateSummary();
        const tableData = appData.tableRows;

        doc.setFontSize(18); doc.text("Monthly Budget Report", 14, 22);
        doc.setFontSize(11); doc.setTextColor(100);
        doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 30);

        doc.setFontSize(12); doc.setTextColor(0); doc.text("Summary:", 14, 45);
        doc.autoTable({
            startY: 50, head: [['', 'Amount']],
            body: [
                ['Income', formatCurrency(summary.earnings)],
                ['Budgeted', formatCurrency(summary.totalBudget)],
                ['Spent', formatCurrency(summary.totalSpent)],
                ['Saved', formatCurrency(summary.totalSaved)],
            ],
            theme: 'grid', headStyles: { fillColor: [79, 70, 229] }, styles: { fontSize: 10 }, margin: { left: 14, right: 14 }
        });

        const tableStartY = doc.autoTable.previous.finalY + 15;
        doc.setFontSize(12); doc.text("Expense Details:", 14, tableStartY);
        doc.autoTable({
            startY: tableStartY + 5,
            head: [['Category', 'Budget', 'Spent', 'Remaining', '% Spent', 'Due']],
            body: tableData.map(row => {
                const budget = parseFloat(row.budget) || 0; const spent = parseFloat(row.spent) || 0;
                const remaining = budget - spent; const perc = budget > 0 ? `${((spent / budget) * 100).toFixed(0)}%` : '0%';
                return [row.category||'-', formatCurrency(budget), formatCurrency(spent), formatCurrency(remaining), perc, row.dueDate||'-'];
            }),
            theme: 'striped', headStyles: { fillColor: [79, 70, 229] }, styles: { fontSize: 9 }, margin: { left: 14, right: 14 }
        });

        doc.save(`PennyPincher_Report_${new Date().toISOString().split('T')[0]}.pdf`);
    }

    // === 7. HELPER FUNCTIONS ===

    function formatCurrency(number) {
        const num = Number(number);
        if (isNaN(num)) return '$0.00';
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(num);
    }

    function parseCurrency(currencyString) {
        if (typeof currencyString !== 'string') return 0;
        const cleanedString = currencyString.replace(/[$,()\s]/g, '');
        return parseFloat(cleanedString) || 0;
    }

    function getDaysDiff(dueDateString) {
        if (!dueDateString) return null;
        try {
            const today = new Date(); today.setHours(0, 0, 0, 0);
            const parts = dueDateString.split('-'); if (parts.length !== 3) return null;
            const dueDate = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
            if (isNaN(dueDate.getTime())) return null;
            dueDate.setUTCHours(0, 0, 0, 0);
            const diffTime = dueDate.getTime() - today.getTime();
            return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        } catch (e) { console.error("Date parse error:", e); return null; }
    }

    function calculateDaysUntil(dueDateString) {
        const diffDays = getDaysDiff(dueDateString);
        if (diffDays === null) return '-';
        if (diffDays < 0) return 'Overdue';
        if (diffDays === 0) return 'Today';
        if (diffDays === 1) return '1 day';
        return `${diffDays} days`;
    }

    function generateColors(numColors) {
        const baseColors = ['#6366F1', '#EF4444', '#10B981', '#F59E0B', '#3B82F6', '#EC4899', '#8B5CF6', '#14B8A6'];
        const colors = []; for (let i = 0; i < numColors; i++) { colors.push(baseColors[i % baseColors.length]); } return colors;
    }

    function updateDarkModeIcons() {
        if (appData.darkMode) { lightIcon.classList.add('hidden'); darkIcon.classList.remove('hidden'); }
        else { lightIcon.classList.remove('hidden'); darkIcon.classList.add('hidden'); }
        feather.replace();
    }

    function initializeDarkMode() {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        appData.darkMode = localStorage.getItem('darkMode') === 'true' || (localStorage.getItem('darkMode') === null && prefersDark);
        document.documentElement.classList.toggle('dark', appData.darkMode);
        updateDarkModeIcons();
    }

    function showNotification(title, body) {
        if (!("Notification" in window)) { console.log("Notifications not supported."); }
        else if (Notification.permission === "granted") { new Notification(title, { body: body, icon: '/icons/icon-192x192.png' }); }
        else if (Notification.permission !== "denied") {
            Notification.requestPermission().then(p => { if (p === "granted") { new Notification(title, { body: body, icon: '/icons/icon-192x192.png' }); } });
        }
    }

    function startCountdownTimer() {
        if (countdownInterval) clearInterval(countdownInterval);
        updateCountdownTimer();
        countdownInterval = setInterval(updateCountdownTimer, 1000);
    }

    function updateCountdownTimer() {
        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth();

        const firstDayOfNextMonth = new Date(currentYear, currentMonth + 1, 1);
        firstDayOfNextMonth.setHours(0, 0, 0, 0);

        const timeRemaining = firstDayOfNextMonth.getTime() - now.getTime();

        if (timeRemaining <= 0) {
            countdownTimerEl.textContent = "00d:00h:00m:00s";
            motivationalMessageEl.textContent = "New month begins!";
            return;
        }

        const totalSeconds = Math.floor(timeRemaining / 1000);
        const days = Math.floor(totalSeconds / (3600 * 24));
        const hours = Math.floor((totalSeconds % (3600 * 24)) / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        const formattedTime =
            `${days.toString().padStart(2, '0')}d : ` +
            `${hours.toString().padStart(2, '0')}h : ` +
            `${minutes.toString().padStart(2, '0')}m : ` +
            `${seconds.toString().padStart(2, '0')}s`;

        countdownTimerEl.textContent = formattedTime;

        const totalDaysRemaining = days + (hours / 24) + (minutes / (24 * 60)) + (seconds / (24* 3600));

        if (totalDaysRemaining < 6) {
            motivationalMessageEl.textContent = "Almost there — finish strong!";
        } else if (totalDaysRemaining < 15) {
            motivationalMessageEl.textContent = "Keep it up! New month soon.";
        } else if (totalDaysRemaining < 20) {
            motivationalMessageEl.textContent = "Doing great — stay consistent!";
        } else if (totalDaysRemaining < 25) {
            motivationalMessageEl.textContent = "Good progress — keep saving!";
        } else {
            motivationalMessageEl.textContent = "Plenty of time to hit your goals!";
        }
    }

});