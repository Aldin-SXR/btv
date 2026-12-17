/**
 * @class Visualiser implementation.
 * @author Jakub Melezinek
 * 
 * @constructor
 * @param {jsgl.Panel} panel Panel for visualisation.
 */
btv.Visualiser = function(panel) {
    /**
     * @private
     * @type {jsgl.Panel}
     */
    this.panel = panel;
    
    /**
     * @private
     * @type {btv.AnimatorsArrayList}
     */
    this.animation = undefined;

    /**
     * @private
     * @type {btv.BinaryTreeNode}
     */
    this.selectedNode = null;
    
    /**
     * @private
     * @type {btv.Visualiser.ArrayElement}
     */
    this.arrayElem = null;
    
    /**
     * @TODO change if holder element size is changed
     *
     * @private
     * @type {Number}
     */
    this.width = panel.getHolderElement().clientWidth;
    
    /**
     * @TODO change if holder element size is changed
     *
     * @private
     * @type {Number}
     */
    this.height = panel.getHolderElement().clientHeight;
    
    /**
     * @private
     * @type {Number}
     */
    this.verticalSpacing = this.height/6;
    
    /**
     * Speed of moving of graphic nodes in px/ms.
     *
     * @private
     * @type {Number}
     */
    this.moveSpeed = 0.25;
    
    /**
     * Duration of the show in ms.
     *
     * @private
     * @type {Number}
     */
    this.stepDuration = 650;
    
    /**
     * @private
     * @type {Number}
     */
    this.animationFPS = 50;
    
    /**
     * Radius of circles in px.
     *
     * @private
     * @type {Number}
     */    
    this.circleRadius = this.verticalSpacing/4;
    
    /**
     * Clonned stroke objects for nodes (circles).
     * 
     * @private
     * @type {jsgl.stroke.SolidStroke}
     */ 
    this.circleStroke = new jsgl.stroke.SolidStroke();
    this.circleStroke.setColor("#1d1b19");
    this.circleStroke.setWeight(3);

        
    /**
     * Clonned stroke objects for selected node (circle).
     * 
     * @private
     * @type {jsgl.stroke.SolidStroke}
     */ 
    this.selectedCircleStroke = new jsgl.stroke.SolidStroke();
    this.selectedCircleStroke.setColor("#9b251b");
    this.selectedCircleStroke.setWeight(4);
    

    /**
     * Clonned fill objects for nodes (circles).
     * 
     * @private
     * @type {jsgl.fill.SolidFill}
     */
    this.circleFill = new jsgl.fill.SolidFill();
    this.circleFill.setColor('#cdf');
    
    /**
     * Clonned stroke objects for lines.
     * 
     * @private
     * @type {jsgl.stroke.SolidStroke}
     */     
    this.lineStroke = new jsgl.stroke.SolidStroke();
    this.lineStroke.setColor("#1d1b19");
    this.lineStroke.setWeight(2);
}

/**
 * Go to parent arrow - ⇑.
 *
 * @public
 * @static
 * @type {String}
 */
btv.Visualiser.upwardsDoubleArrow = String.fromCharCode(0x21d1);

/**
 * Go to parent arrow - ⇑.
 *
 * @public
 * @static
 * @type {String}
 */
btv.Visualiser.downwardsDoubleArrow = String.fromCharCode(0x21d3);

/**
 * Go to right child arrow - ⇘.
 *
 * @public
 * @static
 * @type {String}
 */
btv.Visualiser.southEastDoubleArrow = String.fromCharCode(0x21d8);
/**
 * Go to left child arrow - ⇙.
 *
 * @public
 * @static
 * @type {String}
 */
btv.Visualiser.southWestDoubleArrow = String.fromCharCode(0x21d9);

/**
 * Came from right child arrow - ↖.
 *
 * @public
 * @static
 * @type {String}
 */
btv.Visualiser.northWestArrow = String.fromCharCode(0x2196);

/**
 * Came from left child arrow - ↗.
 *
 * @public
 * @static
 * @type {String}
 */
btv.Visualiser.northEastArrow = String.fromCharCode(0x2197);

/**
 * @public
 */
btv.Visualiser.prototype.getMoveSpeed = function() {
    return this.moveSpeed;
}
/**
 * @public
 * @param {Number} speed Speed of move of graphic elements in animations in px/ms.
 */
btv.Visualiser.prototype.setMoveSpeed = function(speed) {
    this.moveSpeed = speed;
}

/**
 * @public
 */
btv.Visualiser.prototype.getStepDuration = function() {
    return this.stepDuration;
}

/**
 * @public
 * @param {Number} duration Duration of show animations in ms.
 */
btv.Visualiser.prototype.setStepDuration = function(duration) {
    this.stepDuration = duration;
}

/**
 * Play animation.
 * 
 * @public
 */ 
btv.Visualiser.prototype.playAnimation = function() {
    if(this.animation == null) {
        return false;
    }
    
    this.animation.play();
    
    return true;
}  

/**
 * Pause animation.
 * 
 * @public
 */ 
btv.Visualiser.prototype.pauseAnimation = function() {
    if(this.animation == null) {
        return false;
    }
    
    this.animation.pause();
    
    return true;
} 

/**
 * Skip whole animation.
 *
 * @public
 */
btv.Visualiser.prototype.skipAnimationForward = function() {
    if(this.animation == null) {
        return false;
    }
    
    var stopped = this.animation.stop(); // stop animator
    this.animation.setCurrentAnimatorIndex(this.animation.getCount()); // after the last // stop animation
    //this.redrawTree();
    
    return stopped;
} 

/**
 * Factory method, that create btv.elements.NodeElement.
 * This element represents a node as a group of a circle and a label.
 * @see btv.elements.NodeElement
 *
 * @public
 * @param {btv.BinaryTreeNode} node
 * @param {jsgl.Vector2D} location
 * @returns {btv.elements.NodeElement} Extended jsgl.elements.GroupElement representing a node.
 */
btv.Visualiser.prototype.createNodeElement = function(node, location) {
    
    // @author this part of the code is copy-pasted from JSGL library.
    var domPresenter;  
    if(jsgl.util.BrowserInfo.supportsSvg) {
        domPresenter = new jsgl.elements.SvgGroupDomPresenter(this.panel.ownerDocument);
    }
    else {
        domPresenter = new jsgl.elements.NonSvgGroupDomPresenter(this.panel.ownerDocument);
    }
    var nodeElem = new btv.elements.NodeElement(domPresenter, this, node.getValue(), location);

    if(node.selectable !== false) { // all selectable if not exactly false
        // add click listener
        nodeElem.addClickListener(jsgl.util.delegate(this, this.selectNodeListener));
        
        nodeElem.setCursor(jsgl.Cursor.POINTER);
        
        // all elements in group have to have reference to node because of selectNodeListener function
        nodeElem.circle.node = node;
        nodeElem.label.node = node;
    }
   
    return nodeElem;
}

/**
 * Factory method, that create btv.elements.StepElement.
 * This element represents an assistant node as a group of a circle and a label.
 * @see btv.elements.StepElement
 *
 * @public
 * @param {btv.BinaryTreeNode} node
 * @param {jsgl.Vector2D} location
 * @returns {btv.elements.NodeElement} Extended jsgl.elements.GroupElement representing a node.
 */
btv.Visualiser.prototype.createStepElement = function(node, location) {
    
    // @author this part of the code is copy-pasted from JSGL library.
    var domPresenter;  
    if(jsgl.util.BrowserInfo.supportsSvg) {
        domPresenter = new jsgl.elements.SvgGroupDomPresenter(this.panel.ownerDocument);
    }
    else {
        domPresenter = new jsgl.elements.NonSvgGroupDomPresenter(this.panel.ownerDocument);
    }
    var stepElem = new btv.elements.StepElement(domPresenter, this, node.getValue(), location);
   
    return stepElem;
}

