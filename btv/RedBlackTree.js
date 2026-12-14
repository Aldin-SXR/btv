btv.RedBlackNode = function(key) {
    this.key = key;
    this.left = null;
    this.right = null;
    this.red = true;
}

btv.RedBlackTree = function() {
    this.root = null;
    this.tracer = null;
}

btv.RedBlackTree.isRed = function(node) {
    return node != null && node.red;
}

btv.RedBlackTree.prototype.trace = function(message, nodes, token) {
    if(this.tracer != null) {
        this.tracer(message, nodes || [], token || null);
    }
}

btv.RedBlackTree.prototype.isEmpty = function() {
    return this.root === null;
}

btv.RedBlackTree.prototype.size = function() {
    var count = function(h) {
        return h === null ? 0 : 1 + count(h.left) + count(h.right);
    };
    return count(this.root);
}

btv.RedBlackTree.prototype.height = function() {
    var height = function(h) {
        return h === null ? 0 : 1 + Math.max(height(h.left), height(h.right));
    };
    return height(this.root);
}

btv.RedBlackTree.prototype.keys = function() {
    var keys = [];
    var inorder = function(h) {
        if(h === null) {
            return;
        }
        inorder(h.left);
        keys.push(h.key);
        inorder(h.right);
    };
    inorder(this.root);
    return keys;
}

btv.RedBlackTree.prototype.contains = function(key) {
    var h = this.root;
    while(h !== null) {
        if(key < h.key) {
            h = h.left;
        } else if(key > h.key) {
            h = h.right;
        } else {
            return true;
        }
    }
    return false;
}

btv.RedBlackTree.prototype.get = function(key) {
    var h = this.root;
    while(h !== null) {
        if(key < h.key) {
            this.trace(key + " < " + h.key + ": go left", [h], {key: key, node: h, sign: "<"});
            h = h.left;
        } else if(key > h.key) {
            this.trace(key + " > " + h.key + ": go right", [h], {key: key, node: h, sign: ">"});
            h = h.right;
        } else {
            this.trace(key + " found", [h], {key: key, node: h, sign: "="});
            return h;
        }
    }
    this.trace(key + " not found");
    return null;
}

btv.RedBlackTree.prototype.clone = function() {
    var copy = function(h) {
        if(h === null) {
            return null;
        }
        var c = new btv.RedBlackNode(h.key);
        c.red = h.red;
        c.left = copy(h.left);
        c.right = copy(h.right);
        return c;
    };
    var tree = new btv.RedBlackTree();
    tree.root = copy(this.root);
    return tree;
}

btv.RedBlackTree.prototype.toObject = function(highlight, token) {
    var marked = highlight || [];
    var convert = function(h) {
        if(h === null) {
            return null;
        }
        return {
            key: h.key,
            red: h.red,
            highlighted: marked.indexOf(h) !== -1,
            token: token != null && token.node === h ? {key: token.key, sign: token.sign} : null,
            left: convert(h.left),
            right: convert(h.right)
        };
    };
    return convert(this.root);
}

btv.RedBlackTree.prototype.relink = function(h, x) {
    if(this.root === h) {
        this.root = x;
        return;
    }
    var parent = this.root;
    while(parent !== null) {
        var next = h.key < parent.key ? parent.left : parent.right;
        if(next === h) {
            if(h.key < parent.key) {
                parent.left = x;
            } else {
                parent.right = x;
            }
            return;
        }
        parent = next;
    }
    throw new btv.BinaryTreeException("Rotated node is not reachable from the root.");
}

btv.RedBlackTree.prototype.rotateLeft = function(h) {
    var x = h.right;
    h.right = x.left;
    x.left = h;
    x.red = h.red;
    h.red = true;
    this.relink(h, x);
    this.trace("rotateLeft(" + h.key + ")", [x, h]);
    return x;
}

btv.RedBlackTree.prototype.rotateRight = function(h) {
    var x = h.left;
    h.left = x.right;
    x.right = h;
    x.red = h.red;
    h.red = true;
    this.relink(h, x);
    this.trace("rotateRight(" + h.key + ")", [x, h]);
    return x;
}

