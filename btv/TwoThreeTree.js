btv.TwoThreeNode = function(keys, children) {
    this.keys = keys;
    this.children = children || [];
}

btv.TwoThreeNode.prototype.isLeaf = function() {
    return this.children.length === 0;
}

btv.TwoThreeTree = function() {
    this.root = null;
    this.tracer = null;
    /** Which key replaces a deleted internal key: "predecessor" or "successor". */
    this.replacement = "predecessor";
}

btv.TwoThreeTree.prototype.trace = function(message, nodes, token) {
    if(this.tracer != null) {
        this.tracer(message, nodes || [], token || null);
    }
}

btv.TwoThreeTree.prototype.isEmpty = function() {
    return this.root === null;
}

btv.TwoThreeTree.prototype.keys = function() {
    var keys = [];
    var inorder = function(h) {
        for(var i = 0; i < h.keys.length; i++) {
            if(!h.isLeaf()) {
                inorder(h.children[i]);
            }
            keys.push(h.keys[i]);
        }
        if(!h.isLeaf()) {
            inorder(h.children[h.keys.length]);
        }
    };
    if(this.root !== null) {
        inorder(this.root);
    }
    return keys;
}

btv.TwoThreeTree.prototype.size = function() {
    return this.keys().length;
}

btv.TwoThreeTree.prototype.height = function() {
    var height = 0;
    for(var h = this.root; h !== null; h = h.isLeaf() ? null : h.children[0]) {
        height++;
    }
    return height;
}

btv.TwoThreeTree.prototype.clone = function() {
    var copy = function(h) {
        return new btv.TwoThreeNode(h.keys.slice(), h.children.map(copy));
    };
    var tree = new btv.TwoThreeTree();
    tree.replacement = this.replacement;
    tree.root = this.root === null ? null : copy(this.root);
    return tree;
}

btv.TwoThreeTree.prototype.toObject = function(highlight, token) {
    var marked = highlight || [];
    var convert = function(h) {
        return {
            keys: h.keys.slice(),
            highlighted: marked.indexOf(h) !== -1,
            token: token != null && token.node === h ? {key: token.key, sign: token.sign} : null,
            children: h.children.map(convert)
        };
    };
    return this.root === null ? null : convert(this.root);
}

btv.TwoThreeTree.LEFT = String.fromCharCode(0x21d9);
btv.TwoThreeTree.DOWN = String.fromCharCode(0x21d3);
btv.TwoThreeTree.RIGHT = String.fromCharCode(0x21d8);

btv.TwoThreeTree.childIndex = function(h, key) {
    var i = 0;
    while(i < h.keys.length && key > h.keys[i]) {
        i++;
    }
    return i;
}

btv.TwoThreeTree.prototype.traceCompare = function(h, key) {
    var keys = h.keys;
    var i = btv.TwoThreeTree.childIndex(h, key);
    var directions = keys.length === 1 ? ["left", "right"] : keys.length === 2 ? ["left", "middle", "right"] : ["1st", "2nd", "3rd", "4th"];
    var arrows = keys.length === 1 ? [btv.TwoThreeTree.LEFT, btv.TwoThreeTree.RIGHT] : [btv.TwoThreeTree.LEFT, btv.TwoThreeTree.DOWN, btv.TwoThreeTree.DOWN, btv.TwoThreeTree.RIGHT];
    var message;

    if(i === 0) {
        message = key + " < " + keys[0];
    } else if(i === keys.length) {
        message = key + " > " + keys[keys.length - 1];
    } else {
        message = keys[i - 1] + " < " + key + " < " + keys[i];
    }
    if(!h.isLeaf()) {
        message += ": go " + directions[i];
    }
    this.trace(message, [h], {key: key, node: h, sign: i === keys.length ? arrows[arrows.length - 1] : arrows[i]});
}

btv.TwoThreeTree.prototype.contains = function(key) {
    var h = this.root;
    while(h !== null) {
        if(h.keys.indexOf(key) !== -1) {
            return true;
        }
        h = h.isLeaf() ? null : h.children[btv.TwoThreeTree.childIndex(h, key)];
    }
    return false;
}

btv.TwoThreeTree.prototype.get = function(key) {
    var h = this.root;
    while(h !== null) {
        if(h.keys.indexOf(key) !== -1) {
            this.trace(key + " found", [h], {key: key, node: h, sign: "="});
            return h;
        }
        this.traceCompare(h, key);
        h = h.isLeaf() ? null : h.children[btv.TwoThreeTree.childIndex(h, key)];
    }
    this.trace(key + " not found");
    return null;
}

