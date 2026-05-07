// =============================================
// FLASH — AVL TREE ENGINE
// Core data structure for order management
// Guarantees O(log n) for insert/delete/search
// =============================================

class AVLNode {
    constructor(price, order = null) {
        this.price = price;
        this.height = 1;
        this.orders = order ? [order] : [];
        this.left = null;
        this.right = null;
        // Animation state
        this.x = 0;
        this.y = 0;
        this.targetX = 0;
        this.targetY = 0;
        this.highlight = false;
        this.highlightTime = 0;
    }
}

class AVLTree {
    constructor(name = 'AVL') {
        this.root = null;
        this.rotationCount = 0;
        this.insertionCount = 0;
        this.rotationHistory = [];
        this.lastInsertedPrice = null;
        this.name = name;
    }

    // =========================
    // HEIGHT
    // =========================
    height(node) {
        return node ? node.height : 0;
    }

    // =========================
    // BALANCE FACTOR
    // =========================
    getBalance(node) {
        return node ? this.height(node.left) - this.height(node.right) : 0;
    }

    // =========================
    // RIGHT ROTATION (LL Case)
    // =========================
    rightRotate(y) {
        const x = y.left;
        const t2 = x.right;

        x.right = y;
        y.left = t2;

        y.height = 1 + Math.max(this.height(y.left), this.height(y.right));
        x.height = 1 + Math.max(this.height(x.left), this.height(x.right));

        this.rotationCount++;
        return x;
    }

    // =========================
    // LEFT ROTATION (RR Case)
    // =========================
    leftRotate(x) {
        const y = x.right;
        const t2 = y.left;

        y.left = x;
        x.right = t2;

        x.height = 1 + Math.max(this.height(x.left), this.height(x.right));
        y.height = 1 + Math.max(this.height(y.left), this.height(y.right));

        this.rotationCount++;
        return y;
    }

    // =========================
    // INSERT
    // =========================
    insert(order) {
        this.lastInsertedPrice = order.price;
        this.insertionCount++;
        this.root = this._insertNode(this.root, order);
    }

    _insertNode(node, order) {
        // Normal BST insert
        if (node === null) {
            const newNode = new AVLNode(order.price, order);
            newNode.highlight = true;
            newNode.highlightTime = Date.now();
            return newNode;
        }

        // Same price level — add to orders list
        if (order.price === node.price) {
            node.orders.push(order);
            node.highlight = true;
            node.highlightTime = Date.now();
            return node;
        }

        if (order.price < node.price) {
            node.left = this._insertNode(node.left, order);
        } else {
            node.right = this._insertNode(node.right, order);
        }

        // Update height
        node.height = 1 + Math.max(this.height(node.left), this.height(node.right));

        // Get balance factor
        const balance = this.getBalance(node);

        // LL Case
        if (balance > 1 && order.price < node.left.price) {
            this.rotationHistory.push({
                type: 'LL',
                price: node.price,
                time: Date.now()
            });
            return this.rightRotate(node);
        }

        // RR Case
        if (balance < -1 && order.price > node.right.price) {
            this.rotationHistory.push({
                type: 'RR',
                price: node.price,
                time: Date.now()
            });
            return this.leftRotate(node);
        }

        // LR Case
        if (balance > 1 && order.price > node.left.price) {
            this.rotationHistory.push({
                type: 'LR',
                price: node.price,
                time: Date.now()
            });
            node.left = this.leftRotate(node.left);
            return this.rightRotate(node);
        }

        // RL Case
        if (balance < -1 && order.price < node.right.price) {
            this.rotationHistory.push({
                type: 'RL',
                price: node.price,
                time: Date.now()
            });
            node.right = this.rightRotate(node.right);
            return this.leftRotate(node);
        }

        return node;
    }

    // =========================
    // FIND NODE
    // =========================
    findNode(node, price) {
        if (node === null) return null;
        if (price === node.price) return node;
        if (price < node.price) return this.findNode(node.left, price);
        return this.findNode(node.right, price);
    }

    // =========================
    // GET HIGHEST PRICE NODE
    // =========================
    getHighestPriceNode() {
        if (!this.root) return null;
        let current = this.root;
        while (current.right) current = current.right;
        return current;
    }

