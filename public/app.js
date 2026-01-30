const symbols = [
    "RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "INFY.NS", "ICICIBANK.NS",
    "HINDUNILVR.NS", "ITC.NS", "SBIN.NS", "BHARTIARTL.NS", "KOTAKBANK.NS",
    "LT.NS", "AXISBANK.NS", "TATAMOTORS.NS", "MARUTI.NS", "ULTRACEMCO.NS",
    "ASIANPAINT.NS", "SUNPHARMA.NS", "TITAN.NS", "BAJFINANCE.NS", "HCLTECH.NS"
];

document.getElementById('scanBtn').addEventListener('click', startScan);

async function startScan() {
    const btn = document.getElementById('scanBtn');
    const status = document.getElementById('status');
    const tbody = document.getElementById('resultsBody');

    btn.disabled = true;
    tbody.innerHTML = '';
    status.textContent = 'Scanning...';

    for (const symbol of symbols) {
        status.textContent = `Scanning ${symbol}...`;
        try {
            const result = await processSymbol(symbol);
            addResultRow(result);
        } catch (e) {
            console.error(e);
            addResultRow({ symbol, signal: 'ERROR', entry: '-', stopLoss: '-' });
        }
    }

    status.textContent = 'Scan Complete';
    btn.disabled = false;
}

async function processSymbol(symbol) {
    const response = await fetch(`/api/${symbol}`);
    const data = await response.json();

    if (!data.chart || !data.chart.result || data.chart.result.length === 0) {
        return { symbol, signal: 'ERROR', entry: '-', stopLoss: '-' };
    }

    const result = data.chart.result[0];
    const quotes = result.indicators.quote[0];
    const closes = quotes.close;

    const cleanData = [];
    for(let i=0; i<closes.length; i++) {
        if (closes[i] !== null && closes[i] !== undefined) {
            cleanData.push(closes[i]);
        }
    }

    if (cleanData.length < 22) {
         return { symbol, signal: 'WAIT', entry: '-', stopLoss: '-' };
    }

    const ema9 = calculateEMA(cleanData, 9);
    const ema21 = calculateEMA(cleanData, 21);

    const lastIdx = cleanData.length - 1;
    const prevIdx = lastIdx - 1;

    const currClose = cleanData[lastIdx];
    const prevClose = cleanData[prevIdx];

    const currEMA9 = ema9[lastIdx];
    const prevEMA9 = ema9[prevIdx];

    const currEMA21 = ema21[lastIdx];

    let signal = 'WAIT';

    // Logic
    // BUY: EMA 9 > EMA 21, Prev Close <= Prev EMA 9, Curr Close > Curr EMA 9
    if (currEMA9 > currEMA21) {
        if (prevClose <= prevEMA9 && currClose > currEMA9) {
            signal = 'BUY';
        }
    }
    // SELL: EMA 9 < EMA 21, Prev Close >= Prev EMA 9, Curr Close < Curr EMA 9
    else if (currEMA9 < currEMA21) {
        if (prevClose >= prevEMA9 && currClose < currEMA9) {
            signal = 'SELL';
        }
    }

    let entry = '-';
    let stopLoss = '-';

    if (signal === 'BUY') {
        entry = currClose.toFixed(2);
        stopLoss = currEMA21.toFixed(2);
    } else if (signal === 'SELL') {
        entry = currClose.toFixed(2);
        stopLoss = currEMA21.toFixed(2);
    }

    return { symbol, signal, entry, stopLoss };
}

function calculateEMA(prices, period) {
    const k = 2 / (period + 1);
    let emaArray = [];

    let sum = 0;
    for (let i = 0; i < period; i++) {
        sum += prices[i];
    }
    let ema = sum / period;

    for (let i = 0; i < period - 1; i++) {
        emaArray.push(null);
    }
    emaArray.push(ema);

    for (let i = period; i < prices.length; i++) {
        ema = (prices[i] * k) + (ema * (1 - k));
        emaArray.push(ema);
    }
    return emaArray;
}

function addResultRow(result) {
    const tbody = document.getElementById('resultsBody');
    const tr = document.createElement('tr');

    let signalClass = '';
    if (result.signal === 'BUY') signalClass = 'buy';
    else if (result.signal === 'SELL') signalClass = 'sell';
    else signalClass = 'wait';

    tr.innerHTML = `
        <td>${result.symbol}</td>
        <td class="${signalClass}">${result.signal}</td>
        <td>${result.entry}</td>
        <td>${result.stopLoss}</td>
    `;
    tbody.appendChild(tr);
}
