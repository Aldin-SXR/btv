function seededRandom(seed) {
    return function() {
        seed = (seed * 1103515245 + 12345) % 2147483648;
        return seed / 2147483648;
    };
}

function shape(node) {
    if(node === null) {
        return null;
    }
    return {key: node.key, red: node.red, left: shape(node.left), right: shape(node.right)};
}

function black(key, left, right) {
    return {key: key, red: false, left: left || null, right: right || null};
}

function red(key, left, right) {
    return {key: key, red: true, left: left || null, right: right || null};
}

function toTwoThree(node) {
    if(node === null) {
        return null;
    }
    var children;
    if(node.left !== null && node.left.red) {
        children = [node.left.left, node.left.right, node.right];
        return {keys: [node.left.key, node.key], children: children[0] === null ? [] : children.map(toTwoThree)};
    }
    children = [node.left, node.right];
    return {keys: [node.key], children: children[0] === null ? [] : children.map(toTwoThree)};
}

function twoThreeShape(node) {
    if(node === null) {
        return null;
    }
    return {keys: node.keys, children: node.children.map(twoThreeShape)};
}

function sortedKeys(set) {
    var keys = [];
    for(var key in set) {
        keys.push(set[key]);
    }
    return keys.sort(function(a, b) {
        return a - b;
    });
}

function buildTree(keys) {
    var tree = new btv.RedBlackTree();
    for(var i = 0; i < keys.length; i++) {
        tree.insert(keys[i]);
    }
    return tree;
}

var SEARCHXMPL = ["S", "E", "A", "R", "C", "H", "X", "M", "P", "L"];

var visualiser = controller.visualiser;


///////////////////////////////////////////////////////////
module("RedBlackTree:");
///////////////////////////////////////////////////////////

test("empty tree", function() {
    var tree = new btv.RedBlackTree();
    ok(tree.isEmpty());
    equal(tree.contains(1), false);
    equal(tree.get(1), null);
    equal(tree.remove(1), false);
    equal(tree.deleteMin(), null);
    equal(tree.deleteMax(), null);
    deepEqual(tree.keys(), []);
    deepEqual(tree.check(), []);
});

test("insert S E A R C H X M P L (Sedgewick)", function() {
    var tree = buildTree(SEARCHXMPL);
    deepEqual(shape(tree.root),
        black("M",
            black("E", black("C", red("A")), black("L", red("H"))),
            black("R", black("P"), black("X", red("S")))));
    deepEqual(tree.check(), []);
});

test("ascending keys", function() {
    var tree = buildTree([1, 2, 3, 4, 5]);
    deepEqual(shape(tree.root), black(4, red(2, black(1), black(3)), black(5)));
    deepEqual(tree.check(), []);
});

test("insert of a duplicate key does nothing", function() {
    var tree = buildTree([5, 3, 8]);
    var before = JSON.stringify(shape(tree.root));
    equal(tree.insert(3), false);
    equal(JSON.stringify(shape(tree.root)), before);
});

test("delete of a missing key does nothing", function() {
    var tree = buildTree([5, 3, 8]);
    var before = JSON.stringify(shape(tree.root));
    equal(tree.remove(4), false);
    equal(JSON.stringify(shape(tree.root)), before);
});

test("deleteMin and deleteMax return the removed keys in order", function() {
    var tree = buildTree([7, 3, 9, 1, 5, 8, 10, 2, 4, 6]);
    var mins = [];
    var maxs = [];
    for(var i = 0; i < 5; i++) {
        mins.push(tree.deleteMin());
        deepEqual(tree.check(), [], "invariants after deleteMin");
        maxs.push(tree.deleteMax());
        deepEqual(tree.check(), [], "invariants after deleteMax");
    }
    deepEqual(mins, [1, 2, 3, 4, 5]);
    deepEqual(maxs, [10, 9, 8, 7, 6]);
    ok(tree.isEmpty());
});

test("delete every key of S E A R C H X M P L", function() {
    var tree = buildTree(SEARCHXMPL);
    for(var i = 0; i < SEARCHXMPL.length; i++) {
        ok(tree.remove(SEARCHXMPL[i]), "remove " + SEARCHXMPL[i]);
        deepEqual(tree.check(), [], "invariants after removing " + SEARCHXMPL[i]);
        equal(tree.contains(SEARCHXMPL[i]), false);
    }
    ok(tree.isEmpty());
});

test("random operations keep the LLRB invariants", function() {
    var failures = [];
    for(var seed = 1; seed <= 300; seed++) {
        var random = seededRandom(seed);
        var tree = new btv.RedBlackTree();
        var reference = {};
        var range = 1 + Math.floor(random() * 50);
        for(var i = 0; i < 120; i++) {
            var key = Math.floor(random() * range);
            var op = random();
            var keys = sortedKeys(reference);
            var expected, result;
            if(op < 0.55) {
                expected = !(key in reference);
                result = tree.insert(key);
                reference[key] = key;
            } else if(op < 0.85) {
                expected = key in reference;
                result = tree.remove(key);
                delete reference[key];
            } else if(op < 0.93) {
                expected = keys.length > 0 ? keys[0] : null;
                result = tree.deleteMin();
                delete reference[expected];
            } else {
                expected = keys.length > 0 ? keys[keys.length - 1] : null;
                result = tree.deleteMax();
                delete reference[expected];
            }
            var errors = tree.check();
            if(result !== expected || errors.length > 0 || JSON.stringify(tree.keys()) !== JSON.stringify(sortedKeys(reference))) {
                failures.push("seed " + seed + " step " + i + ": " + errors.join(", "));
                break;
            }
        }
    }
    deepEqual(failures, []);
});

