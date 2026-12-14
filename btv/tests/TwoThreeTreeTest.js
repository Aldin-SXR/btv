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
    return {keys: node.keys, children: node.children.map(shape)};
}

function leaf(keys) {
    return {keys: keys, children: []};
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
    var tree = new btv.TwoThreeTree();
    for(var i = 0; i < keys.length; i++) {
        tree.insert(keys[i]);
    }
    return tree;
}

var SEARCHXMPL = ["S", "E", "A", "R", "C", "H", "X", "M", "P", "L"];

var visualiser = controller.visualiser;


///////////////////////////////////////////////////////////
module("TwoThreeTree:");
///////////////////////////////////////////////////////////

test("empty tree", function() {
    var tree = new btv.TwoThreeTree();
    ok(tree.isEmpty());
    equal(tree.contains(1), false);
    equal(tree.get(1), null);
    equal(tree.remove(1), false);
    deepEqual(tree.keys(), []);
    equal(tree.height(), 0);
    deepEqual(tree.check(), []);
});

test("insert S E A R C H X M P L (Sedgewick)", function() {
    var tree = buildTree(SEARCHXMPL);
    deepEqual(shape(tree.toObject()), {keys: ["M"], children: [
        {keys: ["E"], children: [leaf(["A", "C"]), leaf(["H", "L"])]},
        {keys: ["R"], children: [leaf(["P"]), leaf(["S", "X"])]}
    ]});
    deepEqual(tree.check(), []);
    equal(tree.height(), 3);
});

test("insert splits up to the root", function() {
    var tree = buildTree([1, 2, 3]);
    deepEqual(shape(tree.toObject()), {keys: [2], children: [leaf([1]), leaf([3])]});

    tree = buildTree([1, 2, 3, 4, 5]);
    deepEqual(shape(tree.toObject()), {keys: [2, 4], children: [leaf([1]), leaf([3]), leaf([5])]});

    tree = buildTree([1, 2, 3, 4, 5, 6, 7]);
    deepEqual(shape(tree.toObject()), {keys: [4], children: [
        {keys: [2], children: [leaf([1]), leaf([3])]},
        {keys: [6], children: [leaf([5]), leaf([7])]}
    ]});
});

test("insert of a duplicate key does nothing", function() {
    var tree = buildTree([5, 3, 8]);
    var before = JSON.stringify(shape(tree.toObject()));
    equal(tree.insert(3), false);
    equal(JSON.stringify(shape(tree.toObject())), before);
});

test("delete H: merge at the root, then split the root again", function() {
    var tree = buildTree(SEARCHXMPL);
    ok(tree.remove("H"));
    deepEqual(shape(tree.toObject()), {keys: ["M"], children: [
        {keys: ["E"], children: [leaf(["A", "C"]), leaf(["L"])]},
        {keys: ["R"], children: [leaf(["P"]), leaf(["S", "X"])]}
    ]});
});

test("delete M: internal key replaced by its successor", function() {
    var tree = buildTree(SEARCHXMPL);
    ok(tree.remove("M"));
    deepEqual(shape(tree.toObject()), {keys: ["P"], children: [
        {keys: ["E"], children: [leaf(["A", "C"]), leaf(["H", "L"])]},
        {keys: ["S"], children: [leaf(["R"]), leaf(["X"])]}
    ]});
});

test("delete everything shrinks the tree to empty", function() {
    var tree = buildTree(SEARCHXMPL);
    for(var i = 0; i < SEARCHXMPL.length; i++) {
        ok(tree.remove(SEARCHXMPL[i]), "remove " + SEARCHXMPL[i]);
        deepEqual(tree.check(), [], "invariants after removing " + SEARCHXMPL[i]);
        equal(tree.contains(SEARCHXMPL[i]), false);
    }
    ok(tree.isEmpty());
});

test("delete of a missing key does nothing", function() {
    var tree = buildTree([5, 3, 8]);
    var before = JSON.stringify(shape(tree.toObject()));
    equal(tree.remove(4), false);
    equal(JSON.stringify(shape(tree.toObject())), before);
});

