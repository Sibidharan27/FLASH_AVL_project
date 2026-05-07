// =============================================
// FLASH — ORDER SYSTEM
// Order model + Buy/Sell Order Books
// =============================================

const TRADER_NAMES = [
    'AlphaBot', 'MomentumAI', 'QuantEdge', 'TurboTrader', 'VortexHFT',
    'NeonCapital', 'SwiftAlgo', 'PulseTrader', 'NovaFund', 'ZenithAI',
    'ArcTrader', 'BlitzBot', 'CyberFund', 'DeltaFlow', 'EchoTrade',
    'FluxCapital', 'GammaBot', 'HyperEdge', 'IonTrader', 'JetStream'
];

let globalOrderId = 1;

class Order {
    constructor(price, quantity, type, traderName = null) {
        this.orderId = globalOrderId++;
        this.traderName = traderName || TRADER_NAMES[Math.floor(Math.random() * TRADER_NAMES.length)];
        this.price = price;
        this.quantity = quantity;
        this.type = type; // 'BUY' or 'SELL'
        this.timestamp = Date.now();
        this.status = 'ACTIVE'; // ACTIVE, FILLED, PARTIAL, CANCELLED
    }

    toString() {
        return `[${this.type}] ${this.traderName} | ₹${this.price} | Qty: ${this.quantity}`;
    }
}

class BuyOrderBook {
    constructor() {
        this.tree = new AVLTree('BuyBook');
    }

    placeOrder(order) {
        this.tree.insert(order);
    }

    getBestBid() {
        const node = this.tree.getHighestPriceNode();
        return node ? node.price : null;
    }

    getTotalOrders() {
        return this.tree.getTotalOrders();
    }

    reset() {
        this.tree.reset();
    }
}

class SellOrderBook {
    constructor() {
        this.tree = new AVLTree('SellBook');
    }

    placeOrder(order) {
        this.tree.insert(order);
    }

    getBestAsk() {
        const node = this.tree.getLowestPriceNode();
        return node ? node.price : null;
    }

    getTotalOrders() {
        return this.tree.getTotalOrders();
    }

    reset() {
        this.tree.reset();
    }
}