/**
 * Factory method, that create btv.elements.EdgeElement.
 * This element represents an edge from a parent node to a child node as a group of lines.
 * @see btv.elements.EdgeElement
 *
 * @public
 * @param {btv.BinaryTreeNode} from
 * @param {btv.BinaryTreeNode} to
 * @returns {btv.elements.EdgeElement} Extended jsgl.elements.GroupElement representing an edge.
 */
btv.Visualiser.prototype.createEdgeElement = function(from, to) {
    
    // @author this part of the code is copy-pasted from JSGL library.
    var domPresenter;
    if(jsgl.util.BrowserInfo.supportsSvg) {
        domPresenter = new jsgl.elements.SvgGroupDomPresenter(this.panel.ownerDocument);
    }
    else {
        domPresenter = new jsgl.elements.NonSvgGroupDomPresenter(this.panel.ownerDocument);
    }
    var edgeElem = new btv.elements.EdgeElement(domPresenter, this, from, to);
    
    return edgeElem;
}

/**
 * Factory method, that create btv.elements.ComparisonSignElement.
 * This element represents a comparison sign as a group of a rectangle and a label.
 * @see btv.elements.ComparisonSignElement
 *
 * @public
 * @param {String} text
 * @param {jsgl.Vector2D} location
 * @returns {btv.elements.ComparisonSignElement} Extended jsgl.elements.GroupElement representing a comparison sign.
 */
btv.Visualiser.prototype.createComparisonSignElement = function(text, location) {
    
    // @author this part of the code is copy-pasted from JSGL library.
    var domPresenter;
    if(jsgl.util.BrowserInfo.supportsSvg) {
        domPresenter = new jsgl.elements.SvgGroupDomPresenter(this.panel.ownerDocument);
    }
    else {
        domPresenter = new jsgl.elements.NonSvgGroupDomPresenter(this.panel.ownerDocument);
    }
    var ComparisonSignElem = new btv.elements.ComparisonSignElement(domPresenter, this, text, location);
   
    return ComparisonSignElem;
}

/**
 * Factory method, that create btv.elements.ArrayElement.
 * This element represents an array as a group of rectangles and labels.
 * @see btv.elements.ArrayElement
 *
 * @public
 * @param {Number} length
 * @returns {btv.elements.ArrayElement} Extended jsgl.elements.GroupElement representing an array.
 */
btv.Visualiser.prototype.createArrayElement = function(length) {
    // @author JSGL
    var domPresenter;
  
    if(jsgl.util.BrowserInfo.supportsSvg) {
        domPresenter = new jsgl.elements.SvgGroupDomPresenter(this.panel.ownerDocument);
    }
    else {
        domPresenter = new jsgl.elements.NonSvgGroupDomPresenter(this.panel.ownerDocument);
    }
    
    var arrayElem = new btv.elements.ArrayElement(domPresenter, this, length);
    
    return arrayElem;
}

/**
 * Animate (re)creating and adding/showing node's nodeElement at given location.
 *
 * @private
 * @param {btv.BinaryTreeNode} node Which node will be displayed.
 * @param {jsgl.Vector2D} location Where the node will be displayed.
 * @param {Boolean} show True if show - set animation duration, false if just recreate and readd
 */
btv.Visualiser.prototype.animateShowNodeElemAtLoc = function(node, location, show) {
    var visualiser = this; // temporary visualiser reference for anonymous function
    
    var animator = new jsgl.util.Animator();
    this.animation.add(animator);
    
    animator.addStartListener(function() {       
        if(show == true) {
            animator.setDuration(visualiser.stepDuration);
        } else {
            animator.setDuration(1);
        }
        
        // safely remove old nodeElement from panel if exists
        visualiser.removeElement(node.nodeElement);
   
        // create and add nodeElement
        node.nodeElement = visualiser.createNodeElement(node, location);
        
        visualiser.addElement(node.nodeElement);
    });
}

/**
 * Animate (re)creating and adding/showing stepElement at given location.
 *
 * @private
 * @param {btv.BinaryTreeNode} node Which node will be displayed.
 * @param {jsgl.Vector2D} location Where the node will be displayed.
 * @param {Boolean} show True if show - set animation duration, false if just recreate and readd
 */
btv.Visualiser.prototype.animateShowStepElemAtLoc = function(node, location, show) {
    var visualiser = this; // temporary visualiser reference for anonymous function
    
    var animator = new jsgl.util.Animator();
    this.animation.add(animator);
    
    animator.addStartListener(function() {       
        if(show == true) {
            animator.setDuration(visualiser.stepDuration);
        } else {
            animator.setDuration(1);
        }
        
        // safely remove old nodeElement from panel if exists
        visualiser.removeElement(node.nodeElement);
   
        // create and add nodeElement
        node.nodeElement = visualiser.createStepElement(node, location);
        
        visualiser.addElement(node.nodeElement);
    });
}

/**
 * Animate (re)creating and adding node's nodeElement his index location.
 *
 * @public
 * @param {btv.BinaryTreeNode} node Which node will be displayed on his normal location.
 */
btv.Visualiser.prototype.animateAddNodeElem = function(node) {
    this.animateShowNodeElemAtLoc(node, this.getNodeIndexLocation(node.getIndex()), false);
}

/**
 * Animate (re)creating and showing node's nodeElement at his index location location.
 *
 * @public
 * @param {btv.BinaryTreeNode} node Which node will be displayed on his normal location.
 */
btv.Visualiser.prototype.animateShowNodeElem = function(node) {
    this.animateShowNodeElemAtLoc(node, this.getNodeIndexLocation(node.getIndex()), true);
}

/**
 * Animate (re)creating and adding node's nodeElement at given node location.
 *
 * @public
 * @param {btv.BinaryTreeNode} node Which node will be displayed on his normal location.
 * @param {btv.BinaryTreeNode|Number} nodeAt
 */
btv.Visualiser.prototype.animateAddNodeElemAt = function(node, nodeAt) {
    this.animateShowNodeElemAtLoc(node, this.getNodeIndexLocation(nodeAt), false);
}

/**
 * Animate (re)creating and showing node's nodeElement at given node location.
 *
 * @public
 * @param {btv.BinaryTreeNode} node Which node will be displayed on his normal location.
 * @param {btv.BinaryTreeNode|Number} nodeAt
 */
btv.Visualiser.prototype.animateShowNodeElemAt = function(node, nodeAt) {
    this.animateShowNodeElemAtLoc(node, this.getNodeIndexLocation(nodeAt), true);
}

/**
 * Animate (re)creating and adding node's nodeElement at given node location.
 *
 * @public
 * @param {btv.BinaryTreeNode} node Which node will be displayed on given location.
 * @param {btv.BinaryTreeNode|Number} nodeAt
 */
btv.Visualiser.prototype.animateAddAssistNodeElemAt = function(node, nodeAt) {
    this.animateShowStepElemAtLoc(node, this.getNodeIndexLocation(nodeAt), false);
}

/**
 * Animate (re)creating and showing node's nodeElement at given node location.
 *
 * @public
 * @param {btv.BinaryTreeNode} node Which node will be displayed on given location.
 * @param {btv.BinaryTreeNode|Number} nodeAt
 */
btv.Visualiser.prototype.animateShowAssistNodeElemAt = function(node, nodeAt) {
    this.animateShowStepElemAtLoc(node, this.getNodeIndexLocation(nodeAt), true);
}

/**
 * Animate (re)creating and adding node's nodeElement next to given node location.
 *
 * @public
 * @param {btv.BinaryTreeNode} node Which node will be displayed.
 * @param {btv.BinaryTreeNode|Number} nodeNextTo The node will be displayed next to this node.
 */
btv.Visualiser.prototype.animateAddNodeElemNextTo = function(node, nodeNextTo) {
    this.animateShowNodeElemAtLoc(node, this.getNextToNodeLocation(nodeNextTo), false);
}

/**
 * Animate (re)creating and showing node's nodeElement next to given node location.
 *
 * @public
 * @param {btv.BinaryTreeNode} node Which node will be displayed.
 * @param {btv.BinaryTreeNode|Number} nodeNextTo A node or an index of a node next to which the first node will be displayed.
 */
