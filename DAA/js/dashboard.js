// =============================================
// FLASH — ANALYTICS DASHBOARD
// Real-time stats, height comparison chart
// =============================================

class Dashboard {
    constructor() {
        this.heightChart = null;
        this.heightData = { avl: [], bst: [], labels: [] };
        this.timeStep = 0;
    }

    updateStats(data) {
        this._setText('stat-trades', data.totalTrades || 0);
        this._setText('stat-buy-orders', data.buyOrders || 0);
        this._setText('stat-sell-orders', data.sellOrders || 0);
        this._setText('stat-best-bid', data.bestBid ? `₹${data.bestBid}` : '—');
        this._setText('stat-best-ask', data.bestAsk ? `₹${data.bestAsk}` : '—');
        this._setText('stat-avl-height', data.avlHeight || 0);
        this._setText('stat-bst-height', data.bstHeight || 0);
        this._setText('stat-rotations', data.rotations || 0);
        this._setText('stat-avl-nodes', data.avlNodes || 0);
        this._setText('stat-spread', data.spread ? `₹${data.spread}` : '—');

        // Update last rotation
        const rotEl = document.getElementById('stat-last-rotation');
        if (rotEl && data.lastRotation) {
            rotEl.textContent = data.lastRotation;
        }
    }

    recordHeightData(avlH, bstH) {
        this.timeStep++;
        this.heightData.avl.push(avlH);
        this.heightData.bst.push(bstH);
        this.heightData.labels.push(this.timeStep);

        // Keep last 80 data points
        if (this.heightData.avl.length > 80) {
            this.heightData.avl.shift();
            this.heightData.bst.shift();
            this.heightData.labels.shift();
        }

        this.drawHeightChart();
    }

    drawHeightChart() {
        const canvas = document.getElementById('height-chart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const rect = canvas.parentElement.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        canvas.style.width = rect.width + 'px';
        canvas.style.height = rect.height + 'px';
        ctx.scale(dpr, dpr);

        const w = rect.width;
        const h = rect.height;
        const padding = { top: 30, right: 20, bottom: 30, left: 45 };
        const chartW = w - padding.left - padding.right;
        const chartH = h - padding.top - padding.bottom;

        // Clear
        ctx.clearRect(0, 0, w, h);

        if (this.heightData.avl.length < 2) return;

        const allValues = [...this.heightData.avl, ...this.heightData.bst];
        const maxVal = Math.max(...allValues, 5);

        // Grid lines
        ctx.strokeStyle = '#1a1a2e';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
            const y = padding.top + (chartH / 4) * i;
            ctx.beginPath();
            ctx.moveTo(padding.left, y);
            ctx.lineTo(w - padding.right, y);
            ctx.stroke();

            ctx.fillStyle = '#555';
            ctx.font = '10px monospace';
            ctx.textAlign = 'right';
            ctx.fillText(Math.round(maxVal - (maxVal / 4) * i), padding.left - 8, y + 4);
        }

        // Title
        ctx.fillStyle = '#888';
        ctx.font = '11px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('AVL vs BST Height Over Time', w / 2, 16);

        // Draw AVL line
        this._drawLine(ctx, this.heightData.avl, maxVal, chartW, chartH, padding, '#00ff88', 'AVL');

        // Draw BST line
        this._drawLine(ctx, this.heightData.bst, maxVal, chartW, chartH, padding, '#ff4444', 'BST');

        // Legend
        ctx.font = '10px "Segoe UI", sans-serif';
        ctx.fillStyle = '#00ff88';
        ctx.fillText('● AVL', w - 80, 16);
        ctx.fillStyle = '#ff4444';
        ctx.fillText('● BST', w - 30, 16);
    }

    _drawLine(ctx, data, maxVal, chartW, chartH, padding, color, label) {
        if (data.length < 2) return;

        const stepX = chartW / (data.length - 1);

        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.shadowColor = color;
        ctx.shadowBlur = 6;

        for (let i = 0; i < data.length; i++) {
            const x = padding.left + i * stepX;
            const y = padding.top + chartH - (data[i] / maxVal) * chartH;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;

        // End dot
        const lastIdx = data.length - 1;
        const lx = padding.left + lastIdx * stepX;
        const ly = padding.top + chartH - (data[lastIdx] / maxVal) * chartH;
        ctx.beginPath();
        ctx.arc(lx, ly, 3, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
    }

    _setText(id, value) {
        const el = document.getElementById(id);
        if (el) el.textContent = value;
    }

    reset() {
        this.heightData = { avl: [], bst: [], labels: [] };
        this.timeStep = 0;
    }
}
