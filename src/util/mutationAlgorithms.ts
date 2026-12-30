import { getContext } from '../context/Context';
import queueMutationRecord from '../mutation-observer/queueMutationRecord';
import { addTransientRegisteredObservers } from '../mutation-observer/RegisteredObservers';
import { throwHierarchyRequestError, throwNotFoundError } from './errorHelpers';
import {
	NodeType,
	isNodeOfType,
	isTextNode,
	isDocumentFragment,
	isElement,
	isCharacterDataNode,
	isDocument,
	isDocumentType,
} from './NodeType';
import {
	getNodeDocument,
	getNodeIndex,
	forEachInclusiveDescendant,
	determineLengthOfNode,
	getRootOfNode,
} from './treeHelpers';
import { insertIntoChildren, removeFromChildren } from './treeMutations';
import { createDocumentFragment, createTextNode } from './createNode';
import Document from '../Document';
import Element from '../Element';
import { ParentNode, ChildNode } from '../mixins';
import Node from '../Node';
import Range from '../Range';
import Text from '../Text';

// 4.2.3. Mutation algorithms

/**
 * To ensure pre-insert validity given node (a node), parent (a node), child (null or a node), and
 * childrenToExclude (a list of nodes):
 *
 * @param node              - Node to check
 * @param parent            - Parent to insert under
 * @param child             - Child to insert before, or null to insert at the end of parent
 * @param childrenToExclude - Children of parent to disregard, as the caller removes them
 */
function ensurePreInsertValidity(
	node: Node,
	parent: Node,
	child: Node | null,
	childrenToExclude: Node[]
): void {
	// 1. If parent is not a Document, DocumentFragment, or Element node, then throw a
	// HierarchyRequestError.
	if (
		!isNodeOfType(
			parent,
			NodeType.DOCUMENT_NODE,
			NodeType.DOCUMENT_FRAGMENT_NODE,
			NodeType.ELEMENT_NODE
		)
	) {
		throwHierarchyRequestError('parent must be a Document, DocumentFragment or Element node');
	}

	// 2. If node is a host-including inclusive ancestor of parent, then throw a
	// HierarchyRequestError.
	if (node.contains(parent)) {
		throwHierarchyRequestError('node must not be an inclusive ancestor of parent');
	}

	// 3. If child is non-null and its parent is not parent, then throw a NotFoundError.
	if (child && child.parentNode !== parent) {
		throwNotFoundError('child is not a child of parent');
	}

	// 4. If node is not a DocumentFragment, DocumentType, Element, or CharacterData node, then
	// throw a HierarchyRequestError.
	if (
		!isDocumentFragment(node) &&
		!isDocumentType(node) &&
		!isElement(node) &&
		!isCharacterDataNode(node)
	) {
		throwHierarchyRequestError(
			'node must be a DocumentFragment, DocumentType, Element, Text, ProcessingInstruction ' +
				'or Comment node'
		);
	}

	// 5. If parent is not a document:
	if (!isDocument(parent)) {
		// 5.1. If node is a doctype, then throw a HierarchyRequestError.
		if (isDocumentType(node)) {
			throwHierarchyRequestError('can only insert a DocumentType node under a Document');
		}

		// 5.2. Return.
		return;
	}

	// 6. If node is a Text node, then throw a HierarchyRequestError.
	if (isTextNode(node)) {
		throwHierarchyRequestError('can not insert a Text node under a Document');
	}

	// 7. If node is a CharacterData node, then return.
	if (isCharacterDataNode(node)) {
		return;
	}

	// 8. If node is a DocumentFragment node:
	if (isDocumentFragment(node)) {
		// 8.1. If node has more than one element child or has a Text node child, then throw a
		// HierarchyRequestError.
		if (node.firstElementChild !== node.lastElementChild) {
			throwHierarchyRequestError('can not insert more than one element under a Document');
		}
		if (Array.from(node.childNodes).some((child) => isTextNode(child))) {
			throwHierarchyRequestError('can not insert a Text node under a Document');
		}

		// 8.2. If node has no element child, then return.
		if (node.firstElementChild === null) {
			return;
		}
	}

	const documentElement = parent.documentElement;
	const doctype = parent.doctype;

	// 9. If node is a DocumentFragment or Element node:
	if (isDocumentFragment(node) || isElement(node)) {
		// 9.1. If any of the following are true:
		// - parent has an element child that childrenToExclude does not contain;
		// - child is non-null and a doctype is following child; or
		// - child is a doctype that childrenToExclude does not contain,
		// then throw a HierarchyRequestError.
		if (
			(documentElement !== null && !childrenToExclude.includes(documentElement)) ||
			(child !== null && doctype !== null && getNodeIndex(child) < getNodeIndex(doctype)) ||
			(child !== null && isDocumentType(child) && !childrenToExclude.includes(child))
		) {
			throwHierarchyRequestError(
				'Document should contain at most one doctype, followed by at most one element'
			);
		}

		// 9.2. Return.
		return;
	}

	// 10. Assert: node is a doctype.
	// 11. If any of the following are true:
	// - parent has a doctype child that childrenToExclude does not contain;
	// - child is non-null and an element is preceding child; or
	// - child is null and parent has an element child that childrenToExclude does not contain,
	// then throw a HierarchyRequestError.
	if (
		(doctype !== null && !childrenToExclude.includes(doctype)) ||
		(child !== null &&
			documentElement !== null &&
			getNodeIndex(documentElement) < getNodeIndex(child)) ||
		(child === null && documentElement !== null && !childrenToExclude.includes(documentElement))
	) {
		throwHierarchyRequestError(
			'Document should contain at most one doctype, followed by at most one element'
		);
	}
}