btv.Visualiser.prototype.animateShowNodeElemNextTo = function(node, nodeNextTo) {
    this.animateShowNodeElemAtLoc(node, this.getNextToNodeLocation(nodeNextTo), true);
}

/**
 * Animate (re)creating and adding node's nodeElement next to given node location.
 *
 * @public
 * @param {btv.BinaryTreeNode} node Which node will be displayed.
 * @param {btv.BinaryTreeNode|Number} nodeNextTo A node or an index of a node next to which the first node will be displayed.
 */
btv.Visualiser.prototype.animateAddAssistNodeElemNextTo = function(node, nodeNextTo) {
    this.animateShowStepElemAtLoc(node, this.getNextToNodeLocation(nodeNextTo), false);
}

/**
 * Animate (re)creating and showing node's nodeElement next to given node location.
 *
 * @public
 * @param {btv.BinaryTreeNode} node Which node will be displayed.
 * @param {btv.BinaryTreeNode|Number} nodeNextTo A node or an index of a node next to which the first node will be displayed.
 */
btv.Visualiser.prototype.animateShowAssistNodeElemNextTo = function(node, nodeNextTo) {
    this.animateShowStepElemAtLoc(node, this.getNextToNodeLocation(nodeNextTo), true);
}

/**
 * Animate swapping given nodes.
 *
 * @public
 * @param {btv.BinaryTreeNode} node1
 * @param {btv.BinaryTreeNode} node2
 */
btv.Visualiser.prototype.animateSwapNodeElems = function(node1, node2) {
    var visualiser = this; // temporary reference becouse of anonymous functions
    var tmp = {}; // temporary object to hold variables
    
    var animator = new jsgl.util.Animator();
    this.animation.add(animator);
    
    animator.addStartListener(function() {
        node1.nodeElement.setZIndex(btv.elements.maxZIndex);
        node2.nodeElement.setZIndex(btv.elements.maxZIndex);
        
        tmp.point1 = node1.nodeElement.getLocation();
        tmp.point2 = node2.nodeElement.getLocation();
   
        tmp.direction = tmp.point2.subtract(tmp.point1);
        var time = Math.sqrt(tmp.direction.getX()*tmp.direction.getX() + tmp.direction.getY()*tmp.direction.getY())/visualiser.moveSpeed; 
                
        animator.setFps(visualiser.animationFPS);
        animator.setDuration(time);
    });
    
    animator.addStepListener(function(t) {
        tmp.newLocation1 = new jsgl.Vector2D(tmp.point1.getX() + t*tmp.direction.getX(), tmp.point1.getY() + t*tmp.direction.getY());
        tmp.newLocation2 = new jsgl.Vector2D(tmp.point2.getX() - t*tmp.direction.getX(), tmp.point2.getY() - t*tmp.direction.getY());
            
        node1.nodeElement.setLocation(tmp.newLocation1);
        node2.nodeElement.setLocation(tmp.newLocation2);
    });
    
    animator.addEndListener(function() { // swap edges
        
        var tmp;
        tmp = node1.edgeElement;
        node1.edgeElement = node2.edgeElement;
        node2.edgeElement = tmp;

        node1.nodeElement.setZIndex(btv.elements.NodeElement.zIndex);
        node2.nodeElement.setZIndex(btv.elements.NodeElement.zIndex);
    });
}


/**
 * Animate moving given nodes' nodeElements and edgeElement to their index locations.
 *
 * @public
 * @param {btv.BinaryTreeNode[]} nodes
 */
btv.Visualiser.prototype.animateMoveToIndexLoc = function(nodes) {
    var visualiser = this; // temporary reference becouse of anonymous functions
    var tmp = {}; // temporary object to hold variables
    
    tmp.startPoint = new Array();
    tmp.direction = new Array();
    tmp.time = 0;
    
    var animator = new jsgl.util.Animator();
    this.animation.add(animator);

    animator.setFps(visualiser.animationFPS);
        
    animator.addStartListener(function() {
        var time;
        for(var i = 0; i < nodes.length; i++) {
            // maximalize z-index
            nodes[i].nodeElement.setZIndex(btv.elements.maxZIndex);
            if(visualiser.panel.containsElement(nodes[i].edgeElement)) {
                nodes[i].edgeElement.setZIndex(btv.elements.maxZIndex);
            }
            
            tmp.startPoint[i] = nodes[i].nodeElement.getLocation();
            tmp.endPoint = visualiser.getNodeIndexLocation(nodes[i].getIndex());
            tmp.direction[i] = tmp.endPoint.subtract(tmp.startPoint[i]);
            
            // same speed -> time of animation depend on distance, t = s/v
            time = Math.sqrt(tmp.direction[i].getX()*tmp.direction[i].getX() + tmp.direction[i].getY()*tmp.direction[i].getY())/visualiser.moveSpeed; 
            tmp.time = Math.max(tmp.time, time);
        }
        animator.setDuration(tmp.time);
    });
        
    animator.addStepListener(function(t) {
        for(var i = 0; i < nodes.length; i++) {
            
            tmp.newLocation = new jsgl.Vector2D(tmp.startPoint[i].getX() + t*tmp.direction[i].getX(), tmp.startPoint[i].getY() + t*tmp.direction[i].getY());
            nodes[i].nodeElement.setLocation(tmp.newLocation);

            if(visualiser.panel.containsElement(nodes[i].edgeElement)) {
                nodes[i].edgeElement.setStartEndNode(nodes[i].getParent(), nodes[i]);
            }
        } 
    });
    
    animator.addEndListener(function() {
        // set z-index to normal
        for(var i = 0; i < nodes.length; i++) {
            nodes[i].nodeElement.setZIndex(btv.elements.EdgeElement.zIndex);
            if(visualiser.panel.containsElement(nodes[i].edgeElement)) {
                nodes[i].edgeElement.setZIndex(btv.elements.EdgeElement.zIndex);    
            }
        }
    });
}

/**
 * Animate moving given node's nodeElement to given location.
 *
 * @private
 * @param {btv.BinaryTreeNode} node
 * @param {jsgl.Vector2D} location
 */
btv.Visualiser.prototype.animateMoveAtLoc = function(node, location) {
    var visualiser = this; // temporary reference becouse of anonymous functions
    var tmp = {}; // temporary object to hold variables
    
    var animator = new jsgl.util.Animator();
    this.animation.add(animator);
    
    animator.setFps(visualiser.animationFPS);
        
    animator.addStartListener(function() {
        node.nodeElement.setZIndex(btv.elements.maxZIndex);
        
        tmp.startPoint = node.nodeElement.getLocation();
        tmp.endPoint = location;
        tmp.direction = tmp.endPoint.subtract(tmp.startPoint);

        // same speed -> time of animation depend on distance, t = s/v
        var time = Math.sqrt(tmp.direction.getX()*tmp.direction.getX() + tmp.direction.getY()*tmp.direction.getY())/visualiser.moveSpeed; 
        animator.setDuration(time);
    });
        
    animator.addStepListener(function(t) {
        tmp.newLocation = new jsgl.Vector2D(tmp.startPoint.getX() + t*tmp.direction.getX(), tmp.startPoint.getY() + t*tmp.direction.getY());
        node.nodeElement.setLocation(tmp.newLocation);
    });
    
    animator.addEndListener(function() {
        node.nodeElement.setZIndex(btv.elements.NodeElement.zIndex); 
    });
}

/**
 * Animate moving given node's nodeElement to given location.
 *
 * @public
 * @param {btv.BinaryTreeNode} node
 * @param {btv.BinaryTreeNode|Number} nodeNextTo A node or an index of a node
 */
btv.Visualiser.prototype.animateMoveNextTo = function(node, nodeNextTo) {
    this.animateMoveAtLoc(node, this.getNextToNodeLocation(nodeNextTo));
}

/**
 * Animate moving given node's nodeElement next to given node location.
 *
 * @public
 * @param {btv.BinaryTreeNode} node
 * @param {btv.BinaryTreeNode|Number} nodeTo A node or an index of a node
 */
