import { getContext } from '../context/Context';
import queueMutationRecord from '../mutation-observer/queueMutationRecord';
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
import Document from '../Document';
import DocumentFragment from '../DocumentFragment';
import Element from '../Element';
import { ParentNode, ChildNode } from '../mixins';
import Node from '../Node';
import Range from '../Range';
import Text from '../Text';

// 3.2.3. Mutation algorithms

/**
 * To ensure pre-insert validity of a node node into a node parent before null or a node child:
 */
function ensurePreInsertValidity(node: Node, parent: Node, child: Node | null): void {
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
		!isNodeOfType(
			node,
			NodeType.DOCUMENT_FRAGMENT_NODE,
			NodeType.DOCUMENT_TYPE_NODE,
			NodeType.ELEMENT_NODE,
			NodeType.TEXT_NODE,
			NodeType.CDATA_SECTION_NODE,
			NodeType.PROCESSING_INSTRUCTION_NODE,
			NodeType.COMMENT_NODE
		)
	) {
		throwHierarchyRequestError(
			'node must be a DocumentFragment, DocumentType, Element, Text, ProcessingInstruction ' +
				'or Comment node'
		);
	}

	// 5. If either node is a Text node and parent is a document, or node is a doctype and parent is
	// not a document, then throw a HierarchyRequestError.
	if (isNodeOfType(node, NodeType.TEXT_NODE) && isNodeOfType(parent, NodeType.DOCUMENT_NODE)) {
		throwHierarchyRequestError('can not insert a Text node under a Document');
	}
	if (
		isNodeOfType(node, NodeType.DOCUMENT_TYPE_NODE) &&
		!isNodeOfType(parent, NodeType.DOCUMENT_NODE)
	) {
		throwHierarchyRequestError('can only insert a DocumentType node under a Document');
	}

	// 6. If parent is a document, and any of the statements below, switched on the interface node
	// implements, are true, then throw a HierarchyRequestError.
	if (isNodeOfType(parent, NodeType.DOCUMENT_NODE)) {
		const parentDocument = parent as Document;
		switch (node.nodeType) {
			// DocumentFragment
			case NodeType.DOCUMENT_FRAGMENT_NODE:
				// If node has more than one element child or has a Text node child.
				const fragment = node as DocumentFragment;
				if (fragment.firstElementChild !== fragment.lastElementChild) {
					throwHierarchyRequestError(
						'can not insert more than one element under a Document'
					);
				}
				if (
					Array.from(fragment.childNodes).some((child) =>
						isNodeOfType(child, NodeType.TEXT_NODE)
					)
				) {
					throwHierarchyRequestError('can not insert a Text node under a Document');
				}
				// Otherwise, if node has one element child and either parent has an element child,
				// child is a doctype, or child is non-null and a doctype is following child.
				if (
					fragment.firstElementChild &&
					(parentDocument.documentElement ||
						(child && isNodeOfType(child, NodeType.DOCUMENT_TYPE_NODE)) ||
						(child &&
							parentDocument.doctype &&
							getNodeIndex(child) < getNodeIndex(parentDocument.doctype)))
				) {
					throwHierarchyRequestError(
						'Document should contain at most one doctype, followed by at most one ' +
							'element'
					);
				}
				break;

			// Element
			case NodeType.ELEMENT_NODE:
				// parent has an element child, child is a doctype, or child is non-null and a
				// doctype is following child.
				if (
					parentDocument.documentElement ||
					(child && isNodeOfType(child, NodeType.DOCUMENT_TYPE_NODE)) ||
					(child &&
						parentDocument.doctype &&
						getNodeIndex(child) < getNodeIndex(parentDocument.doctype))
				) {
					throwHierarchyRequestError(
						'Document should contain at most one doctype, followed by at most one ' +
							'element'
					);
				}
				break;

			// DocumentType
			case NodeType.DOCUMENT_TYPE_NODE:
				// parent has a doctype child, child is non-null and an element is preceding child,
				// or child is null and parent has an element child.
				if (
					parentDocument.doctype ||
					(child &&
						parentDocument.documentElement &&
						getNodeIndex(parentDocument.documentElement) < getNodeIndex(child)) ||
					(!child && parentDocument.documentElement)
				) {
					throwHierarchyRequestError(
						'Document should contain at most one doctype, followed by at most one ' +
							'element'
					);
				}
				break;
		}
	}
}

