// =============================================
// FLASH — MATCHING ENGINE
// The "brain" of the trading system
// Matches highest buy >= lowest sell
// =============================================

class MatchingEngine {
    constructor(buyBook, sellBook) {
        this.buyBook = buyBook;
        this.sellBook = sellBook;
        this.tradeHistory = [];
        this.totalTradesExecuted = 0;
        this.totalVolumeTraded = 0;
        this.onTradeCallback = null;
    }

    setOnTrade(callback) {
        this.onTradeCallback = callback;
    }

    matchOrders() {
        let matchedCount = 0;

        while (true) {
            const highestBuy = this.buyBook.tree.getHighestPriceNode();
            const lowestSell = this.sellBook.tree.getLowestPriceNode();

            // No orders on either side
            if (!highestBuy || !lowestSell) break;

            // Clean empty order lists
            if (highestBuy.orders.length === 0) {
                this.buyBook.tree.removeEmptyPriceLevel(highestBuy.price);
                continue;
            }
            if (lowestSell.orders.length === 0) {
                this.sellBook.tree.removeEmptyPriceLevel(lowestSell.price);
                continue;
            }

            const buyOrder = highestBuy.orders[0];
            const sellOrder = lowestSell.orders[0];

            // Match condition: Buy Price >= Sell Price
            if (buyOrder.price >= sellOrder.price) {
                const tradedQty = Math.min(buyOrder.quantity, sellOrder.quantity);
                const tradePrice = sellOrder.price;

                const trade = {
                    id: this.totalTradesExecuted + 1,
                    buyer: buyOrder.traderName,
                    seller: sellOrder.traderName,
                    price: tradePrice,
                    quantity: tradedQty,
                    buyPrice: buyOrder.price,
                    sellPrice: sellOrder.price,
                    timestamp: Date.now(),
                    time: new Date().toLocaleTimeString()
                };

                this.tradeHistory.unshift(trade);
                this.totalTradesExecuted++;
                this.totalVolumeTraded += tradedQty * tradePrice;
                matchedCount++;

                // Update quantities
                buyOrder.quantity -= tradedQty;
                sellOrder.quantity -= tradedQty;

                // Remove completed buy order
                if (buyOrder.quantity === 0) {
                    buyOrder.status = 'FILLED';
                    highestBuy.orders.shift();
                    if (highestBuy.orders.length === 0) {
                        this.buyBook.tree.removeEmptyPriceLevel(highestBuy.price);
                    }
                } else {
                    buyOrder.status = 'PARTIAL';
                }

                // Remove completed sell order
                if (sellOrder.quantity === 0) {
                    sellOrder.status = 'FILLED';
                    lowestSell.orders.shift();
                    if (lowestSell.orders.length === 0) {
                        this.sellBook.tree.removeEmptyPriceLevel(lowestSell.price);
                    }
                } else {
                    sellOrder.status = 'PARTIAL';
                }

                if (this.onTradeCallback) {
                    this.onTradeCallback(trade);
                }
            } else {
                // No matching prices
                break;
            }
        }

        return matchedCount;
    }

    getLastTradePrice() {
        return this.tradeHistory.length > 0 ? this.tradeHistory[0].price : null;
    }

    getRecentTrades(count = 20) {
        return this.tradeHistory.slice(0, count);
    }

    reset() {
        this.tradeHistory = [];
        this.totalTradesExecuted = 0;
        this.totalVolumeTraded = 0;
    }
}