btv.Visualiser.prototype.animateMoveTo = function(node, nodeTo) {
    this.animateMoveAtLoc(node, this.getNodeIndexLocation(nodeTo));
}

/**
 * Animate moving given node's nodeElement next to array location.
 *
 * @public
 * @param {btv.BinaryTreeNode} node
 */
btv.Visualiser.prototype.animateMoveNextToArrayElem = function(node) {
    var visualiser = this; // temporary reference becouse of anonymous functions
    var tmp = {}; // temporary object to hold variables
    
    var animator = new jsgl.util.Animator(); 
    this.animation.add(animator);
    
    animator.setFps(visualiser.animationFPS);
        
    animator.addStartListener(function() {
        node.nodeElement.setZIndex(btv.elements.maxZIndex);
        
        tmp.startPoint = node.nodeElement.getLocation();
        tmp.endPoint = visualiser.arrayElem.getLocation().subtract(new jsgl.Vector2D(0, 2*visualiser.circleRadius));
        tmp.direction = tmp.endPoint.subtract(tmp.startPoint);

        // same speed -> time of animation depend on distance, t = s/v
        var time = Math.sqrt(tmp.direction.getX()*tmp.direction.getX() + tmp.direction.getY()*tmp.direction.getY())/visualiser.moveSpeed; 
        animator.setDuration(time);
    });
        
    animator.addStepListener(function(t) {
        tmp.newLocation = new jsgl.Vector2D(tmp.startPoint.getX() + t*tmp.direction.getX(), tmp.startPoint.getY() + t*tmp.direction.getY());
        node.nodeElement.setLocation(tmp.newLocation);
    });
    
    animator.addEndListener(function() {
        node.nodeElement.setZIndex(btv.elements.NodeElement.zIndex); 
    });
}

/**
 * Animate (re)creating and adding node's edgeElement.
 * 
 * @public
 * @param {btv.BinaryTreeNode} node
 */
btv.Visualiser.prototype.animateAddEdgeElem = function(node) {
    var visualiser = this;
    var tmp = {};

    tmp.parent = node.getParent();
    tmp.isRoot = node.isRoot();
    
    var animator = new jsgl.util.Animator();
    this.animation.add(animator);
        
    animator.addStartListener(function() {
        animator.setDuration(1);
        
        // remove old edgeElement from panel if exists
        visualiser.removeElement(node.edgeElement);

        if(!tmp.isRoot) { // root has no parent so no edge
            node.edgeElement = visualiser.createEdgeElement(tmp.parent, node);
            visualiser.addElement(node.edgeElement);
        }
    });
}

/**
 * Animate (re)creating and adding an arrayElement.
 * 
 * @public
 * @param {Number} length
 */
btv.Visualiser.prototype.animateAddArrayElem = function(length) {
    var visualiser = this;
    
    var animator = new jsgl.util.Animator();
    this.animation.add(animator);
    
    animator.addStartListener(function() {
        animator.setDuration(1);
        
        // remove old edgeElement from panel if exists
        visualiser.removeElement(visualiser.arrayElem);
        
        visualiser.arrayElem = visualiser.createArrayElement(length);
        visualiser.addElement(visualiser.arrayElem);
    });
}

/**
 * Animate removing an arrayElement.
 * 
 * @public
 */
btv.Visualiser.prototype.animateRemoveArrayElem = function() {
    var visualiser = this;
    
    var animator = new jsgl.util.Animator();
    this.animation.add(animator);

    animator.addStartListener(function() {
        animator.setDuration(1);
        
        visualiser.removeElement(visualiser.arrayElem);
        visualiser.arrayElem = null;
    });
}

/**
 * Animate (re)creating and showing a comparisonSignElement.
 *
 * @public
 * @param {btv.BinaryTreeNode} node1 Node on the left/top - the moving one.
 * @param {Boolean|Number} isGreater True if node1 is greater than or equal to node2,  false if is smaller. 1 if is greater, 0 if is equal, -1 if is smaller.
 * @param {btv.BinaryTreeNode} node2 Node on the right/botton - the static one.
 */
btv.Visualiser.prototype.animateShowComparSign = function(node1, isGreater, node2) {
    var visualiser = this;
    var tmp = {};

    var animator = new jsgl.util.Animator();
    this.animation.add(animator);

    animator.addStartListener(function() {
        animator.setDuration(visualiser.stepDuration);
        
        var labelText;
        if(typeof(isGreater) == "boolean") {
            labelText = isGreater ? ">=" : "<";
        }
        else {
            if(isGreater > 0) {
                labelText = ">";
            } else if(isGreater < 0) {
                labelText = "<";
            } else {
                labelText = "=";
            }
        }
        
        var location = new jsgl.Vector2D(           
            (node1.nodeElement.getX() + node2.nodeElement.getX())/2,
            (node1.nodeElement.getY() + node2.nodeElement.getY())/2);
            
        tmp.comparisonSignElem = visualiser.createComparisonSignElement(labelText, location);
        
        visualiser.addElement(tmp.comparisonSignElem);
    });
        
    animator.addEndListener(function() {
        visualiser.removeElement(tmp.comparisonSignElem);
    });
}

/**
 * Animate showing of removing a nodeElement and an edgeElement.
 * 
 * @public
 * @param {btv.BinaryTreeNode} node
 */
btv.Visualiser.prototype.animateShowRemoveNode = function(node) {
    var visualiser = this;
    var tmp = {};
    
    var animator = new jsgl.util.Animator();
    this.animation.add(animator);
    
    if(node.edgeElement != null) {
        tmp.startParentEdgeOpacity = node.edgeElement.getElementAt(0).getStroke().getOpacity();
    }
    if(node.getLeft() != null) {
        tmp.hadLeft = true;
        tmp.left = node.getLeft();
        tmp.startLeftEdgeOpacity = node.getLeft().edgeElement.getElementAt(0).getStroke().getOpacity();
    }
    if(node.getRight() != null) {
        tmp.hadRight = true;
        tmp.right = node.getRight();
        tmp.startRightEdgeOpacity = node.getRight().edgeElement.getElementAt(0).getStroke().getOpacity();
    }     
       
    animator.addStartListener(function() {
        animator.setDuration(visualiser.stepDuration);
               
        tmp.startStrokeOpacity = node.nodeElement.getElementAt(0).getStroke().getOpacity();
        tmp.startFillOpacity = node.nodeElement.getElementAt(0).getFill().getOpacity();
        tmp.startLabelOpacity = node.nodeElement.label.getOpacity();
    });
        
    animator.addStepListener(function(t) {
        if(node.edgeElement != null) {
            node.edgeElement.getElementAt(0).getStroke().setOpacity((1-t) * tmp.startParentEdgeOpacity);
            node.edgeElement.getElementAt(1).getStroke().setOpacity((1-t) * tmp.startParentEdgeOpacity);
            node.edgeElement.getElementAt(2).getStroke().setOpacity((1-t) * tmp.startParentEdgeOpacity);
        }
        if(tmp.hadLeft == true) {
            tmp.left.edgeElement.getElementAt(0).getStroke().setOpacity((1-t) * tmp.startLeftEdgeOpacity);
            tmp.left.edgeElement.getElementAt(1).getStroke().setOpacity((1-t) * tmp.startLeftEdgeOpacity);
            tmp.left.edgeElement.getElementAt(2).getStroke().setOpacity((1-t) * tmp.startLeftEdgeOpacity);
        }
        if(tmp.hadRight == true) {
            tmp.right.edgeElement.getElementAt(0).getStroke().setOpacity((1-t) * tmp.startRightEdgeOpacity);
            tmp.right.edgeElement.getElementAt(1).getStroke().setOpacity((1-t) * tmp.startRightEdgeOpacity);
            tmp.right.edgeElement.getElementAt(2).getStroke().setOpacity((1-t) * tmp.startRightEdgeOpacity);
        }
        node.nodeElement.getElementAt(0).getStroke().setOpacity((1-t) * tmp.startStrokeOpacity);
        node.nodeElement.getElementAt(0).getFill().setOpacity((1-t) * tmp.startFillOpacity);
        node.nodeElement.label.setOpacity((1-t) * tmp.startLabelOpacity);
    });
        
    animator.addEndListener(function() {
        visualiser.removeNodeElements(node); // remove nodeElement, edgeElement
    });
}