/**
 * To pre-insert node (a node) into parent (a node) before child (null or a node):
 *
 * @param node   - Node to pre-insert
 * @param parent - Parent to insert under
 * @param child  - Child to insert before, or null to insert at the end of parent
 *
 * @returns The inserted node
 */
export function preInsertNode<TNode extends Node>(
	node: TNode,
	parent: Node,
	child: Node | null
): TNode {
	// 1. Ensure pre-insert validity given node, parent, child, and « ».
	ensurePreInsertValidity(node, parent, child, []);

	// 2. Let referenceChild be child.
	let referenceChild = child;

	// 3. If referenceChild is node, then set referenceChild to node’s next sibling.
	if (referenceChild === node) {
		referenceChild = node.nextSibling;
	}

	// 4. Insert node into parent before referenceChild.
	// Note: the standard adopts node in step 7.1 of insert, after insert has updated live ranges and
	// determined previousSibling. If node is already a child of parent, these then reflect the tree
	// before node is removed from its old position. This results in incorrect live range offsets
	// and a mutation record with an incorrect previousSibling (e.g., node itself when appending
	// parent's last child). To match the remove-then-insert behavior of browsers, adopt node before
	// inserting it in that case. Adopting node again during insert then has no effect.
	// (see whatwg/dom#1537)
	if (node.parentNode === parent) {
		adoptNode(node, getNodeDocument(parent));
	}
	insertNode(node, parent, referenceChild);

	// 5. Return node.
	return node;
}

/**
 * To insert node (a node) into parent (a node) before child (null or a node), given
 * suppressObservers (a boolean) with default false:
 *
 * @param node              - Node to insert
 * @param parent            - Parent to insert under
 * @param child             - Child to insert before, or null to insert at end of parent
 * @param suppressObservers - Whether to skip enqueueing a mutation record for this mutation
 */
export function insertNode(
	node: Node,
	parent: Node,
	child: Node | null,
	suppressObservers: boolean = false
): void {
	// 1. Let nodes be node’s children, if node is a DocumentFragment node; otherwise « node ».
	const isFragment = isDocumentFragment(node);
	const nodes = isFragment ? Array.from(node.childNodes) : [node];

	// 2. Let count be nodes's size.
	const count = nodes.length;

	// 3. If count is 0, then return.
	if (count === 0) {
		return;
	}

	// 4. If node is a DocumentFragment node:
	if (isFragment) {
		// 4.1. Remove its children with suppressObservers set to true.
		nodes.forEach((n) => removeNode(n, true));

		// 4.2. Queue a tree mutation record for node with « », nodes, null, and null.
		// Note: This step intentionally does not pay attention to suppressObservers.
		queueMutationRecord('childList', node, {
			removedNodes: nodes,
		});
	}

	// 5. If child is non-null:
	if (child !== null) {
		const childIndex = getNodeIndex(child);
		const context = getContext(parent);
		context.forEachRange((range) => {
			// 5.1. For each live range whose start node is parent and start offset is greater than
			// child’s index: increase its start offset by count.
			if (range.startContainer === parent && range.startOffset > childIndex) {
				range.startOffset += count;
			}

			// 5.2. For each live range whose end node is parent and end offset is greater than
			// child’s index: increase its end offset by count.
			if (range.endContainer === parent && range.endOffset > childIndex) {
				range.endOffset += count;
			}
		});
	}

	// 6. Let previousSibling be child’s previous sibling or parent’s last child if child is null.
	let previousSibling = child === null ? parent.lastChild : child.previousSibling;

	// 7. For each node in nodes, in tree order:
	const parentDocument = getNodeDocument(parent);
	nodes.forEach((node) => {
		// 7.1. Adopt node into parent’s node document.
		adoptNode(node, parentDocument);

		// 7.2. If child is null, then append node to parent’s children.
		// 7.3. Otherwise, insert node into parent’s children before child’s index.
		insertIntoChildren(node, parent, child);

		// 7.4. If parent is a shadow host whose shadow root’s slot assignment is "named" and node is
		// a slottable, then assign a slot for node.
		// 7.5. If parent’s root is a shadow root, and parent is a slot whose assigned nodes is the
		// empty list, then run signal a slot change for parent.
		// 7.6. Run assign slottables for a tree with node’s root.
		// (shadow dom not implemented)

		// 7.7. For each shadow-including inclusive descendant inclusiveDescendant of node, in
		// shadow-including tree order:
		// 7.7.1. If inclusiveDescendant is connected, inclusiveDescendant is an element, and
		// inclusiveDescendant’s custom element registry is non-null:
		// 7.7.1.1. If inclusiveDescendant’s custom element registry’s is scoped is true, then
		// append inclusiveDescendant’s node document to inclusiveDescendant’s custom element
		// registry’s scoped document set.
		// 7.7.1.2. If inclusiveDescendant is custom, then enqueue a custom element callback
		// reaction with inclusiveDescendant, callback name "connectedCallback", and « ».
		// 7.7.1.3. Otherwise, try to upgrade inclusiveDescendant.
		// Note: If this successfully upgrades inclusiveDescendant, its connectedCallback will be
		// enqueued automatically during the upgrade an element algorithm.
		// 7.7.2. Otherwise, if inclusiveDescendant is connected, inclusiveDescendant is a shadow
		// root, inclusiveDescendant’s custom element registry is non-null, and
		// inclusiveDescendant’s custom element registry’s is scoped is true, then append
		// inclusiveDescendant’s node document to inclusiveDescendant’s custom element registry’s
		// scoped document set.
		// (custom elements and shadow dom not implemented)

		// 7.7.3. Run the insertion steps with inclusiveDescendant.
		// (insertion steps not implemented)
	});

	// 8. If suppressObservers is false, then queue a tree mutation record for parent with nodes,
	// « », previousSibling, and child.
	if (!suppressObservers) {
		queueMutationRecord('childList', parent, {
			addedNodes: nodes,
			nextSibling: child,
			previousSibling: previousSibling,
		});
	}

	// 9. Run the children changed steps for parent.
	// (children changed steps not implemented)

	// 10. Let staticNodeList be a list of nodes, initially « ».
	// 11. For each node of nodes, in tree order:
	// 11.1. For each shadow-including inclusive descendant inclusiveDescendant of node, in
	// shadow-including tree order: append inclusiveDescendant to staticNodeList.
	// 12. For each node of staticNodeList: if node is connected, then run the post-connection
	// steps with node.
	// (post-connection steps not implemented)
}

