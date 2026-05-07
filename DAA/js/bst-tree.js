// =============================================
// FLASH — BST TREE (Unbalanced)
// Used for comparison during Flash Crash
// Shows degenerate O(n) behavior
// =============================================

class BSTNode {
    constructor(price) {
        this.price = price;
        this.left = null;
        this.right = null;
        // Animation state
        this.x = 0;
        this.y = 0;
        this.targetX = 0;
        this.targetY = 0;
    }
}

class BSTTree {
    constructor() {
        this.root = null;
        this.insertionCount = 0;
    }

    insert(price) {
        this.insertionCount++;
        this.root = this._insertNode(this.root, price);
    }

    _insertNode(node, price) {
        if (node === null) return new BSTNode(price);

        if (price < node.price) {
            node.left = this._insertNode(node.left, price);
        } else if (price > node.price) {
            node.right = this._insertNode(node.right, price);
        }
        // Duplicate prices ignored for BST comparison

        return node;
    }

    getHeight() {
        return this._height(this.root);
    }

    _height(node) {
        if (!node) return 0;
        return 1 + Math.max(this._height(node.left), this._height(node.right));
    }

    getNodeCount() {
        return this._countNodes(this.root);
    }

    _countNodes(node) {
        if (!node) return 0;
        return 1 + this._countNodes(node.left) + this._countNodes(node.right);
    }

    reset() {
        this.root = null;
        this.insertionCount = 0;
    }
}