/**
 * Animate removing a nodeElement and an edgeElement.
 * 
 * @public
 * @param {btv.BinaryTreeNode} node
 */
btv.Visualiser.prototype.animateRemoveNode = function(node) {
    var visualiser = this;
    
    var animator = new jsgl.util.Animator();
    this.animation.add(animator);
    
    animator.addStartListener(function() {
        animator.setDuration(1);
        
        // remove elements from panel
        visualiser.removeNodeElements(node);
    });
}

/**
 * Animate removing given elements.
 * 
 * @public
 * @param {Array<jsgl.elements.AbstractElement>}
 */
btv.Visualiser.prototype.animateRemoveElements = function(elements) {
    var visualiser = this;
    
    var animator = new jsgl.util.Animator();
    this.animation.add(animator);

    animator.addStartListener(function() {
        animator.setDuration(1);
        
        // remove elements from panel
        visualiser.removeElements(elements);
    });
}

/**
 * Animate removing given element.
 * 
 * @public
 * @param {jsgl.elements.AbstractElement}
 */
btv.Visualiser.prototype.animateRemoveElement = function(element) {
    var visualiser = this;
    
    var animator = new jsgl.util.Animator();
    this.animation.add(animator);

    animator.addStartListener(function() {
        animator.setDuration(1);
        
        // remove elements from panel
        visualiser.removeElement(element);
    });
}

/**
 * Animate changing (or showing of changing) node's nodeElement.
 * 
 * @public
 * @param {btv.BinaryTreeNode} node
 * @param {String} text
 * @param {Boolean} struckThrough
 * @param {Boolean} show
 */
btv.Visualiser.prototype.animateChangeAssistNodeShowParam = function(node, text, struckThrough, show) {
    var visualiser = this;
    
    var animator = new jsgl.util.Animator();
    this.animation.add(animator);
    
    animator.addStartListener(function() {
        if(show === false) {
            animator.setDuration(1);
        } else {
            animator.setDuration(visualiser.stepDuration);
        }
        
        node.nodeElement.label.setText(text);
        node.nodeElement.label.setStruckThrough(struckThrough);
    });
}

/**
 * Animate showing of changing node's nodeElement.
 * 
 * @public
 * @param {btv.BinaryTreeNode} node
 * @param {String} text
 * @param {Boolean} struckThrough
 */
btv.Visualiser.prototype.animateShowChangeAssistNode = function(node, text, struckThrough) {
    this.animateChangeAssistNodeShowParam(node, text, struckThrough, true);
}

/**
 * Animate changing node's nodeElement.
 * 
 * @public
 * @param {btv.BinaryTreeNode} node
 * @param {String} text
 * @param {Boolean} struckThrough
 */
btv.Visualiser.prototype.animateChangeAssistNode = function(node, text, struckThrough) {
    this.animateChangeAssistNodeShowParam(node, text, struckThrough, false);
}

/**
 * Animate showing of inserting to arrayElement.
 * 
 * @public
 * @param {btv.BinaryTreeNode} node
 * @param {Number} index
 */
btv.Visualiser.prototype.animateShowInsertToArrayElem = function(node, index) {
    var visualiser = this;
    
    var animator = new jsgl.util.Animator();
    this.animation.add(animator);
    
    animator.addStartListener(function() {
        animator.setDuration(visualiser.stepDuration);
        
        if(node == null) {
            visualiser.arrayElem.setTextAt(index, "n");
        } else {
            visualiser.arrayElem.setTextAt(index, node.getValue());
        }
    });
}

/**
 * Animate
 * 
 * @private
 * @param {btv.BinaryTreeNode} node
 * @param {Boolean} show
 */
btv.Visualiser.prototype.animateSelectNodeShowParam = function(node, show) {
    var visualiser = this;
    
    var animator = new jsgl.util.Animator();
    this.animation.add(animator);
    
    animator.addStartListener(function() {
        if(show) {
            animator.setDuration(visualiser.stepDuration);
        } else {
            animator.setDuration(1);    
        }
        
        visualiser.setSelectedNode(node);
    });
}

/**
 * Animate showing of selecting of a given node.
 * 
 * @public
 * @param {btv.BinaryTreeNode} node
 */
btv.Visualiser.prototype.animateShowSelectNode = function(node) {    
    this.animateSelectNodeShowParam(node, true);
}

/**
 * Animate selecting of a given node.
 * 
 * @public
 * @param {btv.BinaryTreeNode} node
 */
btv.Visualiser.prototype.animateSelectNode = function(node) {
    this.animateSelectNodeShowParam(node, false);
}

/**
 * Animate showing the tree.
 * 
 * @public
 * @param {Number} 
 */
btv.Visualiser.prototype.animateShowTree = function(ratio) {
    var visualiser = this;
    
    if(ratio == null) {
        ratio = 1;
    }
    
    var animator = new jsgl.util.Animator();
    this.animation.add(animator);
    
    animator.addStartListener(function() {
        animator.setDuration(ratio * visualiser.stepDuration);    
    });
}

/**
 * Animate redrawing given tree.
 * 
 * @public
 * @param {btv.BinaryTree} tree
 */
btv.Visualiser.prototype.animateRedrawTree = function(tree) {
    var visualiser = this;
    
    var animator = new jsgl.util.Animator();
    this.animation.add(animator);
    
    animator.addStartListener(function() {
        animator.setDuration(1);
        
        visualiser.redrawTree(tree);
    });
}

/**
 * Start animation, that create new btv.AnimatorsArrayList object and fire startAnimationListeners of given algorithm.
 * 
 * @public
 * @param {btv.AbstractAlgorithm} algorithm This algorithm's start animation chain listeners will be invoked
 */
btv.Visualiser.prototype.animateStart = function(algorithm) {
    
    // it is just subalgorithm not a start of new algorithm
    if(algorithm.isSubalgorithm) {
        return; 
    }

    this.animation = new btv.AnimatorsArrayList();  

    var animator = new jsgl.util.Animator();
    this.animation.add(animator);

    animator.addStartListener(function() {
        animator.setDuration(1);
        
        algorithm.fireStartAnimationListeners();
    });
}

/**
 * End animation, that fire endAnimationListeners of given algorithm.
 * 
 * @public
 * @param {btv.AbstractAlgorithm} algorithm This algorithm's end animation chain listeners will be invoked
 */
btv.Visualiser.prototype.animateEnd = function(algorithm) {
    
    // it is subalgorithm not a start of new algorithm
    if(algorithm.isSubalgorithm) {
        return; 
    }
    
    var animator = new jsgl.util.Animator();
    this.animation.add(animator);
    
    animator.addStartListener(function() {
        animator.setDuration(1);
    });
    
    animator.addEndListener(function() {
        
        algorithm.fireEndAnimationListeners();
    });
}



////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////



/**
 * NodeElement click listener - event handler.
 * 
 * @private 
 * @param {Object} eventArgs 
 */
btv.Visualiser.prototype.selectNodeListener = function(eventArgs) {
    var node = eventArgs.getSourceElement().node;
    
    if(node === this.getSelectedNode()) { // already selected => deselect
        this.setSelectedNode(null);
    } else {
        this.setSelectedNode(node);
    }
}

/**
 * @public
 * @param {btv.BinaryTreeNode} node
 */
btv.Visualiser.prototype.setSelectedNode = function(node) {

    if(this.selectedNode !== null && this.selectedNode === node) { // already selected
        return;
    }
    
    if(this.selectedNode !== null) { // deselect previous
        this.selectedNode.nodeElement.circle.setStroke(jsgl.util.clone(this.circleStroke));
    }
    
    if(node !== null) { // select given
        node.nodeElement.circle.setStroke(jsgl.util.clone(this.selectedCircleStroke));
    }
    
    this.selectedNode = node;
}