/**
 * To append node (a node) to parent (a node): pre-insert node into parent before null.
 *
 * @param node   - Node to append
 * @param parent - Parent to append to
 *
 * @returns The appended node
 */
export function appendNode<TNode extends Node>(node: TNode, parent: Node): TNode {
	return preInsertNode(node, parent, null);
}

/**
 * The live range pre-remove steps given node (a node), are:
 *
 * @param node - The node being removed
 */
function runLiveRangePreRemoveSteps(node: Node): void {
	// 1. Let parent be node’s parent.
	// 2. Assert: parent is non-null.
	const parent = node.parentNode!;

	// 3. Let index be node’s index.
	const index = getNodeIndex(node);

	const context = getContext(node);
	context.forEachRange((range) => {
		// 4. For each live range whose start node is an inclusive descendant of node, set its start
		// to (parent, index).
		if (node.contains(range.startContainer)) {
			range.startContainer = parent;
			range.startOffset = index;
		}

		// 5. For each live range whose end node is an inclusive descendant of node, set its end to
		// (parent, index).
		if (node.contains(range.endContainer)) {
			range.endContainer = parent;
			range.endOffset = index;
		}

		// 6. For each live range whose start node is parent and start offset is greater than index,
		// decrease its start offset by 1.
		if (range.startContainer === parent && range.startOffset > index) {
			range.startOffset -= 1;
		}

		// 7. For each live range whose end node is parent and end offset is greater than index,
		// decrease its end offset by 1.
		if (range.endContainer === parent && range.endOffset > index) {
			range.endOffset -= 1;
		}
	});
}

/**
 * To move node (a node) into newParent (a node) before child (null or a node):
 *
 * @param node      - The node to move
 * @param newParent - The parent to move node into
 * @param child     - The child before which to move node, or null to move to the end of newParent
 */