/**
 * To pre-insert a node node into a node parent before null or node child:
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
	// 1. Ensure pre-insert validity of node into parent before child.
	ensurePreInsertValidity(node, parent, child);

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
	if (node.parentNode === parent) {
		adoptNode(node, getNodeDocument(parent));
	}
	insertNode(node, parent, referenceChild);

	// 5. Return node.
	return node;
}

/**
 * To insert a node node into a node parent before null or a node child, with an optional boolean
 * suppressObservers (default false):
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
		const context = getContext(node);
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
		// 7.7.1. Run the insertion steps with inclusiveDescendant.
		// (insertion steps not implemented)

		// 7.7.2. If inclusiveDescendant is not connected, then continue.
		// 7.7.3. If inclusiveDescendant is an element and inclusiveDescendant’s custom element
		// registry is non-null:
		// 7.7.3.1. If inclusiveDescendant’s custom element registry’s is scoped is true, then
		// append inclusiveDescendant’s node document to inclusiveDescendant’s custom element
		// registry’s scoped document set.
		// 7.7.3.2. If inclusiveDescendant is custom, then enqueue a custom element callback
		// reaction with inclusiveDescendant, callback name "connectedCallback", and « ».
		// 7.7.3.3. Otherwise, try to upgrade inclusiveDescendant.
		// Note: If this successfully upgrades inclusiveDescendant, its connectedCallback will be
		// enqueued automatically during the upgrade an element algorithm.
		// 7.7.4. Otherwise, if inclusiveDescendant is a shadow root, inclusiveDescendant’s custom
		// element registry is non-null, and inclusiveDescendant’s custom element registry’s is
		// scoped is true, then append inclusiveDescendant’s node document to inclusiveDescendant’s
		// custom element registry’s scoped document set.
		// (custom elements and shadow dom not implemented)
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
 * To append a node node to a node parent: pre-insert node into parent before null.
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
 * The live range pre-remove steps given a node node, are:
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
		// decrease its start offset by one.
		if (range.startContainer === parent && range.startOffset > index) {
			range.startOffset -= 1;
		}

		// 7. For each live range whose end node is parent and end offset is greater than index,
		// decrease its end offset by one.
		if (range.endContainer === parent && range.endOffset > index) {
			range.endOffset -= 1;
		}
	});
}

/**
 * To move a node node into a node newParent before null or a node child:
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
		if (child && isDocumentType(child)) {
			throwHierarchyRequestError('An element can not be moved before a doctype');
		}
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

	// 17. If child is non-null:
	if (child) {
		const childIndex = getNodeIndex(child);
		const context = getContext(node);
		context.forEachRange((range) => {
			// 17.1. For each live range whose start node is newParent and start offset is greater
			// than child’s index: increase its start offset by 1.
			if (range.startContainer === newParent && range.startOffset > childIndex) {
				range.startOffset += 1;
			}

			// 17.2. For each live range whose end node is newParent and end offset is greater than
			// child’s index: increase its end offset by 1.
			if (range.endContainer === newParent && range.endOffset > childIndex) {
				range.endOffset += 1;
			}
		});
	}

	// 18. Let newPreviousSibling be child’s previous sibling if child is non-null, and newParent’s
	// last child otherwise.
	const newPreviousSibling = child ? child.previousSibling : newParent.lastChild;

	// 19. If child is null, then append node to newParent’s children.
	// 20. Otherwise, insert node into newParent’s children before child’s index.
	insertIntoChildren(node, newParent, child);

	// 21. If newParent is a shadow host whose shadow root’s slot assignment is "named" and node is
	// a slottable, then assign a slot for node.
	// 22. If newParent’s root is a shadow root, and newParent is a slot whose assigned nodes is
	// empty, then run signal a slot change for newParent.
	// 23. Run assign slottables for a tree with node’s root.
	// (shadow dom not implemented)

	// 24. For each shadow-including inclusive descendant inclusiveDescendant of node, in
	// shadow-including tree order:
	// 24.1. Let isSubtreeRoot be true if inclusiveDescendant is node; otherwise false.
	// 24.2. Run the moving steps with inclusiveDescendant, isSubtreeRoot, and oldParent.
	// Note: Because the move algorithm is a separate primitive from insert and remove, it does not
	// invoke the insertion steps or removing steps for inclusiveDescendant.
	// (moving steps not implemented)
	// 24.3. If inclusiveDescendant is custom and newParent is connected, then enqueue a custom
	// element callback reaction with inclusiveDescendant, callback name "connectedMoveCallback",
	// and « ».
	// (custom elements not implemented)

	// 25. Queue a tree mutation record for oldParent with « », « node », oldPreviousSibling, and
	// oldNextSibling.
	queueMutationRecord('childList', oldParent, {
		removedNodes: [node],
		previousSibling: oldPreviousSibling,
		nextSibling: oldNextSibling,
	});

	// 26. Queue a tree mutation record for newParent with « node », « », newPreviousSibling, and
	// child.
	queueMutationRecord('childList', newParent, {
		addedNodes: [node],
		previousSibling: newPreviousSibling,
		nextSibling: child,
	});
}

/**
 * To replace a node child with a node node within a node parent:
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
		throwHierarchyRequestError('Can not replace under a non-parent node');
	}

	// 2. If node is a host-including inclusive ancestor of parent, then throw a
	// HierarchyRequestError.
	if (node.contains(parent)) {
		throwHierarchyRequestError('Can not insert a node under its own descendant');
	}

	// 3. If child’s parent is not parent, then throw a NotFoundError.
	if (child.parentNode !== parent) {
		throwNotFoundError('child is not a child of parent');
	}

	// 4. If node is not a DocumentFragment, DocumentType, Element, or CharacterData node, then
	// throw a HierarchyRequestError.
	if (
		!isNodeOfType(
			node,
			NodeType.DOCUMENT_FRAGMENT_NODE,
			NodeType.DOCUMENT_TYPE_NODE,
			NodeType.ELEMENT_NODE,
			NodeType.TEXT_NODE,
			NodeType.CDATA_SECTION_NODE,
			NodeType.PROCESSING_INSTRUCTION_NODE,
			NodeType.COMMENT_NODE
		)
	) {
		throwHierarchyRequestError(
			"Can not insert a node that isn't a DocumentFragment, DocumentType, Element, Text, " +
				'ProcessingInstruction or Comment'
		);
	}

	// 5. If either node is a Text node and parent is a document, or node is a doctype and parent is
	// not a document, then throw a HierarchyRequestError.
	if (isNodeOfType(node, NodeType.TEXT_NODE) && isNodeOfType(parent, NodeType.DOCUMENT_NODE)) {
		throwHierarchyRequestError('can not insert a Text node under a Document');
	}
	if (
		isNodeOfType(node, NodeType.DOCUMENT_TYPE_NODE) &&
		!isNodeOfType(parent, NodeType.DOCUMENT_NODE)
	) {
		throwHierarchyRequestError('can only insert a DocumentType node under a Document');
	}

	// 6. If parent is a document, and any of the statements below, switched on the interface node
	// implements, are true, then throw a HierarchyRequestError.
	if (isNodeOfType(parent, NodeType.DOCUMENT_NODE)) {
		const parentDocument = parent as Document;
		switch (node.nodeType) {
			// DocumentFragment
			case NodeType.DOCUMENT_FRAGMENT_NODE:
				// If node has more than one element child or has a Text node child.
				const fragment = node as DocumentFragment;
				if (fragment.firstElementChild !== fragment.lastElementChild) {
					throwHierarchyRequestError(
						'can not insert more than one element under a Document'
					);
				}
				if (
					Array.from(fragment.childNodes).some((child) =>
						isNodeOfType(child, NodeType.TEXT_NODE)
					)
				) {
					throwHierarchyRequestError('can not insert a Text node under a Document');
				}
				// Otherwise, if node has one element child and either parent has an element child
				// that is not child or a doctype is following child.
				if (
					fragment.firstElementChild &&
					((parentDocument.documentElement &&
						parentDocument.documentElement !== (child as Node)) ||
						(child &&
							parentDocument.doctype &&
							getNodeIndex(child) < getNodeIndex(parentDocument.doctype)))
				) {
					throwHierarchyRequestError(
						'Document should contain at most one doctype, followed by at most one ' +
							'element'
					);
				}
				break;

			// Element
			case NodeType.ELEMENT_NODE:
				// parent has an element child that is not child or a doctype is following child.
				if (
					(parentDocument.documentElement &&
						parentDocument.documentElement !== (child as Node)) ||
					(parentDocument.doctype &&
						getNodeIndex(child) < getNodeIndex(parentDocument.doctype))
				) {
					throwHierarchyRequestError(
						'Document should contain at most one doctype, followed by at most one ' +
							'element'
					);
				}
				break;

			// DocumentType
			case NodeType.DOCUMENT_TYPE_NODE:
				// parent has a doctype child that is not child, or an element is preceding child.
				if (
					(parentDocument.doctype && parentDocument.doctype !== (child as Node)) ||
					(parentDocument.documentElement &&
						getNodeIndex(parentDocument.documentElement) < getNodeIndex(child))
				) {
					throwHierarchyRequestError(
						'Document should contain at most one doctype, followed by at most one ' +
							'element'
					);
				}
				break;
		}
		// Note: The above statements differ from the pre-insert algorithm.
	}

	// 7. Let referenceChild be child’s next sibling.
	let referenceChild = child.nextSibling;

	// 8. If referenceChild is node, then set referenceChild to node’s next sibling.
	if (referenceChild === node) {
		referenceChild = node.nextSibling;
	}

	// 9. Let previousSibling be child’s previous sibling.
	const previousSibling = child.previousSibling;

	// 10. Let removedNodes be the empty set.
	let removedNodes: Node[] = [];

	// Adopt node into parent’s node document.
	// Note: the standard leaves adoption to insert, which happens after child is removed below. If
	// node is in a tree, its removal record would then be queued after child has already been
	// removed, giving it an incorrect previousSibling (see whatwg/dom#814). To avoid this, adopt
	// node before child is removed.
	adoptNode(node, getNodeDocument(parent));

	// 11. If child’s parent is non-null:
	if (child.parentNode !== null) {
		// 11.1. Set removedNodes to « child ».
		removedNodes.push(child);

		// 11.2. Remove child with suppressObservers set to true.
		removeNode(child, true);
	}
	// Note: The above can only be false if child is node.

	// 12. Let nodes be node’s children if node is a DocumentFragment node; otherwise « node ».
	const nodes = isNodeOfType(node, NodeType.DOCUMENT_FRAGMENT_NODE)
		? Array.from(node.childNodes)
		: [node];

	// 13. Insert node into parent before referenceChild with suppressObservers set to true.
	insertNode(node, parent, referenceChild, true);

	// 14. Queue a tree mutation record for parent with nodes, removedNodes, previousSibling, and
	// referenceChild.
	queueMutationRecord('childList', parent, {
		addedNodes: nodes,
		removedNodes: removedNodes,
		nextSibling: referenceChild,
		previousSibling: previousSibling,
	});

	// 15. Return child.
	return child;
}

/**
 * To replace all with a node or null node within a node parent:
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
 * To pre-remove a node child from a node parent:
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
 * To remove a node node, with an optional boolean suppressObservers (default false):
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

	// 11. Run the removing steps with node, true, and parent.
	// (removing steps not implemented)

	// 12. Let isParentConnected be parent’s connected.
	// 13. If node is custom and isParentConnected is true, then enqueue a custom element callback
	// reaction with node, callback name "disconnectedCallback", and « ».
	// Note: It is intentional for now that custom elements do not get parent passed. This might
	// change in the future if there is a need.
	// (custom elements not implemented)

	// 14. For each shadow-including descendant descendant of node, in shadow-including tree order:
	// 14.1. Run the removing steps with descendant, false, and parent.
	// (removing steps not implemented)
	// 14.2. If descendant is custom and isParentConnected is true, then enqueue a custom element
	// callback reaction with descendant, callback name "disconnectedCallback", and « ».
	// (custom elements not implemented)

	// 15. For each inclusive ancestor inclusiveAncestor of parent, and then for each registered of
	// inclusiveAncestor’s registered observer list, if registered’s options["subtree"] is true,
	// then append a new transient registered observer whose observer is registered’s observer,
	// options is registered’s options, and source is registered to node’s registered observer
	// list.
	for (
		let inclusiveAncestor: Node | null = parent;
		inclusiveAncestor;
		inclusiveAncestor = inclusiveAncestor.parentNode
	) {
		inclusiveAncestor._registeredObservers.appendTransientRegisteredObservers(node);
	}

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
 * 3.5. Interface Document
 *
 * To adopt a node node into a document document:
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

	// 3. If document is not oldDocument:
	if (document === oldDocument) {
		return;
	}

	// 3.1. For each inclusiveDescendant of node’s shadow-including inclusive descendants, in
	// shadow-including tree order:
	forEachInclusiveDescendant(node, (inclusiveDescendant) => {
		// 3.1.1. Set inclusiveDescendant’s node document to document.
		// (calling code ensures that node is never a Document)
		inclusiveDescendant.ownerDocument = document;

		// 3.1.2. If inclusiveDescendant is a shadow root and if any of the following are true:
		// - inclusiveDescendant’s custom element registry is null and inclusiveDescendant’s keep
		//   custom element registry null is false; or
		// - inclusiveDescendant’s custom element registry is a global custom element registry,
		// then set inclusiveDescendant’s custom element registry to document’s effective global
		// custom element registry.
		// (shadow dom not implemented)

		// 3.1.3. Otherwise, if inclusiveDescendant is an element:
		if (isNodeOfType(inclusiveDescendant, NodeType.ELEMENT_NODE)) {
			// 3.1.3.1. Set the node document of each attribute in inclusiveDescendant’s attribute
			// list to document.
			for (const attr of (inclusiveDescendant as Element).attributes) {
				attr.ownerDocument = document;
			}

			// 3.1.3.2. If inclusiveDescendant’s custom element registry is null or
			// inclusiveDescendant’s custom element registry’s is scoped is false, then set
			// inclusiveDescendant’s custom element registry to document’s effective global custom
			// element registry.
			// (custom elements not implemented)
		}
	});

	// 3.2. For each inclusiveDescendant of node’s shadow-including inclusive descendants that is
	// custom, in shadow-including tree order: enqueue a custom element callback reaction with
	// inclusiveDescendant, callback name "adoptedCallback", and « oldDocument, document ».
	// (custom elements not implemented)

	// 3.3. For each inclusiveDescendant of node’s shadow-including inclusive descendants, in
	// shadow-including tree order: run the adopting steps with inclusiveDescendant and oldDocument.
	// (adopting steps not implemented)
}

/**
 * The descendant text content of a node node is the concatenation of the data of all the Text node
 * descendants of node, in tree order.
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
 * To string replace all with a string string within a node parent:
 *
 * @param parent    Node for which to set textContent
 * @param newValue  New textContent value
 */