/**
 * @public
 * @returns {btv.BinaryTreeNode} selected node or null
 */
btv.Visualiser.prototype.getSelectedNode = function() {
    return this.selectedNode;
}

/**
 * Safely add given jsglElements to jsglPanel.
 * 
 * @public
 * @param {jsgl.elements.AbstractElement[]} elements Array of jsglElements to add to jsglPanel.
 * @return {Number} Return number of actually added elements.
 */ 
btv.Visualiser.prototype.addElements = function(elements) {   
    if(elements == null) { // null or undefined
        return 0;
    }
    
    var count = 0;
    for(var i = 0; i < elements.length; i++) {
        if(elements[i] == null) {
            continue; // skip null or undefined element
        }
        
        if(!this.panel.containsElement(elements[i])) {
            this.panel.addElement(elements[i]); // add element if is not contained in panel
            count++;
        }
    }
    
    return count;
}

/**
 * Safely add given jsglElement to jsglPanel.
 * 
 * @public
 * @param {jsgl.elements.AbstractElement} element A jsglElements to add.
 * @return {Number} Return number of actually added elements.
 */ 
btv.Visualiser.prototype.addElement = function(element) {
    return this.addElements([element]);
}

/**
 * Securely add all jsglElements of given node to jsglPanel.
 * 
 * @public
 * @param {btv.BinaryTree} node
 * @return {Number} Return number of actually added elements.
 */ 
btv.Visualiser.prototype.addNodeElements = function(node) {
    if(node == null) { 
        return 0; // do nothing for null or undefined node
    }
    
    // @warning add elements here if node is composed of more than that elements
    return this.addElements([node.nodeElement, node.edgeElement]);
}

/**
 * Safely remove given jsglElements added to jsglPanel.
 * 
 * @public
 * @param {jsgl.elements.AbstractElement[]} elements Array of jsglElements to remove.
 * @return {Number} Return number of actually removed elements.
 */ 
btv.Visualiser.prototype.removeElements = function(elements) {   
    if(elements == null) { // null or undefined
        return 0;
    }
    
    var count = 0;
    for(var i = 0; i < elements.length; i++) {
        if(elements[i] == null) {
            continue; // skip null or undefined element
        }
        
        if(this.panel.containsElement(elements[i])) {
            this.panel.removeElement(elements[i]); // remove element if is contained in panel
            count++;
        }
    }
    
    return count;
}

/**
 * Safely remove given jsglElement from jsglPanel.
 * 
 * @public
 * @param {jsgl.elements.AbstractElement} element A jsglElements to remove.
 * @return {Number} Return number of actually removed elements.
 */ 
btv.Visualiser.prototype.removeElement = function(element) {
    return this.removeElements([element]);
}

/**
 * Securely remove all jsglElements added to jsglPanel referenced from the node.
 * 
 * @public
 * @param {btv.BinaryTree} node
 * @return {Number} Return number of actually removed elements.
 */ 
btv.Visualiser.prototype.removeNodeElements = function(node) { 
    if(node == null) { 
        return 0; // do nothing for null or undefined node
    }
    
    // @warning add elements here if node is composed of more than that elements
    return this.removeElements([node.nodeElement, node.edgeElement]);
}

/**
 * @private
 * @param {btv.BinaryTreeNode|Number} node A node or index of a node.
 * @returns {jsgl.Vectro2D}
 */
btv.Visualiser.prototype.getNodeIndexLocation = function(node) {
    
    if(node instanceof btv.BinaryTreeNode) {
        node = node.getIndex();
    }
    var n = 0;
    
    // number of row
    for(var i = 0; node >= n; i++) { 
        n += Math.pow(2,i);
    }
    n -= Math.pow(2, i-1); // correction
    
    // number of column
    var j = node - n + 1;
    j = 1 + (j-1)*2; // recalculated
    
    return new jsgl.Vector2D(j/Math.pow(2, i) * this.width, i * this.verticalSpacing);
}

/**
 * @private
 * @param {btv.BinaryTreeNode|Number} node A node or an index of a node.
 * @returns {jsgl.Vector2D}  
 */
btv.Visualiser.prototype.getNextToNodeLocation = function(node) {
    return this.getNodeIndexLocation(node).subtract(new jsgl.Vector2D(0, this.circleRadius + this.verticalSpacing/2));
}

/**
 * @public
 * @param {btv.BinaryTree} tree
 */
btv.Visualiser.prototype.redrawTree = function(tree) {
    this.panel.clear();
    this.setSelectedNode(null);
    
    var node = tree.getRoot();
    
    if(node === null) {
        return;
    }
    
    node.nodeElement = this.createNodeElement(node, this.getNodeIndexLocation(node));
    this.addElement(node.nodeElement);
    
    this.redrawNodeRec(node.getLeft());
    this.redrawNodeRec(node.getRight());
    
    if(btv.controller.returnedValue != undefined) {
        if(btv.controller.returnedValue instanceof btv.BinaryTreeNode) {
            this.setSelectedNode(btv.controller.returnedValue);
        }
        // else if(btv.controller.returnedValue instanceof Array) {
        else if(this.arrayElem != null) {
            this.addElement(this.arrayElem);
        
            var array = new Array();
            for(var i = 0; i < btv.controller.returnedValue.length; i++) {
                if(btv.controller.returnedValue[i] == null) {
                    array.push("n");
                } else {
                    array.push(btv.controller.returnedValue[i].getValue());
                }
            }
            this.arrayElem.setTextAll(array);
        }
    }
}

/**
 * @private
 * @param {btv.BinaryTreeNode} node
 */
btv.Visualiser.prototype.redrawNodeRec = function(node) {
    if(node == null) {
        return;
    }
    
    node.nodeElement = this.createNodeElement(node, this.getNodeIndexLocation(node));
    node.edgeElement = this.createEdgeElement(node.getParent(), node); // has to have parent, root is recreated and readed in redrawTree
    
    this.addNodeElements(node);
    
    this.redrawNodeRec(node.getLeft());
    this.redrawNodeRec(node.getRight());
}


////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////



/**
 * @class Visualiser that animates a balanced search tree step by step.
 * Keys slide from their previous places to the new ones, then the step is shown with its description.
 * A searched key is shown as a token above the node it is compared with.
 *
 * @constructor
 * @abstract
 * @param {jsgl.Panel} panel
 * @extends btv.Visualiser
 */
btv.StepVisualiser = function(panel) {
    btv.Visualiser.call(this, panel);

    this.topMargin = 2.4*this.circleRadius;
    this.bottomMargin = 40;
    this.sideMargin = 20;

    this.scene = null;

    this.highlightFill = new jsgl.fill.SolidFill();
    this.highlightFill.setColor("#ffe08a");

    this.tokenFill = new jsgl.fill.SolidFill();
    this.tokenFill.setColor("#ffffff");

    this.redColor = "#c62828";
}
btv.StepVisualiser.jsglExtend(btv.Visualiser);

btv.StepVisualiser.prototype.animateDrawStep = function(snapshot, message) {
    var visualiser = this;
    var tmp = {};

    var mover = new jsgl.util.Animator();
    mover.setFps(this.animationFPS);
    this.animation.add(mover);

    mover.addStartListener(function() {
        tmp.scene = visualiser.layout(snapshot);
        tmp.move = visualiser.startMove(visualiser.scene, tmp.scene, message);
        mover.setDuration(tmp.move.duration);
    });

    mover.addStepListener(function(t) {
        visualiser.stepMove(tmp.move, t);
    });

    var holder = new jsgl.util.Animator();
    this.animation.add(holder);

    holder.addStartListener(function() {
        holder.setDuration(visualiser.stepDuration);
        visualiser.drawScene(tmp.scene, message);
    });
}

btv.StepVisualiser.prototype.redrawTree = function(tree) {
    this.drawScene(this.layout(tree.toObject()), "");
}

