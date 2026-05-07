// =============================================
// FLASH — FLASH CRASH SIMULATOR
// Demonstrates AVL vs BST under heavy load
// Sequential sell-off creates worst-case BST
// =============================================

class FlashCrashSimulator {
    constructor() {
        this.isRunning = false;
        this.isPaused = false;
        this.currentStep = 0;
        this.totalSteps = 60;
        this.speed = 1; // multiplier
        this.intervalId = null;
        this.avlHeights = [];
        this.bstHeights = [];
        this.onStepCallback = null;
        this.onCompleteCallback = null;
        this.orderCounter = 5000;
    }

    setOnStep(callback) {
        this.onStepCallback = callback;
    }

    setOnComplete(callback) {
        this.onCompleteCallback = callback;
    }

    start(avlTree, bstTree, speed = 1) {
        if (this.isRunning) return;

        this.isRunning = true;
        this.isPaused = false;
        this.currentStep = 0;
        this.speed = speed;
        this.avlHeights = [];
        this.bstHeights = [];

        // Reset trees for clean comparison
        avlTree.reset();
        bstTree.reset();

        const baseInterval = 120;
        const interval = baseInterval / this.speed;

        this.intervalId = setInterval(() => {
            if (this.isPaused) return;
            if (this.currentStep >= this.totalSteps) {
                this.stop();
                if (this.onCompleteCallback) {
                    this.onCompleteCallback({
                        avlHeight: avlTree.getTreeHeight(),
                        bstHeight: bstTree.getHeight(),
                        rotations: avlTree.rotationCount,
                        steps: this.totalSteps,
                        avlHeights: this.avlHeights,
                        bstHeights: this.bstHeights
                    });
                }
                return;
            }

            // Descending prices simulate a market crash / sell-off
            const price = 1000 - (this.currentStep * 10);

            // Insert into AVL
            const order = new Order(price, 50, 'SELL', 'HFT_ALGO');
            avlTree.insert(order);

            // Insert into BST (same price, but no balancing)
            bstTree.insert(price);

            // Track heights
            this.avlHeights.push(avlTree.getTreeHeight());
            this.bstHeights.push(bstTree.getHeight());

            this.currentStep++;

            if (this.onStepCallback) {
                this.onStepCallback({
                    step: this.currentStep,
                    total: this.totalSteps,
                    price: price,
                    avlHeight: avlTree.getTreeHeight(),
                    bstHeight: bstTree.getHeight(),
                    rotations: avlTree.rotationCount,
                    progress: (this.currentStep / this.totalSteps) * 100
                });
            }
        }, interval);
    }

    pause() {
        this.isPaused = true;
    }

    resume() {
        this.isPaused = false;
    }

    stop() {
        this.isRunning = false;
        this.isPaused = false;
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
    }

    setSpeed(speed) {
        this.speed = speed;
    }

    getProgress() {
        return this.totalSteps > 0 ? (this.currentStep / this.totalSteps) * 100 : 0;
    }
}