export function moveNode(node: Node, newParent: Node, child: Node | null): void {
	// 1. If newParent’s shadow-including root is not the same as node’s shadow-including root, then
	// throw a "HierarchyRequestError" DOMException.
	// Note: This has the side effect of ensuring that a move is only performed if newParent’s
	// connected is node’s connected.
	if (getRootOfNode(newParent) !== getRootOfNode(node)) {
		throwHierarchyRequestError('The node to move and the new parent must be in the same tree');
	}

	// 2. If node is a host-including inclusive ancestor of newParent, then throw a
	// "HierarchyRequestError" DOMException.
	if (node.contains(newParent)) {
		throwHierarchyRequestError('The node to move must not be an ancestor of its new parent');
	}

	// 3. If child is non-null and its parent is not newParent, then throw a "NotFoundError"
	// DOMException.
	if (child !== null && child.parentNode !== newParent) {
		throwNotFoundError('The child before which to move must be a child of the new parent');
	}

	// 4. If node is not an Element or a CharacterData node, then throw a "HierarchyRequestError"
	// DOMException.
	if (!isElement(node) && !isCharacterDataNode(node)) {
		throwHierarchyRequestError('The node to move must be an element or character data node');
	}

	// 5. If node is a Text node and newParent is a document, then throw a "HierarchyRequestError"
	// DOMException.
	if (isTextNode(node) && isDocument(newParent)) {
		throwHierarchyRequestError('A text node can not be moved under a document');
	}

	// 6. If newParent is a document, node is an Element node, and either newParent has an element
	// child, child is a doctype, or child is non-null and a doctype is following child then throw a
	// "HierarchyRequestError" DOMException.
	if (isDocument(newParent) && isElement(node)) {
		if (newParent.documentElement) {
			throwHierarchyRequestError('The new parent already has a document element');
		}
		// The remaining checks are unreachable because an element can not have the same root as a
		// document that has no documentElement. See https://github.com/whatwg/dom/issues/1553
		/* istanbul ignore next */
		if (child && isDocumentType(child)) {
			throwHierarchyRequestError('An element can not be moved before a doctype');
		}
		/* istanbul ignore next */
		if (child && newParent.doctype && getNodeIndex(newParent.doctype) > getNodeIndex(child)) {
			throwHierarchyRequestError('An element can not be moved before a doctype');
		}
	}

	// 7. Let oldParent be node’s parent.
	// 8. Assert: oldParent is non-null.
	const oldParent = node.parentNode!;

	// 9. Run the live range pre-remove steps, given node.
	runLiveRangePreRemoveSteps(node);

	// 10. For each NodeIterator object iterator whose root’s node document is node’s node document:
	// run the NodeIterator pre-remove steps given node and iterator.
	// (NodeIterator not implemented)

	// 11. Let oldPreviousSibling be node’s previous sibling.
	const oldPreviousSibling = node.previousSibling;

	// 12. Let oldNextSibling be node’s next sibling.
	const oldNextSibling = node.nextSibling;

	// 13. Remove node from oldParent’s children.
	removeFromChildren(node, oldParent);

	// 14. If node is assigned, then run assign slottables for node’s assigned slot.
	// 15. If oldParent’s root is a shadow root, and oldParent is a slot whose assigned nodes is
	// empty, then run signal a slot change for oldParent.
	// 16. If node has an inclusive descendant that is a slot:
	// 16.1. Run assign slottables for a tree with oldParent’s root.
	// 16.2. Run assign slottables for a tree with node.
	// (shadow dom not implemented)

	// 17. Add transient registered observers given node and oldParent.
	const context = getContext(node);
	addTransientRegisteredObservers(node, oldParent, context);

	// 18. If child is non-null:
	if (child) {
		const childIndex = getNodeIndex(child);
		context.forEachRange((range) => {
			// 18.1. For each live range whose start node is newParent and start offset is greater
			// than child’s index: increase its start offset by 1.
			if (range.startContainer === newParent && range.startOffset > childIndex) {
				range.startOffset += 1;
			}

			// 18.2. For each live range whose end node is newParent and end offset is greater than
			// child’s index: increase its end offset by 1.
			if (range.endContainer === newParent && range.endOffset > childIndex) {
				range.endOffset += 1;
			}
		});
	}

	// 19. Let newPreviousSibling be child’s previous sibling if child is non-null, and newParent’s
	// last child otherwise.
	const newPreviousSibling = child ? child.previousSibling : newParent.lastChild;

	// 20. If child is null, then append node to newParent’s children.
	// 21. Otherwise, insert node into newParent’s children before child’s index.
	insertIntoChildren(node, newParent, child);

	// 22. If newParent is a shadow host whose shadow root’s slot assignment is "named" and node is
	// a slottable, then assign a slot for node.
	// 23. If newParent’s root is a shadow root, and newParent is a slot whose assigned nodes is
	// empty, then run signal a slot change for newParent.
	// 24. Run assign slottables for a tree with node’s root.
	// (shadow dom not implemented)

	// 25. For each shadow-including inclusive descendant inclusiveDescendant of node, in
	// shadow-including tree order:
	// 25.1. If inclusiveDescendant is custom and newParent is connected, then enqueue a custom
	// element callback reaction with inclusiveDescendant, callback name "connectedMoveCallback",
	// and « ».
	// (custom elements not implemented)
	// 25.2. Run the moving steps with inclusiveDescendant, oldParent, and node.
	// Note: Because the move algorithm is a separate primitive from insert and remove, it does not
	// invoke the insertion steps or removing steps for inclusiveDescendant.
	// (moving steps not implemented)

	// 26. Queue a tree mutation record for oldParent with « », « node », oldPreviousSibling, and
	// oldNextSibling.
	queueMutationRecord('childList', oldParent, {
		removedNodes: [node],
		previousSibling: oldPreviousSibling,
		nextSibling: oldNextSibling,
	});

	// 27. Queue a tree mutation record for newParent with « node », « », newPreviousSibling, and
	// child.
	queueMutationRecord('childList', newParent, {
		addedNodes: [node],
		previousSibling: newPreviousSibling,
		nextSibling: child,
	});
}

/**
 * To replace child (a node) with node (a node) within parent (a node):
 *
 * @param child  - The child node to replace
 * @param node   - The node to replace child with
 * @param parent - The parent to replace under
 *
 * @returns The old child node
 */