test("LLRB corresponds 1-1 to the 2-3 tree built from the same keys", function() {
    var failures = [];
    for(var seed = 1; seed <= 300; seed++) {
        var random = seededRandom(seed);
        var llrb = new btv.RedBlackTree();
        var twoThree = new btv.TwoThreeTree();
        var n = Math.floor(random() * 100);
        for(var i = 0; i < n; i++) {
            var key = Math.floor(random() * 200);
            llrb.insert(key);
            twoThree.insert(key);
        }
        if(JSON.stringify(toTwoThree(llrb.root)) !== JSON.stringify(twoThreeShape(twoThree.toObject()))) {
            failures.push("seed " + seed);
        }
    }
    deepEqual(failures, []);
});

test("height is at most 2 lg n", function() {
    var tree = new btv.RedBlackTree();
    for(var i = 1; i <= 1023; i++) {
        tree.insert(i);
    }
    ok(tree.height() <= 20);
    for(var j = 1; j <= 1023; j += 2) {
        tree.remove(j);
    }
    deepEqual(tree.check(), []);
    ok(tree.height() <= 2 * Math.log(512) / Math.LN2);
});

test("every traced step shows the whole tree", function() {
    var random = seededRandom(11);
    var tree = new btv.RedBlackTree();
    var count = function(node) {
        return node === null ? 0 : 1 + count(node.left) + count(node.right);
    };
    var size = 0;
    var bad = 0;
    var steps = 0;
    tree.tracer = function(message, nodes) {
        steps++;
        var c = count(tree.toObject(nodes));
        if(c < size - 1 || c > size + 1) {
            bad++;
        }
    };
    for(var i = 0; i < 2000; i++) {
        var key = Math.floor(random() * 40);
        var op = random();
        if(op < 0.6) {
            tree.insert(key);
        } else if(op < 0.8) {
            tree.remove(key);
        } else if(op < 0.9) {
            tree.deleteMin();
        } else {
            tree.deleteMax();
        }
        size = tree.size();
    }
    ok(steps > 2000);
    equal(bad, 0);
});

test("trace messages", function() {
    var tree = new btv.RedBlackTree();
    var messages = [];
    tree.tracer = function(message) {
        messages.push(message);
    };
    tree.insert(1);
    tree.insert(2);
    tree.insert(3);
    deepEqual(messages, [
        "insert 1 as the root",
        "color the root black",
        "2 > 1: go right",
        "attach 2 with a red link",
        "rotateLeft(1)",
        "3 > 2: go right",
        "attach 3 with a red link",
        "flipColors(2)",
        "color the root black"
    ]);
    deepEqual(shape(tree.root), black(2, black(1), black(3)));
});


///////////////////////////////////////////////////////////
module("Red-black tree algorithms:");
///////////////////////////////////////////////////////////

test("insert, find and delete with undo", function() {
    var tree = controller.tree;
    tree.root = null;

    var keys = [50, 20, 80, 10, 30, 70, 90, 60];
    for(var i = 0; i < keys.length; i++) {
        new btv.rb.InsertAlg(tree, visualiser, keys[i]).redo();
    }
    deepEqual(tree.keys(), [10, 20, 30, 50, 60, 70, 80, 90]);
    deepEqual(tree.check(), []);

    equal(new btv.rb.FindAlg(tree, visualiser, 60).redo(), true);
    equal(new btv.rb.FindAlg(tree, visualiser, 65).redo(), false);

    var before = JSON.stringify(shape(tree.root));
    var alg = new btv.rb.DeleteAlg(tree, visualiser, 50);
    equal(alg.redo(), true);
    equal(tree.contains(50), false);
    deepEqual(tree.check(), []);

    alg.undo();
    equal(JSON.stringify(shape(tree.root)), before, "undo restores the tree including colors");

    alg.redo();
    var afterFirst = JSON.stringify(shape(tree.root));
    alg.undo();
    alg.redo();
    equal(JSON.stringify(shape(tree.root)), afterFirst, "redo is repeatable");
    equal(alg.toString(), "delete(value: 50)");

    equal(new btv.rb.DeleteMinAlg(tree, visualiser).redo(), 10);
    equal(new btv.rb.DeleteMaxAlg(tree, visualiser).redo(), 90);
    deepEqual(tree.keys(), [20, 30, 60, 70, 80]);
    deepEqual(tree.check(), []);
    equal(new btv.rb.DeleteMinAlg(tree, visualiser).toString(), "deleteMin()");
});

test("random tree is repeatable", function() {
    var tree = controller.tree;
    tree.root = null;

    var alg = new btv.RandomStepTreeAlg(tree, visualiser, -50, 50);
    alg.redo();
    var first = JSON.stringify(shape(tree.root));
    deepEqual(tree.check(), []);

    alg.undo();
    equal(tree.root, null);
    alg.redo();
    equal(JSON.stringify(shape(tree.root)), first);
});