btv.TwoThreeTree.prototype.insert = function(key) {
    if(this.contains(key)) {
        this.get(key);
        this.trace(key + " is already in the tree");
        return false;
    }

    if(this.root === null) {
        this.root = new btv.TwoThreeNode([key]);
        this.trace("insert " + key + " as the root 2-node", [this.root]);
        return true;
    }

    var path = [];
    var h = this.root;
    while(!h.isLeaf()) {
        this.traceCompare(h, key);
        path.push(h);
        h = h.children[btv.TwoThreeTree.childIndex(h, key)];
    }

    h.keys.splice(btv.TwoThreeTree.childIndex(h, key), 0, key);
    if(h.keys.length === 2) {
        this.trace("insert " + key + " into the 2-node: it becomes a 3-node", [h]);
    } else {
        this.trace("insert " + key + " into the 3-node: it becomes a temporary 4-node", [h]);
    }

    while(h.keys.length === 3) {
        var parent = path.length > 0 ? path.pop() : null;
        this.split(h, parent);
        h = parent;
        if(h === null) {
            break;
        }
    }
    return true;
}

btv.TwoThreeTree.prototype.split = function(h, parent) {
    var middle = h.keys[1];
    var left = new btv.TwoThreeNode([h.keys[0]], h.children.slice(0, 2));
    var right = new btv.TwoThreeNode([h.keys[2]], h.children.slice(2, 4));

    if(parent === null) {
        this.root = new btv.TwoThreeNode([middle], [left, right]);
        this.trace("split the root 4-node: " + middle + " becomes the new root, the height grows", [this.root, left, right]);
        return;
    }

    var i = parent.children.indexOf(h);
    parent.keys.splice(i, 0, middle);
    parent.children.splice(i, 1, left, right);

    var message = "split the temporary 4-node: move " + middle + " up";
    if(parent.keys.length === 3) {
        message += ", the parent becomes a temporary 4-node";
    }
    this.trace(message, [parent, left, right]);
}

btv.TwoThreeTree.prototype.min = function(h) {
    while(!h.isLeaf()) {
        h = h.children[0];
    }
    return h.keys[0];
}

btv.TwoThreeTree.prototype.max = function(h) {
    while(!h.isLeaf()) {
        h = h.children[h.children.length - 1];
    }
    return h.keys[h.keys.length - 1];
}

/**
 * Deletes a key bottom-up, as in the lecture: an internal key is first replaced by its in-order
 * predecessor or successor (this.replacement), the key is removed from its leaf, and only a leaf
 * left empty is repaired, by borrowing from an adjacent 3-node sibling (the left one first) or by
 * merging with a sibling (the left one, or the right one for a first child). An empty parent is
 * repaired the same way one level higher; an empty root is replaced by its only child.
 */
btv.TwoThreeTree.prototype.remove = function(key) {
    if(!this.contains(key)) {
        this.get(key);
        return false;
    }

    var path = [];
    var h = this.root;
    var j;
    while((j = h.keys.indexOf(key)) === -1) {
        this.traceCompare(h, key);
        path.push(h);
        h = h.children[btv.TwoThreeTree.childIndex(h, key)];
    }

    var leaf = h;
    if(h.isLeaf()) {
        this.trace(key + " found in a leaf", [h], {key: key, node: h, sign: "="});
    } else {
        var usePredecessor = this.replacement !== "successor";
        var subtree = h.children[usePredecessor ? j : j + 1];
        path.push(h);
        for(leaf = subtree; !leaf.isLeaf(); leaf = leaf.children[usePredecessor ? leaf.children.length - 1 : 0]) {
            path.push(leaf);
        }
        var replacement = usePredecessor ? this.max(subtree) : this.min(subtree);
        var where = usePredecessor
            ? "the largest key in its " + (h.keys.length === 1 ? "left" : j === 0 ? "left" : "middle") + " subtree"
            : "the smallest key in its " + (h.keys.length === 1 ? "right" : j === 0 ? "middle" : "right") + " subtree";
        this.trace(key + " is in an internal node: its in-order " + (usePredecessor ? "predecessor" : "successor") +
            " is " + replacement + " (" + where + ")", [h, leaf], {key: key, node: h, sign: "="});
        h.keys[j] = replacement;
        this.trace(replacement + " takes the place of " + key + ", and " + replacement + " is now removed from its leaf", [h, leaf]);
        key = replacement;
    }

    leaf.keys.splice(leaf.keys.indexOf(key), 1);
    if(leaf.keys.length > 0) {
        this.trace("remove " + key + " from the leaf: " + leaf.keys[0] + " is left, no repair is needed", [leaf]);
        return true;
    }
    this.trace("remove " + key + " from the leaf: the leaf is empty, the tree must be repaired", [leaf]);

    this.repair(leaf, path);
    return true;
}