export function replaceChildWithNode<TChild extends Node>(
	child: TChild,
	node: Node,
	parent: Node
): TChild {
	// 1. Ensure pre-insert validity given node, parent, child, and « child ».
	ensurePreInsertValidity(node, parent, child, [child]);

	// 2. Let referenceChild be child’s next sibling.
	let referenceChild = child.nextSibling;

	// 3. If referenceChild is node, then set referenceChild to node’s next sibling.
	if (referenceChild === node) {
		referenceChild = node.nextSibling;
	}

	// 4. Let previousSibling be child’s previous sibling.
	// (we deviate from the spec here: if previousSibling is node, use node's previous sibling
	// instead, as node is removed from its old position when it is adopted in step 6. This matches
	// browsers, see https://github.com/whatwg/dom/issues/1537)
	const previousSibling =
		child.previousSibling === node ? node.previousSibling : child.previousSibling;

	// 5. Let removedNodes be the empty set.
	let removedNodes: Node[] = [];

	// 6. Adopt node into parent’s node document.
	adoptNode(node, getNodeDocument(parent));

	// 7. If child’s parent is non-null:
	if (child.parentNode !== null) {
		// 7.1. Set removedNodes to « child ».
		removedNodes.push(child);

		// 7.2. Remove child with suppressObservers set to true.
		removeNode(child, true);
	}
	// Note: The above can only be false if child is node.

	// 8. Let nodes be node’s children if node is a DocumentFragment node; otherwise « node ».
	const nodes = isNodeOfType(node, NodeType.DOCUMENT_FRAGMENT_NODE)
		? Array.from(node.childNodes)
		: [node];

	// 9. Insert node into parent before referenceChild with suppressObservers set to true.
	insertNode(node, parent, referenceChild, true);

	// 10. Queue a tree mutation record for parent with nodes, removedNodes, previousSibling, and
	// referenceChild.
	queueMutationRecord('childList', parent, {
		addedNodes: nodes,
		removedNodes: removedNodes,
		nextSibling: referenceChild,
		previousSibling: previousSibling,
	});

	// 11. Return child.
	return child;
}

/**
 * To replace all with node (a node or null) within parent (a node):
 *
 * @param node   New node to insert, or null to remove all nodes under parent
 * @param parent Parent to replace under
 */
export function replaceAllWithNode(node: Node | null, parent: Node): void {
	// 1. Let removedNodes be parent’s children.
	const removedNodes = Array.from(parent.childNodes);

	// 2. Let addedNodes be the empty set.
	let addedNodes: Node[] = [];

	if (node !== null) {
		// 3. If node is a DocumentFragment node, then set addedNodes to node’s children.
		if (isNodeOfType(node, NodeType.DOCUMENT_FRAGMENT_NODE)) {
			node.childNodes.forEach((child) => {
				addedNodes.push(child);
			});
		} else {
			// 4. Otherwise, if node is non-null, set addedNodes to « node ».
			addedNodes.push(node);
		}
	}

	// 5. Remove all parent’s children, in tree order, with suppressObservers set to true.
	removedNodes.forEach((child) => {
		removeNode(child, true);
	});

	// 6. If node is non-null, then insert node into parent before null with suppressObservers set
	// to true.
	if (node !== null) {
		insertNode(node, parent, null, true);
	}

	// 7. If either addedNodes or removedNodes is not empty, then queue a tree mutation record for
	// parent with addedNodes, removedNodes, null, and null.
	if (addedNodes.length > 0 || removedNodes.length > 0) {
		queueMutationRecord('childList', parent, {
			addedNodes,
			removedNodes,
		});
	}

	// This algorithm does not make any checks with regards to the node tree constraints.
	// Specification authors need to use it wisely.
}

/**
 * To pre-remove child (a node) from parent (a node):
 *
 * @param child  - Child node to remove
 * @param parent - Parent under which to remove child
 *
 * @returns The removed child
 */
export function preRemoveChild<TChild extends Node>(child: TChild, parent: Node): TChild {
	// 1. If child’s parent is not parent, then throw a NotFoundError.
	if (child.parentNode !== parent) {
		throwNotFoundError('child is not a child of parent');
	}

	// 2. Remove child.
	removeNode(child);

	// 3. Return child.
	return child;
}

/**
 * To remove node (a node), given suppressObservers (a boolean) with default false:
 *
 * @param node              - Child to remove
 * @param suppressObservers - Whether to skip enqueueing a mutation record for this mutation
 */
