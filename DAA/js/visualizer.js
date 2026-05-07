// =============================================
// FLASH — AVL & BST TREE VISUALIZER
// Canvas-based animated tree renderer
// Shows rotations, balance factors, glow effects
// Scrollable canvas that grows with the tree
// =============================================

class TreeVisualizer {
    constructor(canvasId, options = {}) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.container = this.canvas.parentElement;
        this.options = {
            nodeRadius: 22,
            verticalGap: 70,
            horizontalShrink: 1.6,
            nodeColor: options.nodeColor || '#00ff88',
            nodeStroke: options.nodeStroke || '#00ff88',
            edgeColor: options.edgeColor || '#333336',
            bgColor: options.bgColor || 'transparent',
            showBalanceFactor: options.showBalanceFactor !== false,
            label: options.label || 'TREE',
            isAVL: options.isAVL !== false,
            ...options
        };
        this.animationNodes = new Map();
    }

    // =========================
    // CALCULATE TREE DIMENSIONS
    // =========================
    _getTreeDepth(node) {
        if (!node) return 0;
        return 1 + Math.max(this._getTreeDepth(node.left), this._getTreeDepth(node.right));
    }

    _getTreeBounds(node, x, y, gap) {
        if (!node) return { minX: Infinity, maxX: -Infinity, maxY: -Infinity };

        let bounds = { minX: x, maxX: x, maxY: y };

        if (node.left) {
            const lb = this._getTreeBounds(node.left, x - gap, y + this.options.verticalGap, gap / this.options.horizontalShrink);
            bounds.minX = Math.min(bounds.minX, lb.minX);
            bounds.maxX = Math.max(bounds.maxX, lb.maxX);
            bounds.maxY = Math.max(bounds.maxY, lb.maxY);
        }
        if (node.right) {
            const rb = this._getTreeBounds(node.right, x + gap, y + this.options.verticalGap, gap / this.options.horizontalShrink);
            bounds.minX = Math.min(bounds.minX, rb.minX);
            bounds.maxX = Math.max(bounds.maxX, rb.maxX);
            bounds.maxY = Math.max(bounds.maxY, rb.maxY);
        }

        return bounds;
    }

    _sizeCanvas(root) {
        const containerRect = this.container.getBoundingClientRect();
        const containerW = containerRect.width;
        const containerH = containerRect.height;
        const dpr = window.devicePixelRatio || 1;
        const padding = 60;

        if (!root) {
            // No tree — fit to container
            this.canvas.width = containerW * dpr;
            this.canvas.height = containerH * dpr;
            this.canvas.style.width = containerW + 'px';
            this.canvas.style.height = containerH + 'px';
            this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            this.width = containerW;
            this.height = containerH;
            this.offsetX = 0;
            return { centerX: containerW / 2, startY: 55, initialGap: Math.min(containerW * 0.25, 180) };
        }

        // First pass: estimate with a provisional center
        const provCenter = 5000; // large virtual center
        const startY = 55;
        const depth = this._getTreeDepth(root);
        const initialGap = Math.min(Math.max(180, depth * 30), 600);

        const bounds = this._getTreeBounds(root, provCenter, startY, initialGap);

        // Required canvas size
        const treeWidth = (bounds.maxX - bounds.minX) + padding * 2 + this.options.nodeRadius * 2;
        const treeHeight = bounds.maxY + padding + this.options.nodeRadius + 20;

        const canvasW = Math.max(containerW, treeWidth);
        const canvasH = Math.max(containerH, treeHeight);

        this.canvas.width = canvasW * dpr;
        this.canvas.height = canvasH * dpr;
        this.canvas.style.width = canvasW + 'px';
        this.canvas.style.height = canvasH + 'px';
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        this.width = canvasW;
        this.height = canvasH;

        // Calculate real center so the tree is centered on the canvas
        const realCenterX = canvasW / 2;
        this.offsetX = 0;

        return { centerX: realCenterX, startY, initialGap };
    }

    // =========================
    // Draw AVL Tree
    // =========================
    drawAVLTree(tree) {
        const root = (tree && tree.root) ? tree.root : null;
        const layout = this._sizeCanvas(root);

        this.ctx.clearRect(0, 0, this.width, this.height);

        if (!root) {
            this._drawEmptyState();
            return;
        }

        const { centerX, startY, initialGap } = layout;

        // Draw edges first (behind nodes)
        this._drawEdges(root, centerX, startY, initialGap);

        // Draw nodes
        this._drawAVLNodes(root, centerX, startY, initialGap, tree);

        // Draw rotation info
        if (tree.rotationHistory && tree.rotationHistory.length > 0) {
            const last = tree.rotationHistory[tree.rotationHistory.length - 1];
            const elapsed = Date.now() - last.time;
            if (elapsed < 3000) {
                const alpha = Math.max(0, 1 - elapsed / 3000);
                this.ctx.save();
                this.ctx.globalAlpha = alpha;
                this.ctx.fillStyle = '#ffaa00';
                this.ctx.font = 'bold 14px "Segoe UI", sans-serif';
                this.ctx.textAlign = 'left';
                this.ctx.fillText(`⟳ ${last.type} Rotation at ₹${last.price}`, 12, 22);
                this.ctx.restore();
            }
        }
    }

    // =========================
    // Draw BST Tree
    // =========================
    drawBSTTree(tree) {
        const root = (tree && tree.root) ? tree.root : null;
        const layout = this._sizeCanvas(root);

        this.ctx.clearRect(0, 0, this.width, this.height);

        if (!root) {
            this._drawEmptyState();
            return;
        }

        const { centerX, startY, initialGap } = layout;

        this._drawBSTEdges(root, centerX, startY, initialGap);
        this._drawBSTNodes(root, centerX, startY, initialGap);
    }

    _drawEmptyState() {
        this.ctx.fillStyle = '#555';
        this.ctx.font = '14px "Segoe UI", sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('No orders placed yet', this.width / 2, this.height / 2);
        this.ctx.fillStyle = '#333';
        this.ctx.font = '12px "Segoe UI", sans-serif';
        this.ctx.fillText('Place buy/sell orders to see the tree', this.width / 2, this.height / 2 + 24);
    }

    // =========================
    // AVL NODE DRAWING
    // =========================
    _drawEdges(node, x, y, gap) {
        if (!node) return;

        if (node.left) {
            this._drawEdgeLine(x, y, x - gap, y + this.options.verticalGap);
            this._drawEdges(node.left, x - gap, y + this.options.verticalGap, gap / this.options.horizontalShrink);
        }

        if (node.right) {
            this._drawEdgeLine(x, y, x + gap, y + this.options.verticalGap);
            this._drawEdges(node.right, x + gap, y + this.options.verticalGap, gap / this.options.horizontalShrink);
        }
    }

    _drawEdgeLine(x1, y1, x2, y2) {
        const ctx = this.ctx;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = this.options.edgeColor;
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    _drawAVLNodes(node, x, y, gap, tree) {
        if (!node) return;

        // Draw children first (depth-first)
        if (node.left) {
            this._drawAVLNodes(node.left, x - gap, y + this.options.verticalGap, gap / this.options.horizontalShrink, tree);
        }
        if (node.right) {
            this._drawAVLNodes(node.right, x + gap, y + this.options.verticalGap, gap / this.options.horizontalShrink, tree);
        }

        const ctx = this.ctx;
        const r = this.options.nodeRadius;
        const balance = this._getBalance(node);
        const isHighlighted = node.highlight && (Date.now() - node.highlightTime) < 2000;

        // Node color based on balance factor
        let nodeColor = this.options.nodeColor;
        let glowColor = this.options.nodeColor;
        if (Math.abs(balance) > 1) {
            nodeColor = '#ffcc00';
            glowColor = '#ffcc00';
        }
        if (isHighlighted) {
            glowColor = '#ffffff';
        }

        // Glow effect
        ctx.save();
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = isHighlighted ? 25 : 12;

        // Node circle
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = '#1a1a1d';
        ctx.fill();
        ctx.strokeStyle = nodeColor;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();

        // Price label
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px "Segoe UI", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`₹${Math.round(node.price)}`, x, y);

        // Balance factor badge
        if (this.options.showBalanceFactor) {
            const bfColor = Math.abs(balance) <= 1 ? '#00ff88' : '#ff4444';
            ctx.fillStyle = bfColor;
            ctx.font = '9px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`BF:${balance}`, x, y - r - 8);
        }

        // Order count badge
        if (node.orders && node.orders.length > 1) {
            ctx.fillStyle = '#00d4ff';
            ctx.font = '8px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`×${node.orders.length}`, x, y + r + 10);
        }
    }

    // =========================
    // BST NODE DRAWING
    // =========================
    _drawBSTEdges(node, x, y, gap) {
        if (!node) return;

        if (node.left) {
            this._drawEdgeLine(x, y, x - gap, y + this.options.verticalGap);
            this._drawBSTEdges(node.left, x - gap, y + this.options.verticalGap, gap / this.options.horizontalShrink);
        }

        if (node.right) {
            this._drawEdgeLine(x, y, x + gap, y + this.options.verticalGap);
            this._drawBSTEdges(node.right, x + gap, y + this.options.verticalGap, gap / this.options.horizontalShrink);
        }
    }

    _drawBSTNodes(node, x, y, gap) {
        if (!node) return;

        if (node.left) {
            this._drawBSTNodes(node.left, x - gap, y + this.options.verticalGap, gap / this.options.horizontalShrink);
        }
        if (node.right) {
            this._drawBSTNodes(node.right, x + gap, y + this.options.verticalGap, gap / this.options.horizontalShrink);
        }

        const ctx = this.ctx;
        const r = this.options.nodeRadius - 2;

        // Glow
        ctx.save();
        ctx.shadowColor = '#ff4444';
        ctx.shadowBlur = 10;

        // Circle
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = '#1a1a1d';
        ctx.fill();
        ctx.strokeStyle = '#ff4444';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();

        // Price
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(Math.round(node.price), x, y);
    }

    // =========================
    // HELPER: Balance Factor
    // =========================
    _getBalance(node) {
        if (!node) return 0;
        return this._getHeight(node.left) - this._getHeight(node.right);
    }

    _getHeight(node) {
        if (!node) return 0;
        return node.height;
    }
}