test("random operations keep the 2-3 tree invariants", function() {
    var failures = [];
    for(var seed = 1; seed <= 300; seed++) {
        var random = seededRandom(seed);
        var tree = new btv.TwoThreeTree();
        var reference = {};
        var range = 1 + Math.floor(random() * 50);
        for(var i = 0; i < 120; i++) {
            var key = Math.floor(random() * range);
            var inserting = random() < 0.6;
            var expected = inserting ? !(key in reference) : (key in reference);
            var result = inserting ? tree.insert(key) : tree.remove(key);
            if(inserting) {
                reference[key] = key;
            } else {
                delete reference[key];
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

test("height stays logarithmic", function() {
    var tree = new btv.TwoThreeTree();
    for(var i = 1; i <= 1023; i++) {
        tree.insert(i);
    }
    equal(tree.height(), 10, "ascending keys build a perfect tree of height lg(n+1)");
    for(var j = 1; j <= 1023; j += 2) {
        tree.remove(j);
    }
    deepEqual(tree.check(), []);
    ok(tree.height() <= 9);
});

test("every traced step shows the whole tree", function() {
    var random = seededRandom(7);
    var tree = new btv.TwoThreeTree();
    var count = function(node) {
        if(node === null) {
            return 0;
        }
        var sum = node.keys.length;
        for(var i = 0; i < node.children.length; i++) {
            sum += count(node.children[i]);
        }
        return sum;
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
        if(random() < 0.6) {
            tree.insert(key);
        } else {
            tree.remove(key);
        }
        size = tree.size();
    }
    ok(steps > 2000);
    equal(bad, 0);
});

test("trace messages", function() {
    var tree = buildTree([1, 2]);
    var messages = [];
    tree.tracer = function(message) {
        messages.push(message);
    };
    tree.insert(3);
    deepEqual(messages, [
        "insert 3 into the 3-node: it becomes a temporary 4-node",
        "split the root 4-node: 2 becomes the new root, the height grows"
    ]);

    messages = [];
    tree.remove(1);
    deepEqual(messages, [
        "1 < 2: go left",
        "2-node child with 2-node sibling: merge them with 2 into a temporary 4-node",
        "the root is empty: the merged node becomes the root, the height shrinks",
        "remove 1 from the leaf"
    ]);
    deepEqual(shape(tree.toObject()), leaf([2, 3]));
});


///////////////////////////////////////////////////////////
module("2-3 tree algorithms:");
///////////////////////////////////////////////////////////

test("insert, find and delete with undo", function() {
    var tree = controller.tree;
    tree.root = null;

    var keys = [50, 20, 80, 10, 30, 70, 90, 60];
    for(var i = 0; i < keys.length; i++) {
        new btv.tt.InsertAlg(tree, visualiser, keys[i]).redo();
    }
    deepEqual(tree.keys(), [10, 20, 30, 50, 60, 70, 80, 90]);
    deepEqual(tree.check(), []);

    equal(new btv.tt.FindAlg(tree, visualiser, 60).redo(), true);
    equal(new btv.tt.FindAlg(tree, visualiser, 65).redo(), false);

    var before = JSON.stringify(shape(tree.toObject()));
    var alg = new btv.tt.DeleteAlg(tree, visualiser, 50);
    equal(alg.redo(), true);
    equal(tree.contains(50), false);
    deepEqual(tree.check(), []);

    alg.undo();
    equal(JSON.stringify(shape(tree.toObject())), before, "undo restores the tree");

    alg.redo();
    var afterFirst = JSON.stringify(shape(tree.toObject()));
    alg.undo();
    alg.redo();
    equal(JSON.stringify(shape(tree.toObject())), afterFirst, "redo is repeatable");
    equal(alg.toString(), "delete(value: 50)");
});

test("random tree is repeatable", function() {
    var tree = controller.tree;
    tree.root = null;

    var alg = new btv.RandomStepTreeAlg(tree, visualiser, 0, 99);
    alg.redo();
    var first = tree.keys();
    ok(first.length >= 6 && first.length <= 12);
    deepEqual(tree.check(), []);

    alg.undo();
    equal(tree.root, null);
    alg.redo();
    deepEqual(tree.keys(), first);

    alg = new btv.RandomStepTreeAlg(tree, visualiser, 1, 3);
    alg.redo();
    deepEqual(tree.keys(), [1, 2, 3], "interval smaller than the number of keys");
});