export function removeNode(node: Node, suppressObservers: boolean = false): void {
	// 1. Let parent be node’s parent.
	// 2. Assert: parent is non-null.
	const parent = node.parentNode!;

	// 3. Run the live range pre-remove steps, given node.
	runLiveRangePreRemoveSteps(node);

	// 4. For each NodeIterator object iterator whose root’s node document is node’s node document:
	// run the NodeIterator pre-remove steps given node and iterator.
	// (NodeIterator not implemented)

	// 5. Let oldPreviousSibling be node’s previous sibling.
	const oldPreviousSibling = node.previousSibling;

	// 6. Let oldNextSibling be node’s next sibling.
	const oldNextSibling = node.nextSibling;

	// 7. Remove node from its parent’s children.
	removeFromChildren(node, parent);

	// 8. If node is assigned, then run assign slottables for node’s assigned slot.
	// (shadow dom not implemented)

	// 9. If parent’s root is a shadow root, and parent is a slot whose assigned nodes is the empty
	// list, then run signal a slot change for parent.
	// (shadow dom not implemented)

	// 10. If node has an inclusive descendant that is a slot:
	// 10.1. Run assign slottables for a tree with parent’s root.
	// 10.2. Run assign slottables for a tree with node.
	// (shadow dom not implemented)

	// 11. Let isParentConnected be parent’s connected.
	// 12. If node is custom and isParentConnected is true, then enqueue a custom element callback
	// reaction with node, callback name "disconnectedCallback", and « ».
	// Note: It is intentional for now that custom elements do not get parent passed. This might
	// change in the future if there is a need.
	// (custom elements not implemented)

	// 13. Run the removing steps with node and parent.
	// (removing steps not implemented)

	// 14. For each shadow-including descendant descendant of node, in shadow-including tree order:
	// 14.1. If descendant is custom and isParentConnected is true, then enqueue a custom element
	// callback reaction with descendant, callback name "disconnectedCallback", and « ».
	// (custom elements not implemented)
	// 14.2. Run the removing steps with descendant and parent.
	// (removing steps not implemented)

	// 15. Add transient registered observers given node and parent.
	addTransientRegisteredObservers(node, parent, getContext(node));

	// 16. If suppressObservers is false, then queue a tree mutation record for parent with « »,
	// « node », oldPreviousSibling, and oldNextSibling.
	if (!suppressObservers) {
		queueMutationRecord('childList', parent, {
			removedNodes: [node],
			nextSibling: oldNextSibling,
			previousSibling: oldPreviousSibling,
		});
	}

	// 17. Run the children changed steps for parent.
	// (children changed steps not implemented)
}

/**
 * 4.5. Interface Document
 *
 * To adopt node (a node) into document (a document):
 *
 * @param node     - Node to adopt
 * @param document - Document to adopt node into
 */
export function adoptNode(node: Node, document: Document): void {
	// 1. Let oldDocument be node’s node document.
	const oldDocument = getNodeDocument(node);

	// 2. If node’s parent is non-null, then remove node.
	if (node.parentNode) {
		removeNode(node);
	}

	// 3. If document is not oldDocument, then for each inclusiveDescendant of node’s
	// shadow-including inclusive descendants, in shadow-including tree order:
	if (document === oldDocument) {
		return;
	}

	forEachInclusiveDescendant(node, (inclusiveDescendant) => {
		// 3.1. Set inclusiveDescendant’s node document to document.
		// (calling code ensures that node is never a Document)
		inclusiveDescendant.ownerDocument = document;

		// 3.2. If inclusiveDescendant is a shadow root and if any of the following are true:
		// - inclusiveDescendant’s custom element registry is null and inclusiveDescendant’s keep
		//   custom element registry null is false; or
		// - inclusiveDescendant’s custom element registry is a global custom element registry,
		// then set inclusiveDescendant’s custom element registry to document’s custom element
		// registry’s effective global custom element registry.
		// (shadow dom not implemented)

		// 3.3. Otherwise, if inclusiveDescendant is an element:
		if (isNodeOfType(inclusiveDescendant, NodeType.ELEMENT_NODE)) {
			// 3.3.1. Set the node document of each attribute in inclusiveDescendant’s attribute
			// list to document.
			for (const attr of (inclusiveDescendant as Element).attributes) {
				attr.ownerDocument = document;
			}

			// 3.3.2. If any of the following are true:
			// - inclusiveDescendant’s custom element registry is null and inclusiveDescendant’s
			//   keep custom element registry null is false; or
			// - inclusiveDescendant’s custom element registry is a global custom element
			//   registry,
			// then:
			// 3.3.2.1. Let registry be null.
			// 3.3.2.2. If inclusiveDescendant’s custom element registry is non-null,
			// inclusiveDescendant’s parent is null, or inclusiveDescendant’s parent is an exclusive
			// DocumentFragment node, then set registry to document’s custom element registry.
			// 3.3.2.3. Otherwise, set registry to the result of looking up a custom element
			// registry given inclusiveDescendant’s parent.
			// 3.3.2.4. Set inclusiveDescendant’s custom element registry to registry’s effective
			// global custom element registry.
			// (custom elements not implemented)

			// 3.3.3. If inclusiveDescendant is custom, then enqueue a custom element callback
			// reaction with inclusiveDescendant, callback name "adoptedCallback", and
			// « oldDocument, document ».
			// (custom elements not implemented)
		}

		// 3.4. Run the adopting steps with inclusiveDescendant and oldDocument.
		// (adopting steps not implemented)
	});
}

/**
 * The descendant text content of node (a node) is the concatenation of the data of all the Text
 * node descendants of node, in tree order.
 *
 * @param node Root node
 *
 * @returns  The concatenation of data of all the Text node descendants of the given node, in tree
 *           order
 */
export function getDescendantTextContent(node: Node): string {
	const data: string[] = [];
	forEachInclusiveDescendant(node, (descendant) => {
		// CDATASection is a subtype of Text
		if (!isNodeOfType(descendant, NodeType.TEXT_NODE, NodeType.CDATA_SECTION_NODE)) {
			return;
		}

		data.push((descendant as Text).data);
	});
	return data.join('');
}

/**
 * Implementation of the textContent setter for DocumentFragment and Element
 *
 * To string replace all with string (a string) within parent (a node):
 *
 * @param parent    Node for which to set textContent
 * @param newValue  New textContent value
 */