    // =========================
    // GET LOWEST PRICE NODE
    // =========================
    getLowestPriceNode() {
        if (!this.root) return null;
        let current = this.root;
        while (current.left) current = current.left;
        return current;
    }

    // =========================
    // REMOVE FIRST ORDER AT PRICE
    // =========================
    removeFirstOrderAtPrice(price) {
        const node = this.findNode(this.root, price);
        if (node && node.orders.length > 0) {
            node.orders.shift();
        }
    }

    // =========================
    // REMOVE EMPTY PRICE LEVEL
    // =========================
    removeEmptyPriceLevel(price) {
        this.root = this._removeEmptyNode(this.root, price);
    }

    _getMinValueNode(node) {
        let current = node;
        while (current.left) current = current.left;
        return current;
    }

    _removeEmptyNode(node, price) {
        if (node === null) return null;

        if (price < node.price) {
            node.left = this._removeEmptyNode(node.left, price);
        } else if (price > node.price) {
            node.right = this._removeEmptyNode(node.right, price);
        } else {
            // Only remove if orders list is empty
            if (node.orders.length > 0) return node;

            // One child or no child
            if (!node.left) return node.right;
            if (!node.right) return node.left;

            // Two children
            const successor = this._getMinValueNode(node.right);
            node.price = successor.price;
            node.orders = successor.orders;
            node.right = this._removeEmptyNode(node.right, successor.price);
        }

        // Update height
        node.height = 1 + Math.max(this.height(node.left), this.height(node.right));

        // Balance
        const balance = this.getBalance(node);

        // LL
        if (balance > 1 && this.getBalance(node.left) >= 0) {
            return this.rightRotate(node);
        }
        // LR
        if (balance > 1 && this.getBalance(node.left) < 0) {
            node.left = this.leftRotate(node.left);
            return this.rightRotate(node);
        }
        // RR
        if (balance < -1 && this.getBalance(node.right) <= 0) {
            return this.leftRotate(node);
        }
        // RL
        if (balance < -1 && this.getBalance(node.right) > 0) {
            node.right = this.rightRotate(node.right);
            return this.leftRotate(node);
        }

        return node;
    }

    // =========================
    // TREE HEIGHT
    // =========================
    getTreeHeight() {
        return this.height(this.root);
    }

    // =========================
    // NODE COUNT
    // =========================
    getNodeCount() {
        return this._countNodes(this.root);
    }

    _countNodes(node) {
        if (!node) return 0;
        return 1 + this._countNodes(node.left) + this._countNodes(node.right);
    }

    // =========================
    // TOTAL ORDERS
    // =========================
    getTotalOrders() {
        return this._sumOrders(this.root);
    }

    _sumOrders(node) {
        if (!node) return 0;
        return node.orders.length + this._sumOrders(node.left) + this._sumOrders(node.right);
    }

    // =========================
    // IN-ORDER TRAVERSAL
    // =========================
    inOrderTraversal(callback) {
        this._inOrder(this.root, callback);
    }

    _inOrder(node, callback) {
        if (!node) return;
        this._inOrder(node.left, callback);
        callback(node);
        this._inOrder(node.right, callback);
    }

    // =========================
    // GET ALL NODES (for visualization)
    // =========================
    getAllNodes() {
        const nodes = [];
        this._collectNodes(this.root, nodes, 0, 0, 1);
        return nodes;
    }

    _collectNodes(node, arr, depth, position, maxPos) {
        if (!node) return;
        arr.push({ node, depth, position });
        this._collectNodes(node.left, arr, depth + 1, position * 2, maxPos);
        this._collectNodes(node.right, arr, depth + 1, position * 2 + 1, maxPos);
    }

    // =========================
    // LAST ROTATION
    // =========================
    getLastRotation() {
        if (this.rotationHistory.length === 0) return 'No rotations yet';
        const last = this.rotationHistory[this.rotationHistory.length - 1];
        return `${last.type} Rotation at ₹${last.price}`;
    }

    // =========================
    // RESET
    // =========================
    reset() {
        this.root = null;
        this.rotationCount = 0;
        this.insertionCount = 0;
        this.rotationHistory = [];
        this.lastInsertedPrice = null;
    }
}