btv.RedBlackTree.prototype.flipColors = function(h) {
    h.red = !h.red;
    h.left.red = !h.left.red;
    h.right.red = !h.right.red;
    this.trace("flipColors(" + h.key + ")", [h, h.left, h.right]);
}

btv.RedBlackTree.prototype.insert = function(key) {
    if(this.contains(key)) {
        this.get(key);
        this.trace(key + " is already in the tree");
        return false;
    }
    if(this.root === null) {
        this.root = new btv.RedBlackNode(key);
        this.trace("insert " + key + " as the root", [this.root]);
    } else {
        this.root = this.put(this.root, key);
    }
    if(this.root.red) {
        this.root.red = false;
        this.trace("color the root black", [this.root]);
    }
    return true;
}

btv.RedBlackTree.prototype.put = function(h, key) {
    var isRed = btv.RedBlackTree.isRed;

    if(key < h.key) {
        this.trace(key + " < " + h.key + ": go left", [h], {key: key, node: h, sign: "<"});
        if(h.left === null) {
            h.left = new btv.RedBlackNode(key);
            this.trace("attach " + key + " with a red link", [h.left]);
        } else {
            h.left = this.put(h.left, key);
        }
    } else {
        this.trace(key + " > " + h.key + ": go right", [h], {key: key, node: h, sign: ">"});
        if(h.right === null) {
            h.right = new btv.RedBlackNode(key);
            this.trace("attach " + key + " with a red link", [h.right]);
        } else {
            h.right = this.put(h.right, key);
        }
    }

    if(isRed(h.right) && !isRed(h.left)) {
        h = this.rotateLeft(h);
    }
    if(isRed(h.left) && isRed(h.left.left)) {
        h = this.rotateRight(h);
    }
    if(isRed(h.left) && isRed(h.right)) {
        this.flipColors(h);
    }

    return h;
}

btv.RedBlackTree.prototype.moveRedLeft = function(h) {
    this.trace("moveRedLeft(" + h.key + ")", [h]);
    this.flipColors(h);
    if(btv.RedBlackTree.isRed(h.right.left)) {
        h.right = this.rotateRight(h.right);
        h = this.rotateLeft(h);
        this.flipColors(h);
    }
    return h;
}

btv.RedBlackTree.prototype.moveRedRight = function(h) {
    this.trace("moveRedRight(" + h.key + ")", [h]);
    this.flipColors(h);
    if(btv.RedBlackTree.isRed(h.left.left)) {
        h = this.rotateRight(h);
        this.flipColors(h);
    }
    return h;
}

btv.RedBlackTree.prototype.balance = function(h) {
    var isRed = btv.RedBlackTree.isRed;

    if(isRed(h.right) && !isRed(h.left)) {
        h = this.rotateLeft(h);
    }
    if(isRed(h.left) && isRed(h.left.left)) {
        h = this.rotateRight(h);
    }
    if(isRed(h.left) && isRed(h.right)) {
        this.flipColors(h);
    }
    return h;
}

btv.RedBlackTree.prototype.prepareRootForDelete = function() {
    var isRed = btv.RedBlackTree.isRed;
    if(!isRed(this.root.left) && !isRed(this.root.right)) {
        this.root.red = true;
        this.trace("both children of the root are black: color the root red", [this.root]);
    }
}

btv.RedBlackTree.prototype.finishDelete = function() {
    if(this.root !== null && this.root.red) {
        this.root.red = false;
        this.trace("color the root black", [this.root]);
    }
}

btv.RedBlackTree.prototype.deleteMin = function() {
    if(this.isEmpty()) {
        this.trace("the tree is empty");
        return null;
    }
    this.prepareRootForDelete();
    var min = this.min(this.root).key;
    this.root = this.deleteMinRec(this.root);
    this.finishDelete();
    return min;
}