export function stringReplaceAll(parent: Node, newValue: string): void {
	// 1. Let node be null.
	let node = null;

	// 2. If string is not the empty string, then set node to the result of creating a text node
	// given parent’s node document and string.
	if (newValue !== '') {
		node = createTextNode(getNodeDocument(parent), newValue);
	}

	// 3. Replace all with node within parent.
	replaceAllWithNode(node, parent);
}

/**
 * To convert nodes into a node, given nodes (a list of nodes and strings) and document (a
 * document):
 *
 * @param nodes    Nodes and/or strings to convert
 * @param document Document used to create new nodes
 *
 * @returns A single node representing nodes
 */
function convertNodesIntoNode(nodes: (Node | string)[], document: Document): Node {
	// 1. Replace each string in nodes with the result of creating a text node given document and
	// the string.
	// (the methods calling this have already converted any value that is not a node to a string)
	const actualNodes: Node[] = nodes.map((nodeOrString) =>
		typeof nodeOrString === 'string' ? createTextNode(document, nodeOrString) : nodeOrString
	);

	// 2. If nodes's size is 1, then return nodes[0].
	if (actualNodes.length === 1) {
		return actualNodes[0];
	}

	// 3. Let fragment be the result of creating a document fragment given document.
	const fragment = createDocumentFragment(document);

	// 4. For each node of nodes: append node to fragment.
	actualNodes.forEach((node) => {
		appendNode(node, fragment);
	});

	// 5. Return fragment.
	return fragment;
}

/**
 * The prepend(nodes) method steps are:
 *
 * @param thisObject - The ParentNode on which the method is invoked
 * @param nodes      - The nodes (and/or strings) to prepend
 */
export function prependNodes(thisObject: Node & ParentNode, nodes: (Node | string)[]): void {
	// 1. Let node be the result of converting nodes into a node given nodes and this’s node
	// document.
	const node = convertNodesIntoNode(nodes, getNodeDocument(thisObject));

	// 2. Pre-insert node into this before this’s first child.
	preInsertNode(node, thisObject, thisObject.firstChild);
}

/**
 * The append(nodes) method steps are:
 *
 * @param thisObject - The ParentNode on which the method is invoked
 * @param nodes      - The nodes (and/or strings) to append
 */
export function appendNodes(thisObject: Node & ParentNode, nodes: (Node | string)[]): void {
	// 1. Let node be the result of converting nodes into a node given nodes and this’s node
	// document.
	const node = convertNodesIntoNode(nodes, getNodeDocument(thisObject));

	// 2. Append node to this.
	appendNode(node, thisObject);
}

/**
 * The replaceChildren(nodes) method steps are:
 *
 * @param thisObject - The ParentNode on which the method is invoked
 * @param nodes      - The nodes (and/or strings) to replace the children with
 */
export function replaceChildren(thisObject: Node & ParentNode, nodes: (Node | string)[]): void {
	// 1. Let node be the result of converting nodes into a node given nodes and this's node
	// document.
	const node = convertNodesIntoNode(nodes, getNodeDocument(thisObject));

	// 2. Ensure pre-insert validity given node, this, null, and this's children.
	ensurePreInsertValidity(node, thisObject, null, Array.from(thisObject.childNodes));

	// 3. Replace all with node within this.
	replaceAllWithNode(node, thisObject);
}

/**
 * The before(nodes) method steps are:
 *
 * @param thisObject - The ChildNode on which the method is invoked
 * @param nodes        The nodes (and/or strings) to insert
 */
export function insertNodesBefore(thisObject: Node & ChildNode, nodes: (Node | string)[]): void {
	// 1. Let parent be this’s parent.
	const parent = thisObject.parentNode;

	// 2. If parent is null, then return.
	if (parent === null) {
		return;
	}

	// 3. Let viablePreviousSibling be this’s first preceding sibling not in nodes; otherwise
	// null.
	let viablePreviousSibling = thisObject.previousSibling;
	while (viablePreviousSibling !== null && nodes.indexOf(viablePreviousSibling) >= 0) {
		viablePreviousSibling = viablePreviousSibling.previousSibling;
	}

	// 4. Let node be the result of converting nodes into a node, given nodes and this’s
	// node document.
	const node = convertNodesIntoNode(nodes, getNodeDocument(thisObject));

	// 5. If viablePreviousSibling is null, then set it to parent’s first child; otherwise to
	// viablePreviousSibling’s next sibling.
	// (it makes more sense to rename this as it will no longer be a previous sibling to the
	// inserted nodes)
	const referenceNode =
		viablePreviousSibling === null ? parent.firstChild : viablePreviousSibling.nextSibling;

	// 6. Pre-insert node into parent before viablePreviousSibling.
	preInsertNode(node, parent, referenceNode);
}

/**
 * The after(nodes) method steps are:
 *
 * @param thisObject - The ChildNode on which the method is invoked
 * @param nodes      - The nodes (and/or strings) to insert
 */