export function stringReplaceAll(parent: Node, newValue: string): void {
	// 1. Let node be null.
	let node = null;

	// 2. If string is not the empty string, then set node to a new Text node whose data is string
	// and node document is parent’s node document.
	if (newValue !== '') {
		const context = getContext(parent);
		node = new context.Text(newValue);
	}

	// 3. Replace all with node within parent.
	replaceAllWithNode(node, parent);
}

/**
 * To convert nodes into a node, given a list of nodes and strings nodes, and document document:
 *
 * @param nodes    Nodes and/or strings to convert
 * @param document Document used to create new nodes
 *
 * @returns A single node representing nodes
 */
function convertNodesIntoNode(nodes: (Node | string)[], document: Document): Node {
	// 1. Replace each string of nodes with a new Text node whose data is the string and node
	// document is document.
	const actualNodes: Node[] = nodes.map((nodeOrString) => {
		// IDL actually coerces every non-node (e.g., null) into a string here
		if (nodeOrString instanceof Node) {
			return nodeOrString;
		}
		return document.createTextNode(String(nodeOrString));
	});

	// 2. If nodes's size is 1, then return nodes[0].
	if (actualNodes.length === 1) {
		return actualNodes[0];
	}

	// 3. Let fragment be a new DocumentFragment node whose node document is document.
	const fragment = document.createDocumentFragment();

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

	// 2. Ensure pre-insert validity of node into this before null.
	ensurePreInsertValidity(node, thisObject, null);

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
 * To insert a node node into a live range range:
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

	// 6. Ensure pre-insert validity of node into parent before referenceNode.
	ensurePreInsertValidity(node, parent, referenceNode);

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
