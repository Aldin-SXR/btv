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

btv.TwoThreeTree.prototype.remove = function(key) {
    if(!this.contains(key)) {
        this.get(key);
        return false;
    }

    this.removeRec(this.root, key);

    if(this.root.keys.length === 0) {
        this.root = null;
        this.trace("the tree is empty");
    } else if(this.root.keys.length === 3) {
        this.split(this.root, null);
    }
    return true;
}

btv.TwoThreeTree.prototype.removeRec = function(h, key) {
    var j, c;

    while(true) {
        if(h.isLeaf()) {
            h.keys.splice(h.keys.indexOf(key), 1);
            this.trace("remove " + key + " from the leaf", [h]);
            return;
        }

        j = h.keys.indexOf(key);
        if(j === -1) {
            c = btv.TwoThreeTree.childIndex(h, key);
            this.traceCompare(h, key);
        } else {
            c = j + 1;
            this.trace(key + " found in an internal node: continue to its right subtree", [h, h.children[c]], {key: key, node: h, sign: "="});
        }

        if(h.children[c].keys.length > 1) {
            break;
        }

        this.fixChild(h, c);

        if(h === this.root && h.keys.length === 0) {
            this.root = h.children[0];
            this.trace("the root is empty: the merged node becomes the root, the height shrinks", [this.root]);
            h = this.root;
        }
    }

    var child = h.children[c];
    if(j === -1) {
        this.removeRec(child, key);
    } else {
        var successor = this.min(child);
        h.keys[j] = successor;
        this.trace("replace " + key + " with its successor " + successor, [h]);
        this.removeRec(child, successor);
    }

    if(child.keys.length === 3) {
        this.split(child, h);
    }
}

btv.TwoThreeTree.prototype.fixChild = function(h, c) {
    var child = h.children[c];
    var left = c > 0 ? h.children[c - 1] : null;
    var right = c < h.children.length - 1 ? h.children[c + 1] : null;

    if(right !== null && right.keys.length > 1) {
        var down = h.keys[c];
        child.keys.push(down);
        h.keys[c] = right.keys.shift();
        if(!right.isLeaf()) {
            child.children.push(right.children.shift());
        }
        this.trace("2-node child: borrow from its right sibling (" + down + " moves down, " + h.keys[c] + " moves up)", [h, child, right]);
    } else if(left !== null && left.keys.length > 1) {
        var downLeft = h.keys[c - 1];
        child.keys.unshift(downLeft);
        h.keys[c - 1] = left.keys.pop();
        if(!left.isLeaf()) {
            child.children.unshift(left.children.pop());
        }
        this.trace("2-node child: borrow from its left sibling (" + downLeft + " moves down, " + h.keys[c - 1] + " moves up)", [h, child, left]);
    } else {
        var i = right !== null ? c : c - 1;
        var a = h.children[i];
        var b = h.children[i + 1];
        var merged = new btv.TwoThreeNode(a.keys.concat([h.keys[i]], b.keys), a.children.concat(b.children));
        h.keys.splice(i, 1);
        h.children.splice(i, 2, merged);
        this.trace("2-node child with 2-node sibling: merge them with " + merged.keys[1] + " into a temporary 4-node", [h, merged]);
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