export function insertNodesAfter(thisObject: Node & ChildNode, nodes: (Node | string)[]): void {
	// 1. Let parent be this’s parent.
	const parent = thisObject.parentNode;

	// 2. If parent is null, then return.
	if (parent === null) {
		return;
	}

	// 3. Let viableNextSibling be this’s first following sibling not in nodes; otherwise null.
	let viableNextSibling = thisObject.nextSibling;
	while (viableNextSibling !== null && nodes.indexOf(viableNextSibling) >= 0) {
		viableNextSibling = viableNextSibling.nextSibling;
	}

	// 4. Let node be the result of converting nodes into a node, given nodes and this’s
	// node document.
	const node = convertNodesIntoNode(nodes, getNodeDocument(thisObject));

	// 5. Pre-insert node into parent before viableNextSibling.
	preInsertNode(node, parent, viableNextSibling);
}

/**
 * The replaceWith(nodes) method steps are:
 *
 * @param thisObject - The ChildNode on which the method is invoked
 * @param nodes      - The nodes (and/or strings) to insert
 */
export function replaceWithNodes(thisObject: Node & ChildNode, nodes: (Node | string)[]): void {
	// 1. Let parent be this’s parent.
	const parent = thisObject.parentNode;

	// 2. If parent is null, then return.
	if (parent === null) {
		return;
	}

	// 3. Let viableNextSibling be this’s first following sibling not in nodes; otherwise null.
	let viableNextSibling = thisObject.nextSibling;
	while (viableNextSibling !== null && nodes.indexOf(viableNextSibling) >= 0) {
		viableNextSibling = viableNextSibling.nextSibling;
	}

	// 4. Let node be the result of converting nodes into a node, given nodes and this’s
	// node document.
	const node = convertNodesIntoNode(nodes, getNodeDocument(thisObject));

	// 5. If this’s parent is parent, replace this with node within parent.
	// Note: This could have been inserted into node.
	if (thisObject.parentNode === parent) {
		replaceChildWithNode(thisObject, node, parent);
	} else {
		// 6. Otherwise, pre-insert node into parent before viableNextSibling.
		preInsertNode(node, parent, viableNextSibling);
	}
}

/**
 * The remove() method steps are:
 *
 * @param thisObject The ChildNode on which the method is invoked
 */
export function removeFromParent(thisObject: Node & ChildNode): void {
	// 1. If this’s parent is null, then return.
	if (thisObject.parentNode === null) {
		return;
	}

	// 2. Remove this.
	removeNode(thisObject);
}

/**
 * To insert node (a node) into range (a live range):
 *
 * @param node  - the node to insert
 * @param range - the live range to insert into
 */
export function insertNodeIntoRange(node: Node, range: Range): void {
	// 1. If range's start node is a ProcessingInstruction or Comment node, is a Text node whose
	// parent is null, or is node, then throw a "HierarchyRequestError" DOMException.
	const startContainer = range.startContainer;
	if (isNodeOfType(startContainer, NodeType.PROCESSING_INSTRUCTION_NODE)) {
		throwHierarchyRequestError('Can not insert into a processing instruction');
	}
	if (isNodeOfType(startContainer, NodeType.COMMENT_NODE)) {
		throwHierarchyRequestError('Can not insert into a comment');
	}
	if (isTextNode(startContainer) && startContainer.parentNode === null) {
		throwHierarchyRequestError('Can not insert into a text node without a parent');
	}
	if (startContainer === node) {
		throwHierarchyRequestError('Can not insert a node into itself');
	}

	// 2. Let referenceNode be null.
	let referenceNode: Node | null = null;

	// 3. If range's start node is a Text node, then set referenceNode to that Text node.
	if (isTextNode(startContainer)) {
		referenceNode = startContainer;
	} else {
		// 4. Otherwise, set referenceNode to the child of range's start node whose index is
		// range's start offset if there is such a child; otherwise null.
		referenceNode = startContainer.childNodes[range.startOffset] || null;
	}

	// 5. Let parent be range's start node if referenceNode is null; otherwise referenceNode's
	// parent.
	const parent = referenceNode === null ? startContainer : referenceNode.parentNode!;

	// 6. Ensure pre-insert validity given node, parent, referenceNode, and « ».
	ensurePreInsertValidity(node, parent, referenceNode, []);

	// 7. If range's start node is a Text node, then set referenceNode to the result of splitting it
	// with offset range's start offset.
	if (isTextNode(startContainer)) {
		referenceNode = startContainer.splitText(range.startOffset);
	}

	// 8. If node is referenceNode, then set referenceNode to its next sibling.
	if (node === referenceNode) {
		referenceNode = referenceNode.nextSibling;
	}

	// 9. If node's parent is non-null, then remove node.
	if (node.parentNode !== null) {
		removeNode(node);
	}

	// 10. Let newOffset be parent's length if referenceNode is null; otherwise referenceNode's
	// index.
	let newOffset =
		referenceNode === null ? determineLengthOfNode(parent) : getNodeIndex(referenceNode);

	// 11. Increase newOffset by node's length if node is a DocumentFragment node; otherwise 1.
	if (isNodeOfType(node, NodeType.DOCUMENT_FRAGMENT_NODE)) {
		newOffset += determineLengthOfNode(node);
	} else {
		newOffset += 1;
	}

	// 12. Pre-insert node into parent before referenceNode.
	preInsertNode(node, parent, referenceNode);

	// 13. If range is collapsed, then set range’s end to (parent, newOffset).
	if (range.collapsed) {
		range.setEnd(parent, newOffset);
	}
}
