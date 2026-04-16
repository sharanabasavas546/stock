let chartInstance = null;
const BACKEND_URL = "http://localhost:5000";

// Global state for investment calculations
let currentLatestClose = 0;
let currentProjectedPrice = 0;


document.addEventListener('DOMContentLoaded', () => {
    // Set default dates
    const today = new Date();
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(today.getFullYear() - 1);
    
    document.getElementById('end_date').valueAsDate = today;
    document.getElementById('start_date').valueAsDate = oneYearAgo;

    // Initialize an empty chart
    initChart([], [], []);
});

const predictBtn = document.getElementById('predictBtn');
const graphBtn = document.getElementById('graphBtn');
const statusMsg = document.getElementById('statusMessage');

async function fetchPredictionData() {
    const ticker = document.getElementById('ticker').value.trim();
    const startDate = document.getElementById('start_date').value;
    const endDate = document.getElementById('end_date').value;

    if (!ticker) {
        showStatus('Please enter a valid stock ticker.', 'error-text');
        return null;
    }

    setLoadingState(true);
    showStatus('Processing...', 'text-muted');

    try {
        const response = await fetch(`${BACKEND_URL}/predict`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                ticker: ticker,
                start_date: startDate,
                end_date: endDate
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Server error occurred');
        }

        showStatus('Prediction generation successful!', 'success-text');
        return data;

    } catch (error) {
        showStatus(`Error: ${error.message}`, 'error-text');
        console.error("API Error:", error);
        return null;
    } finally {
        setLoadingState(false);
    }
}

function updateDashboard(data) {
    if (!data) return;

    // Update Cards
    const valElement = document.getElementById('predictedPrice');
    valElement.textContent = `$${data.next_prediction.toFixed(2)}`;
    
    // Add brief animation class
    valElement.classList.remove('pulse');
    void valElement.offsetWidth; // trigger reflow
    valElement.classList.add('pulse');

    document.getElementById('predictionDate').textContent = "Next Trading Day";
    document.getElementById('r2Score').textContent = `${data.accuracy_r2}%`;
    document.getElementById('rmseError').textContent = data.accuracy_rmse;

    // Update global state for investment calculator
    if (data.actual_prices && data.actual_prices.length > 0) {
        currentLatestClose = data.actual_prices[data.actual_prices.length - 1];
        currentProjectedPrice = data.next_prediction;
        
        // Auto-calculate if user already entered an amount
        calculateInvestment();
    }

    // Update Chart
    initChart(data.dates, data.actual_prices, data.predicted_prices);
}

// Map both buttons to do the same thing for better user experience but fulfilling prompt constraints
const handleAction = async () => {
    const data = await fetchPredictionData();
    updateDashboard(data);
};

predictBtn.addEventListener('click', handleAction);
graphBtn.addEventListener('click', handleAction);

// Investment Calculator Logic
const investBtn = document.getElementById('investBtn');
const investAmountInput = document.getElementById('investAmount');

function calculateInvestment() {
    const amountStr = investAmountInput.value;
    const investResultsCard = document.getElementById('investResults');
    
    if (!amountStr || amountStr <= 0 || currentLatestClose <= 0) {
        investResultsCard.style.display = 'none';
        return;
    }
    
    const amount = parseFloat(amountStr);
    const sharesNum = amount / currentLatestClose;
    const projectedVal = sharesNum * currentProjectedPrice;
    const projectedProfit = projectedVal - amount;
    
    document.getElementById('sharesAcquired').textContent = sharesNum.toFixed(4);
    document.getElementById('projectedValue').textContent = `$${projectedVal.toFixed(2)}`;
    
    const profitEl = document.getElementById('projectedProfit');
    const profitText = `$${projectedProfit.toFixed(2)}`;
    profitEl.textContent = projectedProfit >= 0 ? `+${profitText}` : profitText;
    
    // Dynamically color the profit green or red
    profitEl.style.color = projectedProfit >= 0 ? '#10b981' : '#ef4444';
    
    investResultsCard.style.display = 'grid';
}

investBtn.addEventListener('click', calculateInvestment);
investAmountInput.addEventListener('keyup', (e) => {
    if (e.key === 'Enter') calculateInvestment();
});

function showStatus(msg, className) {
    statusMsg.textContent = msg;
    statusMsg.className = `status-msg ${className}`;
}

function setLoadingState(isLoading) {
    const buttons = [predictBtn, graphBtn];
    buttons.forEach(btn => {
        btn.disabled = isLoading;
        btn.style.opacity = isLoading ? '0.5' : '1';
    });
}

function initChart(labels, actualPrices, predictedPrices) {
    const ctx = document.getElementById('predictionChart').getContext('2d');
    
    if (chartInstance) {
        chartInstance.destroy();
    }

    // Chart.js global defaults for style
    Chart.defaults.color = '#94a3b8';
    Chart.defaults.font.family = "'Outfit', sans-serif";

    chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Actual Close Price',
                    data: actualPrices,
                    borderColor: 'rgba(148, 163, 184, 0.4)',
                    backgroundColor: 'transparent',
                    borderWidth: 2,
                    pointRadius: 0,
                    pointHoverRadius: 4,
                    tension: 0.1
                },
                {
                    label: 'Predicted Price Trend',
                    data: predictedPrices,
                    borderColor: '#ec4899', // Premium pink highlight
                    backgroundColor: 'rgba(236, 72, 153, 0.1)',
                    borderWidth: 2,
                    pointRadius: 0,
                    pointHoverRadius: 4,
                    tension: 0.3,
                    borderDash: [5, 5] // Dashed line for predicted values
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            plugins: {
                legend: {
                    display: false // We built our own custom HTML legend
                },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    titleColor: '#fff',
                    bodyColor: '#e2e8f0',
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderWidth: 1,
                    padding: 10
                }
            },
            scales: {
                x: {
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)',
                        drawBorder: false,
                    },
                    ticks: {
                        maxTicksLimit: 10
                    }
                },
                y: {
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)',
                        drawBorder: false,
                    },
                    ticks: {
                        callback: function(value) {
                            return '$' + value;
                        }
                    }
                }
            }
        }
    });
}