btv.RedBlackTree.prototype.deleteMinRec = function(h) {
    var isRed = btv.RedBlackTree.isRed;

    if(h.left === null) {
        this.relink(h, null);
        this.trace("remove " + h.key);
        return null;
    }
    if(!isRed(h.left) && !isRed(h.left.left)) {
        h = this.moveRedLeft(h);
    }
    this.trace("go left", [h.left]);
    h.left = this.deleteMinRec(h.left);
    return this.balance(h);
}

btv.RedBlackTree.prototype.deleteMax = function() {
    if(this.isEmpty()) {
        this.trace("the tree is empty");
        return null;
    }
    this.prepareRootForDelete();
    var max = this.max(this.root).key;
    this.root = this.deleteMaxRec(this.root);
    this.finishDelete();
    return max;
}

btv.RedBlackTree.prototype.deleteMaxRec = function(h) {
    var isRed = btv.RedBlackTree.isRed;

    if(isRed(h.left)) {
        h = this.rotateRight(h);
    }
    if(h.right === null) {
        this.relink(h, null);
        this.trace("remove " + h.key);
        return null;
    }
    if(!isRed(h.right) && !isRed(h.right.left)) {
        h = this.moveRedRight(h);
    }
    this.trace("go right", [h.right]);
    h.right = this.deleteMaxRec(h.right);
    return this.balance(h);
}

btv.RedBlackTree.prototype.remove = function(key) {
    if(!this.contains(key)) {
        this.get(key);
        return false;
    }
    this.prepareRootForDelete();
    this.root = this.removeRec(this.root, key);
    this.finishDelete();
    return true;
}

btv.RedBlackTree.prototype.removeRec = function(h, key) {
    var isRed = btv.RedBlackTree.isRed;

    if(key < h.key) {
        this.trace(key + " < " + h.key + ": go left", [h], {key: key, node: h, sign: "<"});
        if(!isRed(h.left) && !isRed(h.left.left)) {
            h = this.moveRedLeft(h);
        }
        h.left = this.removeRec(h.left, key);
    } else {
        if(isRed(h.left)) {
            h = this.rotateRight(h);
        }
        if(key === h.key && h.right === null) {
            this.relink(h, null);
            this.trace("remove " + h.key);
            return null;
        }
        if(!isRed(h.right) && !isRed(h.right.left)) {
            h = this.moveRedRight(h);
        }
        if(key === h.key) {
            var successor = this.min(h.right);
            h.key = successor.key;
            this.trace(key + " found: replace it with its successor " + successor.key, [h, successor]);
            h.right = this.deleteMinRec(h.right);
        } else {
            this.trace(key + " > " + h.key + ": go right", [h], {key: key, node: h, sign: ">"});
            h.right = this.removeRec(h.right, key);
        }
    }
    return this.balance(h);
}

btv.RedBlackTree.prototype.min = function(h) {
    while(h.left !== null) {
        h = h.left;
    }
    return h;
}

btv.RedBlackTree.prototype.max = function(h) {
    while(h.right !== null) {
        h = h.right;
    }
    return h;
}

btv.RedBlackTree.prototype.check = function() {
    var isRed = btv.RedBlackTree.isRed;
    var errors = [];
    var blackHeight = -1;

    if(isRed(this.root)) {
        errors.push("root is red");
    }

    var walk = function(h, lo, hi, blacks) {
        if(h === null) {
            if(blackHeight === -1) {
                blackHeight = blacks;
            } else if(blackHeight !== blacks) {
                errors.push("unequal black height");
            }
            return;
        }
        if((lo !== null && h.key <= lo) || (hi !== null && h.key >= hi)) {
            errors.push("order violated at " + h.key);
        }
        if(isRed(h.right)) {
            errors.push("right-leaning red link at " + h.key);
        }
        if(isRed(h) && isRed(h.left)) {
            errors.push("two red links in a row at " + h.key);
        }
        walk(h.left, lo, h.key, blacks + (isRed(h) ? 0 : 1));
        walk(h.right, h.key, hi, blacks + (isRed(h) ? 0 : 1));
    };
    walk(this.root, null, null, 0);

    return errors;
}
