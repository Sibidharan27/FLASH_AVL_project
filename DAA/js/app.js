// =============================================
// FLASH — MAIN APPLICATION CONTROLLER
// Wires all modules together
// =============================================

class FlashApp {
    constructor() {
        // Core data structures
        this.buyBook = new BuyOrderBook();
        this.sellBook = new SellOrderBook();
        this.matchingEngine = new MatchingEngine(this.buyBook, this.sellBook);
        this.bstTree = new BSTTree();
        this.crashSimulator = new FlashCrashSimulator();
        this.dashboard = new Dashboard();
        this.marketChart = null;

        // Visualization AVL tree (combined view for orders)
        this.vizTree = new AVLTree('VizTree');

        // Visualizers
        this.avlVisualizer = null;
        this.bstVisualizer = null;

        // State
        this.orderLog = [];
        this.tickerText = '';
        this.tickerOffset = 0;
        this.animFrameId = null;

        // Init
        this.init();
    }

    init() {
        // Visualizers
        this.avlVisualizer = new TreeVisualizer('avl-canvas', {
            nodeColor: '#00ff88',
            nodeStroke: '#00ff88',
            showBalanceFactor: true,
            isAVL: true
        });

        this.bstVisualizer = new TreeVisualizer('bst-canvas', {
            nodeColor: '#ff4444',
            nodeStroke: '#ff4444',
            showBalanceFactor: false,
            isAVL: false
        });

        this.marketChart = new MarketChart('market-canvas');

        // Matching engine callback
        this.matchingEngine.setOnTrade((trade) => {
            this.onTradeExecuted(trade);
        });

        // Flash Crash callbacks
        this.crashSimulator.setOnStep((data) => {
            this.onCrashStep(data);
        });

        this.crashSimulator.setOnComplete((data) => {
            this.onCrashComplete(data);
        });

        // Bind UI events
        this.bindEvents();

        // Start render loop
        this.startRenderLoop();

        // Initial UI update
        this.updateAllUI();

        // Set initial ticker
        this.updateTicker('FLASH TRADING ENGINE v2.0 | MARKET STATUS: OPEN | AVL-POWERED ORDER MATCHING | O(log n) GUARANTEED');

        console.log('⚡ FLASH Trading Engine initialized');
    }