/**
 * Draws the keys and edges at their previous places and returns what has to move.
 *
 * @private
 */
btv.StepVisualiser.prototype.startMove = function(from, to, message) {
    var previous = {};
    var i;

    if(from !== null) {
        for(i = 0; i < from.items.length; i++) {
            previous[from.items[i].id] = from.items[i];
        }
        if(from.token !== null) {
            previous[from.token.id] = from.token;
        }
    }

    var items = to.token === null ? to.items : to.items.concat([to.token]);
    var entries = [];
    var distance = 0;

    for(i = 0; i < items.length; i++) {
        var start = previous[items[i].id] || items[i];
        distance = Math.max(distance, Math.sqrt((items[i].x - start.x)*(items[i].x - start.x) + (items[i].y - start.y)*(items[i].y - start.y)));
        entries.push({item: items[i], from: start});
    }

    if(distance <= 0.5) {
        return {entries: [], lines: [], duration: 1};
    }

    this.panel.clear();
    this.addMessage(message);

    for(i = 0; i < entries.length; i++) {
        var item = entries[i].item;
        entries[i].element = item === to.token ? this.createToken(item) : this.createItem(item, to);
        this.panel.addElement(entries[i].element);
    }

    var lines = [];
    for(i = 0; i < to.edges.length; i++) {
        lines.push({edge: to.edges[i], line: this.addLine(to.edges[i])});
    }

    var move = {entries: entries, lines: lines, duration: distance/this.moveSpeed};
    this.stepMove(move, 0);
    return move;
}

/**
 * Places the moving keys and their edges at time t of the move.
 *
 * @private
 * @param {Object} move
 * @param {Number} t From 0 to 1.
 */
btv.StepVisualiser.prototype.stepMove = function(move, t) {
    var current = {};
    var i;

    for(i = 0; i < move.entries.length; i++) {
        var e = move.entries[i];
        var location = new jsgl.Vector2D(e.from.x + t*(e.item.x - e.from.x), e.from.y + t*(e.item.y - e.from.y));
        e.element.setLocation(location);
        current[e.item.id] = location;
    }

    for(i = 0; i < move.lines.length; i++) {
        var edge = move.lines[i].edge;
        var a = current[edge.from.id];
        var b = current[edge.to.id];
        move.lines[i].line.setStartPointXY(a.getX() + edge.fromOffset.x, a.getY() + edge.fromOffset.y);
        move.lines[i].line.setEndPointXY(b.getX() + edge.toOffset.x, b.getY() + edge.toOffset.y);
    }
}

btv.StepVisualiser.prototype.drawScene = function(scene, message) {
    this.panel.clear();
    this.addMessage(message);
    for(var e = 0; e < scene.edges.length; e++) {
        var edge = scene.edges[e];
        var line = this.addLine(edge);
        line.setStartPointXY(edge.from.x + edge.fromOffset.x, edge.from.y + edge.fromOffset.y);
        line.setEndPointXY(edge.to.x + edge.toOffset.x, edge.to.y + edge.toOffset.y);
    }

    for(var i = 0; i < scene.items.length; i++) {
        var element = this.createItem(scene.items[i], scene);
        element.setLocation(new jsgl.Vector2D(scene.items[i].x, scene.items[i].y));
        this.panel.addElement(element);
    }

    var token = scene.token;
    if(token !== null) {
        var tokenElement = this.createToken(token);
        tokenElement.setLocation(new jsgl.Vector2D(token.x, token.y));
        this.panel.addElement(tokenElement);

        var sign = this.createComparisonSignElement(token.sign, new jsgl.Vector2D(token.x + 1.8*token.size, token.y));
        this.panel.addElement(sign);
    }

    this.scene = scene;
}

/**
 * Lays out the snapshot of a tree.
 *
 * @private
 * @returns {Object} Scene: items (keys with ids and locations), token (the searched key or null) and data for drawing edges.
 */
btv.StepVisualiser.prototype.layout = function(snapshot) {
    var scene = {items: [], edges: [], token: null};
    if(snapshot === null) {
        return scene;
    }

    var tokenAt = this.layoutTree(snapshot, scene);

    var used = {};
    for(var i = 0; i < scene.items.length; i++) {
        var id = "k:" + scene.items[i].key;
        while(used[id]) {
            id += "'";
        }
        used[id] = true;
        scene.items[i].id = id;
    }

    if(tokenAt !== null) {
        scene.token = {
            id: used["k:" + tokenAt.token.key] ? "token" : "k:" + tokenAt.token.key,
            key: tokenAt.token.key,
            sign: tokenAt.token.sign,
            size: tokenAt.size,
            x: tokenAt.x,
            y: tokenAt.top - tokenAt.size - 4
        };
    }

    return scene;
}

btv.StepVisualiser.prototype.levelSpacing = function(levels) {
    return Math.min(this.verticalSpacing, (this.height - this.topMargin - this.bottomMargin - this.circleRadius) / Math.max(levels, 1));
}

btv.StepVisualiser.prototype.addMessage = function(message) {
    var label = this.panel.createLabel();
    label.setText(message);
    label.setFontFamily("Arial");
    label.setFontSize(16);
    label.setLocationXY(this.sideMargin, this.height - this.bottomMargin/2);
    label.setVerticalAnchor(jsgl.VerticalAnchor.MIDDLE);
    this.panel.addElement(label);
}

/**
 * @param {Object} edge {from, fromOffset, to, toOffset, color, weight}, offsets are relative to the items.
 * @returns {jsgl.elements.LineElement}
 */
btv.StepVisualiser.prototype.addLine = function(edge) {
    var stroke = new jsgl.stroke.SolidStroke();
    stroke.setColor(edge.color);
    stroke.setWeight(edge.weight);
    var line = this.panel.createLine();
    line.setStroke(stroke);
    line.setZIndex(0);
    this.panel.addElement(line);
    return line;
}

btv.StepVisualiser.edge = function(from, fromOffsetX, fromOffsetY, to, toOffsetX, toOffsetY, color, weight) {
    return {
        from: from,
        fromOffset: {x: fromOffsetX, y: fromOffsetY},
        to: to,
        toOffset: {x: toOffsetX, y: toOffsetY},
        color: color,
        weight: weight
    };
}

btv.StepVisualiser.prototype.createLabel = function(text, size, width) {
    var label = this.panel.createLabel();
    label.setText(text);
    label.setFontFamily("Arial");
    label.setFontSize(Math.min(size, 1.6*width/String(text).length));
    label.setLocationXY(0, 0);
    label.setHorizontalAnchor(jsgl.HorizontalAnchor.CENTER);
    label.setVerticalAnchor(jsgl.VerticalAnchor.MIDDLE);
    label.setZIndex(2);
    return label;
}

btv.StepVisualiser.prototype.createGroup = function(shape, label) {
    var group = this.panel.createGroup();
    group.setZIndex(btv.elements.NodeElement.zIndex);
    group.addElement(shape);
    group.addElement(label);
    return group;
}

btv.StepVisualiser.prototype.createToken = function(token) {
    var circle = this.panel.createCircle();
    circle.setCenterLocationXY(0, 0);
    circle.setRadius(token.size);
    circle.setStroke(jsgl.util.clone(this.circleStroke));
    circle.setFill(jsgl.util.clone(this.tokenFill));
    circle.setZIndex(1);

    var group = this.createGroup(circle, this.createLabel(token.key, 0.8*token.size, 1.7*token.size));
    group.setZIndex(btv.elements.StepElement.zIndex);
    return group;
}

/**
 * @abstract
 * @returns {Object} The node with the token {token, x, top, size} or null.
 */
btv.StepVisualiser.prototype.layoutTree = function(snapshot, scene) {
    throw new btv.AlgorithmException("Abstract function");
}

btv.StepVisualiser.prototype.createItem = function(item, scene) {
    throw new btv.AlgorithmException("Abstract function");
}




////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////