/**
 * Repairs the empty node h, whose ancestors are in path (the parent last).
 */
btv.TwoThreeTree.prototype.repair = function(h, path) {
    while(h.keys.length === 0) {
        if(path.length === 0) {
            this.root = h.isLeaf() ? null : h.children[0];
            if(this.root === null) {
                this.trace("the tree is empty");
            } else {
                this.trace("the root is empty: its only child becomes the new root, the height shrinks", [this.root]);
            }
            return;
        }

        var parent = path.pop();
        var c = parent.children.indexOf(h);
        var left = c > 0 ? parent.children[c - 1] : null;
        var right = c < parent.children.length - 1 ? parent.children[c + 1] : null;
        var down, up;

        if(left !== null && left.keys.length === 2) {
            down = parent.keys[c - 1];
            up = left.keys.pop();
            h.keys.unshift(down);
            parent.keys[c - 1] = up;
            if(!left.isLeaf()) {
                h.children.unshift(left.children.pop());
            }
            this.trace("borrow from the left sibling (a 3-node): " + down + " moves down, " + up + " moves up", [parent, h, left]);
            return;
        }
        if(right !== null && right.keys.length === 2) {
            down = parent.keys[c];
            up = right.keys.shift();
            h.keys.push(down);
            parent.keys[c] = up;
            if(!right.isLeaf()) {
                h.children.push(right.children.shift());
            }
            this.trace("borrow from the right sibling (a 3-node): " + down + " moves down, " + up + " moves up", [parent, h, right]);
            return;
        }

        var sibling, merged;
        if(left !== null) {
            sibling = left;
            down = parent.keys[c - 1];
            left.keys.push(down);
            left.children = left.children.concat(h.children);
            parent.keys.splice(c - 1, 1);
            parent.children.splice(c, 1);
        } else {
            sibling = right;
            down = parent.keys[c];
            right.keys.unshift(down);
            right.children = h.children.concat(right.children);
            parent.keys.splice(c, 1);
            parent.children.splice(c, 1);
        }
        merged = sibling.keys.join(" ");
        var message = "merge with the " + (sibling === left ? "left" : "right") + " sibling (a 2-node): " + down +
            " comes down, giving the 3-node \"" + merged + "\"";
        if(parent.keys.length === 0) {
            message += "; the parent is now empty";
        } else {
            message += "; the parent keeps " + parent.keys[0] + ", the repair is done";
        }
        this.trace(message, [parent, sibling]);
        h = parent;
    }
}

btv.TwoThreeTree.prototype.check = function() {
    var errors = [];
    var leafDepth = -1;

    var walk = function(h, lo, hi, depth) {
        if(h.keys.length < 1 || h.keys.length > 2) {
            errors.push("node with " + h.keys.length + " keys");
        }
        for(var i = 0; i < h.keys.length; i++) {
            if((lo !== null && h.keys[i] <= lo) || (hi !== null && h.keys[i] >= hi) || (i > 0 && h.keys[i] <= h.keys[i - 1])) {
                errors.push("order violated at " + h.keys[i]);
            }
        }
        if(h.isLeaf()) {
            if(leafDepth === -1) {
                leafDepth = depth;
            } else if(leafDepth !== depth) {
                errors.push("leaves at different depths");
            }
            return;
        }
        if(h.children.length !== h.keys.length + 1) {
            errors.push("node [" + h.keys + "] has " + h.children.length + " children");
            return;
        }
        for(var k = 0; k < h.children.length; k++) {
            walk(h.children[k], k === 0 ? lo : h.keys[k - 1], k === h.keys.length ? hi : h.keys[k], depth + 1);
        }
    };
    if(this.root !== null) {
        walk(this.root, null, null, 0);
    }

    return errors;
}