    bindEvents() {
        // Buy button
        document.getElementById('btn-buy').addEventListener('click', () => {
            this.placeOrder('BUY');
        });

        // Sell button
        document.getElementById('btn-sell').addEventListener('click', () => {
            this.placeOrder('SELL');
        });

        // Flash crash button
        document.getElementById('btn-crash').addEventListener('click', () => {
            this.startFlashCrash();
        });

        // Match orders button
        document.getElementById('btn-match').addEventListener('click', () => {
            this.runMatchingEngine();
        });

        // Reset button
        document.getElementById('btn-reset').addEventListener('click', () => {
            this.resetAll();
        });

        // Speed buttons
        document.querySelectorAll('.speed-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.speed-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.crashSimulator.setSpeed(parseFloat(e.target.dataset.speed));
            });
        });

        // Enter key on inputs
        ['price-input', 'qty-input'].forEach(id => {
            document.getElementById(id).addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    this.placeOrder('BUY');
                }
            });
        });

        // Auto-demo button
        document.getElementById('btn-demo').addEventListener('click', () => {
            this.runAutoDemo();
        });
    }

    // =========================
    // PLACE ORDER
    // =========================
    placeOrder(type) {
        const priceInput = document.getElementById('price-input');
        const qtyInput = document.getElementById('qty-input');
        const price = parseFloat(priceInput.value);
        const qty = parseInt(qtyInput.value);

        if (isNaN(price) || price <= 0 || isNaN(qty) || qty <= 0) {
            this.showToast('Please enter valid price and quantity', 'error');
            return;
        }

        const order = new Order(price, qty, type);

        if (type === 'BUY') {
            this.buyBook.placeOrder(order);
        } else {
            this.sellBook.placeOrder(order);
        }

        // Also insert into viz tree and BST for comparison
        this.vizTree.insert(order);
        this.bstTree.insert(price);

        // Add to order book display
        this.addOrderToBook(order);

        // Log
        this.orderLog.unshift({
            ...order,
            action: 'PLACED',
            time: new Date().toLocaleTimeString()
        });

        // Clear inputs
        priceInput.value = '';
        qtyInput.value = '';
        priceInput.focus();

        // Update UI
        this.updateAllUI();
        this.dashboard.recordHeightData(this.vizTree.getTreeHeight(), this.bstTree.getHeight());

        // Toast
        const color = type === 'BUY' ? 'buy' : 'sell';
        this.showToast(`${type} order placed: ₹${price} × ${qty} by ${order.traderName}`, color);

        // Auto-match after placing
        this.runMatchingEngine();
    }

    // =========================
    // ADD ORDER TO BOOK DISPLAY
    // =========================
    addOrderToBook(order) {
        const listId = order.type === 'BUY' ? 'buy-orders-list' : 'sell-orders-list';
        const list = document.getElementById(listId);
        if (!list) return;

        const row = document.createElement('div');
        row.className = `order-row order-${order.type.toLowerCase()} order-new`;
        row.dataset.orderId = order.orderId;
        row.innerHTML = `
            <span class="order-price">₹${order.price}</span>
            <span class="order-qty">${order.quantity}</span>
            <span class="order-trader">${order.traderName}</span>
        `;

        list.insertBefore(row, list.firstChild);

        // Remove animation class after a moment
        setTimeout(() => row.classList.remove('order-new'), 500);

        // Keep list size manageable
        while (list.children.length > 30) {
            list.removeChild(list.lastChild);
        }
    }

    // =========================
    // MATCHING ENGINE
    // =========================
    runMatchingEngine() {
        const count = this.matchingEngine.matchOrders();
        if (count > 0) {
            this.updateAllUI();
        }
    }

    onTradeExecuted(trade) {
        // Add to trade history UI
        const tradeList = document.getElementById('trade-history-list');
        if (tradeList) {
            const row = document.createElement('div');
            row.className = 'trade-row trade-new';
            row.innerHTML = `
                <span class="trade-time">${trade.time}</span>
                <span class="trade-price">₹${trade.price}</span>
                <span class="trade-qty">${trade.quantity}</span>
                <span class="trade-parties">${trade.buyer} ↔ ${trade.seller}</span>
            `;
            tradeList.insertBefore(row, tradeList.firstChild);
            setTimeout(() => row.classList.remove('trade-new'), 600);

            while (tradeList.children.length > 50) {
                tradeList.removeChild(tradeList.lastChild);
            }
        }

        // Update market chart
        if (this.marketChart) {
            this.marketChart.addTrade(trade.price);
        }

        // Update ticker
        this.updateTicker(
            `TRADE EXECUTED: ₹${trade.price} × ${trade.quantity} | ${trade.buyer} → ${trade.seller} | ` +
            `Total Trades: ${this.matchingEngine.totalTradesExecuted} | Volume: ₹${Math.round(this.matchingEngine.totalVolumeTraded)}`
        );
    }

    // =========================
    // FLASH CRASH
    // =========================
    startFlashCrash() {
        if (this.crashSimulator.isRunning) {
            this.crashSimulator.stop();
            document.getElementById('btn-crash').textContent = '⚡ FLASH CRASH';
            document.getElementById('btn-crash').classList.remove('active-crash');
            return;
        }

        // Reset viz tree and BST for clean comparison
        this.vizTree.reset();
        this.bstTree.reset();
        this.dashboard.reset();

        const speedBtn = document.querySelector('.speed-btn.active');
        const speed = speedBtn ? parseFloat(speedBtn.dataset.speed) : 1;

        document.getElementById('btn-crash').textContent = '⏹ STOP CRASH';
        document.getElementById('btn-crash').classList.add('active-crash');

        // Show crash overlay
        document.getElementById('crash-overlay').classList.add('visible');

        this.showToast('🚨 FLASH CRASH INITIATED — Massive sell-off simulation!', 'warning');

        this.crashSimulator.start(this.vizTree, this.bstTree, speed);
    }

    onCrashStep(data) {
        // Update progress bar
        const progressBar = document.getElementById('crash-progress-bar');
        if (progressBar) progressBar.style.width = data.progress + '%';

        const progressText = document.getElementById('crash-progress-text');
        if (progressText) {
            progressText.textContent = `Step ${data.step}/${data.total} | ₹${data.price} | AVL H:${data.avlHeight} | BST H:${data.bstHeight} | Rotations: ${data.rotations}`;
        }

        // Record height data
        this.dashboard.recordHeightData(data.avlHeight, data.bstHeight);

        // Update visualizers
        this.updateAllUI();
    }

    onCrashComplete(data) {
        document.getElementById('btn-crash').textContent = '⚡ FLASH CRASH';
        document.getElementById('btn-crash').classList.remove('active-crash');

        // Show results
        const overlay = document.getElementById('crash-overlay');
        const results = document.getElementById('crash-results');
        if (results) {
            results.innerHTML = `
                <div class="crash-result-card">
                    <h3>🚨 FLASH CRASH COMPLETE</h3>
                    <div class="crash-stats">
                        <div class="crash-stat">
                            <span class="crash-stat-label">Insertions</span>
                            <span class="crash-stat-value">${data.steps}</span>
                        </div>
                        <div class="crash-stat avl-stat">
                            <span class="crash-stat-label">AVL Height</span>
                            <span class="crash-stat-value">${data.avlHeight}</span>
                        </div>
                        <div class="crash-stat bst-stat">
                            <span class="crash-stat-label">BST Height</span>
                            <span class="crash-stat-value">${data.bstHeight}</span>
                        </div>
                        <div class="crash-stat">
                            <span class="crash-stat-label">AVL Rotations</span>
                            <span class="crash-stat-value">${data.rotations}</span>
                        </div>
                        <div class="crash-stat">
                            <span class="crash-stat-label">AVL Complexity</span>
                            <span class="crash-stat-value avl-value">O(log n) = O(${Math.ceil(Math.log2(data.steps + 1))})</span>
                        </div>
                        <div class="crash-stat">
                            <span class="crash-stat-label">BST Complexity</span>
                            <span class="crash-stat-value bst-value">O(n) = O(${data.bstHeight})</span>
                        </div>
                    </div>
                    <p class="crash-conclusion">
                        AVL Tree maintained height <strong>${data.avlHeight}</strong> while BST degenerated to <strong>${data.bstHeight}</strong>.
                        <br>AVL is <strong>${Math.round(data.bstHeight / data.avlHeight)}×</strong> more efficient!
                    </p>
                    <button class="btn btn-primary" onclick="document.getElementById('crash-overlay').classList.remove('visible')">CLOSE</button>
                </div>
            `;
            results.style.display = 'block';
        }

        this.showToast(`✅ Crash complete! AVL: ${data.avlHeight} vs BST: ${data.bstHeight} — AVL wins!`, 'success');
    }

    // =========================
    // AUTO DEMO
    // =========================
    runAutoDemo() {
        const prices = [500, 480, 520, 510, 490, 530, 470, 540, 460, 550, 505, 495, 515, 485, 525];
        const types = ['BUY', 'SELL', 'BUY', 'BUY', 'SELL', 'SELL', 'BUY', 'SELL', 'BUY', 'SELL', 'BUY', 'SELL', 'BUY', 'SELL', 'BUY'];
        const quantities = [100, 50, 75, 120, 80, 60, 90, 110, 70, 85, 45, 95, 55, 65, 105];

        let i = 0;
        this.showToast('🎬 Auto-demo started — Placing orders automatically', 'info');

        const interval = setInterval(() => {
            if (i >= prices.length) {
                clearInterval(interval);
                this.showToast('🎬 Auto-demo complete!', 'success');
                return;
            }

            const order = new Order(prices[i], quantities[i], types[i]);

            if (types[i] === 'BUY') {
                this.buyBook.placeOrder(order);
            } else {
                this.sellBook.placeOrder(order);
            }

            this.vizTree.insert(order);
            this.bstTree.insert(prices[i]);
            this.addOrderToBook(order);
            this.dashboard.recordHeightData(this.vizTree.getTreeHeight(), this.bstTree.getHeight());
            this.updateAllUI();

            // Try matching after each order
            this.runMatchingEngine();

            i++;
        }, 400);
    }

    // =========================
    // RESET
    // =========================
    resetAll() {
        this.buyBook.reset();
        this.sellBook.reset();
        this.matchingEngine.reset();
        this.vizTree.reset();
        this.bstTree.reset();
        this.dashboard.reset();
        this.crashSimulator.stop();
        this.orderLog = [];

        if (this.marketChart) this.marketChart.reset();

        // Clear UI lists
        ['buy-orders-list', 'sell-orders-list', 'trade-history-list'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.innerHTML = '';
        });

        // Reset crash overlay
        document.getElementById('crash-overlay').classList.remove('visible');
        document.getElementById('btn-crash').textContent = '⚡ FLASH CRASH';
        document.getElementById('btn-crash').classList.remove('active-crash');
        const progressBar = document.getElementById('crash-progress-bar');
        if (progressBar) progressBar.style.width = '0%';

        globalOrderId = 1;

        this.updateAllUI();
        this.showToast('System reset complete', 'info');
        this.updateTicker('FLASH TRADING ENGINE v2.0 | SYSTEM RESET | MARKET READY');
    }

    // =========================
    // UPDATE ALL UI
    // =========================
    updateAllUI() {
        // Redraw trees
        this.avlVisualizer.drawAVLTree(this.vizTree);
        this.bstVisualizer.drawBSTTree(this.bstTree);

        // Update dashboard stats
        const bestBid = this.buyBook.getBestBid();
        const bestAsk = this.sellBook.getBestAsk();
        const spread = (bestBid && bestAsk) ? Math.abs(bestAsk - bestBid) : null;

        this.dashboard.updateStats({
            totalTrades: this.matchingEngine.totalTradesExecuted,
            buyOrders: this.buyBook.getTotalOrders(),
            sellOrders: this.sellBook.getTotalOrders(),
            bestBid: bestBid,
            bestAsk: bestAsk,
            avlHeight: this.vizTree.getTreeHeight(),
            bstHeight: this.bstTree.getHeight(),
            rotations: this.vizTree.rotationCount,
            avlNodes: this.vizTree.getNodeCount(),
            spread: spread,
            lastRotation: this.vizTree.getLastRotation()
        });
    }

    // =========================
    // RENDER LOOP
    // =========================
    startRenderLoop() {
        const loop = () => {
            // Animate ticker
            this.animateTicker();
            this.animFrameId = requestAnimationFrame(loop);
        };
        loop();
    }

    // =========================
    // TICKER
    // =========================
    updateTicker(text) {
        this.tickerText = text;
        const el = document.getElementById('ticker-text');
        if (el) el.textContent = text;
    }

    animateTicker() {
        const el = document.getElementById('ticker-text');
        if (!el) return;
        this.tickerOffset -= 1.5;
        const textWidth = el.scrollWidth;
        const containerWidth = el.parentElement.offsetWidth;
        if (this.tickerOffset < -textWidth) {
            this.tickerOffset = containerWidth;
        }
        el.style.transform = `translateX(${this.tickerOffset}px)`;
    }

    // =========================
    // TOAST NOTIFICATION
    // =========================
    showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;

        container.appendChild(toast);

        // Animate in
        requestAnimationFrame(() => {
            toast.classList.add('toast-visible');
        });

        // Remove after delay
        setTimeout(() => {
            toast.classList.remove('toast-visible');
            setTimeout(() => toast.remove(), 300);
        }, 3500);
    }
}

// =========================
// BOOTSTRAP
// =========================
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new FlashApp();
});
