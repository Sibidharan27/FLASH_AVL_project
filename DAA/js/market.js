// =============================================
// FLASH — MARKET VISUALIZATION
// Candlestick chart + price ticker
// =============================================

class MarketChart {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
        this.candles = [];
        this.currentCandle = null;
        this.candleInterval = 5000; // 5 second candles
        this.maxCandles = 40;
        this.tickerOffset = 0;
    }

    addTrade(price) {
        const now = Date.now();

        if (!this.currentCandle || (now - this.currentCandle.time) > this.candleInterval) {
            // Close current candle and start new one
            if (this.currentCandle) {
                this.candles.push({ ...this.currentCandle });
                if (this.candles.length > this.maxCandles) {
                    this.candles.shift();
                }
            }
            this.currentCandle = {
                open: price,
                high: price,
                low: price,
                close: price,
                volume: 1,
                time: now
            };
        } else {
            this.currentCandle.high = Math.max(this.currentCandle.high, price);
            this.currentCandle.low = Math.min(this.currentCandle.low, price);
            this.currentCandle.close = price;
            this.currentCandle.volume++;
        }

        this.draw();
    }

    draw() {
        if (!this.ctx) return;

        const canvas = this.canvas;
        const ctx = this.ctx;
        const rect = canvas.parentElement.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        canvas.style.width = rect.width + 'px';
        canvas.style.height = rect.height + 'px';
        ctx.scale(dpr, dpr);

        const w = rect.width;
        const h = rect.height;
        const padding = { top: 30, right: 15, bottom: 25, left: 45 };
        const chartW = w - padding.left - padding.right;
        const chartH = h - padding.top - padding.bottom;

        ctx.clearRect(0, 0, w, h);

        const allCandles = [...this.candles];
        if (this.currentCandle) allCandles.push(this.currentCandle);

        if (allCandles.length === 0) {
            ctx.fillStyle = '#555';
            ctx.font = '13px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('Waiting for trades...', w / 2, h / 2);
            ctx.fillStyle = '#333';
            ctx.font = '11px "Segoe UI", sans-serif';
            ctx.fillText('Execute trades to see price movement', w / 2, h / 2 + 22);
            return;
        }

        // Title
        ctx.fillStyle = '#888';
        ctx.font = '11px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Price Movement (Candlestick)', w / 2, 16);

        // Find price range
        let minPrice = Infinity, maxPrice = -Infinity;
        allCandles.forEach(c => {
            minPrice = Math.min(minPrice, c.low);
            maxPrice = Math.max(maxPrice, c.high);
        });

        const priceRange = maxPrice - minPrice || 10;
        minPrice -= priceRange * 0.1;
        maxPrice += priceRange * 0.1;
        const range = maxPrice - minPrice;

        // Grid
        ctx.strokeStyle = '#1a1a2e';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
            const y = padding.top + (chartH / 4) * i;
            ctx.beginPath();
            ctx.moveTo(padding.left, y);
            ctx.lineTo(w - padding.right, y);
            ctx.stroke();

            const price = maxPrice - (range / 4) * i;
            ctx.fillStyle = '#555';
            ctx.font = '9px monospace';
            ctx.textAlign = 'right';
            ctx.fillText(`₹${Math.round(price)}`, padding.left - 6, y + 3);
        }

        // Draw candles
        const candleWidth = Math.max(4, Math.min(16, chartW / allCandles.length - 2));
        const totalWidth = allCandles.length * (candleWidth + 2);
        const startX = padding.left + Math.max(0, chartW - totalWidth);

        allCandles.forEach((candle, i) => {
            const x = startX + i * (candleWidth + 2) + candleWidth / 2;
            const isGreen = candle.close >= candle.open;
            const color = isGreen ? '#00ff88' : '#ff4444';

            // Wick
            const highY = padding.top + chartH - ((candle.high - minPrice) / range) * chartH;
            const lowY = padding.top + chartH - ((candle.low - minPrice) / range) * chartH;
            ctx.beginPath();
            ctx.moveTo(x, highY);
            ctx.lineTo(x, lowY);
            ctx.strokeStyle = color;
            ctx.lineWidth = 1;
            ctx.stroke();

            // Body
            const openY = padding.top + chartH - ((candle.open - minPrice) / range) * chartH;
            const closeY = padding.top + chartH - ((candle.close - minPrice) / range) * chartH;
            const bodyTop = Math.min(openY, closeY);
            const bodyHeight = Math.max(Math.abs(closeY - openY), 1);

            ctx.fillStyle = color;
            ctx.globalAlpha = 0.85;
            ctx.fillRect(x - candleWidth / 2, bodyTop, candleWidth, bodyHeight);
            ctx.globalAlpha = 1;

            // Candle glow for latest
            if (i === allCandles.length - 1) {
                ctx.save();
                ctx.shadowColor = color;
                ctx.shadowBlur = 8;
                ctx.strokeStyle = color;
                ctx.lineWidth = 1;
                ctx.strokeRect(x - candleWidth / 2, bodyTop, candleWidth, bodyHeight);
                ctx.restore();
            }
        });

        // Current price line
        if (this.currentCandle) {
            const priceY = padding.top + chartH - ((this.currentCandle.close - minPrice) / range) * chartH;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(padding.left, priceY);
            ctx.lineTo(w - padding.right, priceY);
            ctx.strokeStyle = '#00d4ff44';
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.setLineDash([]);

            // Price label
            ctx.fillStyle = '#00d4ff';
            ctx.font = 'bold 10px monospace';
            ctx.textAlign = 'right';
            ctx.fillText(`₹${Math.round(this.currentCandle.close)}`, w - padding.right + 2, priceY - 4);
        }
    }

    reset() {
        this.candles = [];
        this.currentCandle = null;
        if (this.ctx) {
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        }
    }
}