/**
 * @class Draws a left-leaning red-black tree, nodes are placed by their inorder rank.
 *
 * @constructor
 * @param {jsgl.Panel} panel
 * @extends btv.StepVisualiser
 */
btv.RedBlackVisualiser = function(panel) {
    btv.StepVisualiser.call(this, panel);
}
btv.RedBlackVisualiser.jsglExtend(btv.StepVisualiser);

btv.RedBlackVisualiser.prototype.layoutTree = function(root, scene) {
    var nodes = [];
    var levels = 0;
    var collect = function(node, depth, parent) {
        if(node === null) {
            return;
        }
        var item = {key: node.key, red: node.red, highlighted: node.highlighted, token: node.token, depth: depth, parent: parent};
        collect(node.left, depth + 1, item);
        nodes.push(item);
        levels = Math.max(levels, depth + 1);
        collect(node.right, depth + 1, item);
    };
    collect(root, 0, null);

    var spacing = this.levelSpacing(levels);
    var columnWidth = (this.width - 2*this.sideMargin) / nodes.length;
    var radius = Math.min(this.circleRadius, 0.42*columnWidth, 0.35*spacing);
    var tokenAt = null;

    for(var i = 0; i < nodes.length; i++) {
        nodes[i].x = this.sideMargin + (i + 0.5)*columnWidth;
        nodes[i].y = this.topMargin + radius + nodes[i].depth*spacing;
        if(nodes[i].token !== null) {
            tokenAt = {token: nodes[i].token, x: nodes[i].x, top: nodes[i].y - radius, size: Math.min(0.7*this.circleRadius, radius)};
        }
    }

    scene.items = nodes;
    scene.radius = radius;

    for(var c = 0; c < nodes.length; c++) {
        if(nodes[c].parent !== null) {
            scene.edges.push(btv.StepVisualiser.edge(nodes[c].parent, 0, 0, nodes[c], 0, 0, nodes[c].red ? this.redColor : "#1d1b19", nodes[c].red ? 5 : 2));
        }
    }

    return tokenAt;
}

btv.RedBlackVisualiser.prototype.createItem = function(item, scene) {
    var stroke = jsgl.util.clone(this.circleStroke);
    if(item.red) {
        stroke.setColor(this.redColor);
    }

    var circle = this.panel.createCircle();
    circle.setCenterLocationXY(0, 0);
    circle.setRadius(scene.radius);
    circle.setStroke(stroke);
    circle.setFill(jsgl.util.clone(item.highlighted ? this.highlightFill : this.circleFill));
    circle.setZIndex(1);

    return this.createGroup(circle, this.createLabel(item.key, 0.75*scene.radius, 1.7*scene.radius));
}



////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////



/**
 * @class Draws a 2-3 tree. Leaves are placed side by side, an internal node is centered above its children.
 *
 * @constructor
 * @param {jsgl.Panel} panel
 * @extends btv.StepVisualiser
 */
btv.TwoThreeVisualiser = function(panel) {
    btv.StepVisualiser.call(this, panel);

    this.leafGap = 0.5;

    this.overflowFill = new jsgl.fill.SolidFill();
    this.overflowFill.setColor("#f6c1bb");

    // A node left without keys during a deletion, before it is repaired.
    this.emptyFill = new jsgl.fill.SolidFill();
    this.emptyFill.setColor("#d9d9d9");
}
btv.TwoThreeVisualiser.jsglExtend(btv.StepVisualiser);

btv.TwoThreeVisualiser.prototype.layoutTree = function(root, scene) {
    var nextLeft = 0;
    var levels = 0;
    var gap = this.leafGap;
    var markEmpty = function(node) {
        node.empty = node.keys.length === 0;
        if(node.empty) {
            node.keys = [""];
        }
        node.children.forEach(markEmpty);
    };
    markEmpty(root);

    var place = function(node, depth) {
        node.depth = depth;
        levels = Math.max(levels, depth + 1);
        if(node.children.length === 0) {
            node.center = nextLeft + node.keys.length/2;
            nextLeft += node.keys.length + gap;
            return;
        }
        for(var i = 0; i < node.children.length; i++) {
            place(node.children[i], depth + 1);
        }
        node.center = (node.children[0].center + node.children[node.children.length - 1].center)/2;
    };
    place(root, 0);

    var units = nextLeft - gap;
    var spacing = this.levelSpacing(levels);
    var keyWidth = Math.min(1.6*this.circleRadius, (this.width - 2*this.sideMargin) / units);
    var keyHeight = Math.min(1.4*this.circleRadius, 0.5*spacing);
    var offset = (this.width - units*keyWidth)/2;
    var visualiser = this;
    var tokenAt = null;

    scene.nodes = [];
    scene.keyWidth = keyWidth;
    scene.keyHeight = keyHeight;
    scene.spacing = spacing;

    var collect = function(node) {
        node.left = offset + (node.center - node.keys.length/2)*keyWidth;
        node.top = visualiser.topMargin + node.depth*spacing;
        node.x = offset + node.center*keyWidth;
        node.items = [];
        scene.nodes.push(node);

        if(node.token !== null) {
            tokenAt = {token: node.token, x: node.x, top: node.top, size: Math.min(0.7*visualiser.circleRadius, 0.45*keyWidth)};
        }

        for(var i = 0; i < node.children.length; i++) {
            if(i > 0) {
                visualiser.addKeyItem(scene, node, i - 1);
            }
            collect(node.children[i]);
        }
        if(node.empty && node.children.length > 0) {
            visualiser.addKeyItem(scene, node, 0);
        }
        for(var k = node.children.length === 0 ? 0 : node.keys.length; k < node.keys.length; k++) {
            visualiser.addKeyItem(scene, node, k);
        }
    };
    collect(root);

    var w = keyWidth/2;
    var h = keyHeight/2;
    for(var n = 0; n < scene.nodes.length; n++) {
        var node = scene.nodes[n];
        if(node.empty && node.children.length === 1) {
            var only = node.children[0];
            var onlyMiddle = Math.floor(only.keys.length/2);
            var onlyEven = only.keys.length % 2 === 0;
            scene.edges.push(btv.StepVisualiser.edge(
                node.items[0], 0, h,
                only.items[onlyEven ? onlyMiddle - 1 : onlyMiddle], onlyEven ? w : 0, -h,
                "#1d1b19", 2));
            continue;
        }
        for(var i = 0; i < node.children.length; i++) {
            var child = node.children[i];
            var last = i === node.keys.length;
            var middle = Math.floor(child.keys.length/2);
            var even = child.keys.length % 2 === 0;
            scene.edges.push(btv.StepVisualiser.edge(
                node.items[last ? i - 1 : i], last ? w : -w, h,
                child.items[even ? middle - 1 : middle], even ? w : 0, -h,
                "#1d1b19", 2));
        }
    }

    return tokenAt;
}

btv.TwoThreeVisualiser.prototype.addKeyItem = function(scene, node, k) {
    node.items[k] = {
        key: node.keys[k],
        fill: node.empty ? this.emptyFill : node.keys.length > 2 ? this.overflowFill : node.highlighted ? this.highlightFill : this.circleFill,
        x: node.left + (k + 0.5)*scene.keyWidth,
        y: node.top + scene.keyHeight/2
    };
    scene.items.push(node.items[k]);
}

btv.TwoThreeVisualiser.prototype.createItem = function(item, scene) {
    var cell = this.panel.createRectangle();
    cell.setLocationXY(0, 0);
    cell.setSizeWH(scene.keyWidth, scene.keyHeight);
    cell.setHorizontalAnchor(jsgl.HorizontalAnchor.CENTER);
    cell.setVerticalAnchor(jsgl.VerticalAnchor.MIDDLE);
    cell.setStroke(jsgl.util.clone(this.circleStroke));
    cell.setFill(jsgl.util.clone(item.fill));
    cell.setZIndex(1);

    return this.createGroup(cell, this.createLabel(item.key, Math.min(0.5*scene.keyWidth, 0.6*scene.keyHeight), 0.9*scene.keyWidth));
}
