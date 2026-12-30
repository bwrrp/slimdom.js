import CharacterData from './CharacterData';
import DocumentFragment from './DocumentFragment';
import Node from './Node';
import { getContext } from './context/Context';
import { createDocumentFragment } from './util/createNode';
import {
	expectArity,
	throwHierarchyRequestError,
	throwIndexSizeError,
	throwInvalidNodeTypeError,
	throwInvalidStateError,
	throwNotSupportedError,
	throwWrongDocumentError,
} from './util/errorHelpers';
import { NodeType, isNodeOfType, isTextNode, isCharacterDataNode } from './util/NodeType';
import {
	determineLengthOfNode,
	forEachInclusiveDescendant,
	getInclusiveAncestors,
	getNodeDocument,
	getNodeIndex,
	getRootOfNode,
} from './util/treeHelpers';
import { asObject, asRequiredMember, asUnsignedLong, asUnsignedShort } from './util/typeHelpers';
import {
	appendNode,
	insertNodeIntoRange,
	removeNode,
	replaceAllWithNode,
} from './util/mutationAlgorithms';

/**
 * Interface AbstractRange
 *
 * Objects implementing the AbstractRange interface are known as ranges.
 *
 * @public
 */
export interface AbstractRange {
	readonly startOffset: number;
	readonly endOffset: number;
	readonly collapsed: boolean;
}

/**
 * Interface NodeRange
 *
 * @public
 */
export interface NodeRange extends AbstractRange {
	readonly startContainer: Node;
	readonly endContainer: Node;
}

interface StaticRangeInit {
	startContainer: Node;
	startOffset: number;
	endContainer: Node;
	endOffset: number;
}

/**
 * Interface StaticRange
 *
 * Updating live ranges in response to node tree mutations can be expensive. For every node tree
 * change, all affected live ranges need to be updated. Even if the application is uninterested in
 * some live ranges, it still has to pay the cost of keeping them up-to-date when a mutation occurs.
 *
 * A StaticRange object is a lightweight range that does not update when the node tree mutates. It
 * is therefore not subject to the same maintenance cost as live ranges.
 *
 * @public
 */
export class StaticRange implements NodeRange {
	public readonly startContainer: Node;
	public readonly startOffset: number;
	public readonly endContainer: Node;
	public readonly endOffset: number;
	public readonly collapsed: boolean;

	/**
	 * The new StaticRange(init) constructor steps are:
	 *
	 * @param init - Dictionary representing the properties to set on the StaticRange
	 */
	constructor(init: StaticRangeInit) {
		expectArity(arguments, 1);

		// Convert init to a StaticRangeInit dictionary, converting its members in lexicographical
		// order. All of its members are required.
		const dict = init ?? ({} as StaticRangeInit);
		init = {
			endContainer: asObject(asRequiredMember(dict.endContainer, 'endContainer'), Node),
			endOffset: asUnsignedLong(asRequiredMember(dict.endOffset, 'endOffset')),
			startContainer: asObject(asRequiredMember(dict.startContainer, 'startContainer'), Node),
			startOffset: asUnsignedLong(asRequiredMember(dict.startOffset, 'startOffset')),
		};

		// 1. If init["startContainer"] or init["endContainer"] is a DocumentType or Attr node, then
		// throw an "InvalidNodeTypeError" DOMException.
		if (
			isNodeOfType(init.startContainer, NodeType.DOCUMENT_TYPE_NODE, NodeType.ATTRIBUTE_NODE)
		) {
			throwInvalidNodeTypeError(
				'StaticRange startContainer must not be a doctype or attribute node'
			);
		}
		if (isNodeOfType(init.endContainer, NodeType.DOCUMENT_TYPE_NODE, NodeType.ATTRIBUTE_NODE)) {
			throwInvalidNodeTypeError(
				'StaticRange endContainer must not be a doctype or attribute node'
			);
		}

		// 2. Set this’s start to (init["startContainer"], init["startOffset"]) and end to
		// (init["endContainer"], init["endOffset"]).
		this.startContainer = init.startContainer;
		this.startOffset = init.startOffset;
		this.endContainer = init.endContainer;
		this.endOffset = init.endOffset;
		this.collapsed =
			this.startContainer === this.endContainer && this.startOffset === this.endOffset;
	}
}

/**
 * A range is collapsed if its start node is its end node and its start offset is its end offset.
 *
 * @param range - The range to check
 */
function isCollapsed(range: NodeRange): boolean {
	return range.startContainer === range.endContainer && range.startOffset === range.endOffset;
}

/**
 * Invokes callback on each node contained in range, in tree order, omitting any node whose parent
 * is also contained in range.
 *
 * @param range    - Range to traverse
 * @param callback - Callback to invoke for each contained node, should not modify node's position
 *                   in the tree
 */
function forEachNodeContainedInRange(range: NodeRange, callback: (node: Node) => void): void {
	if (range.collapsed) {
		return;
	}
	// Determine common ancestors
	const ancestors1 = getInclusiveAncestors(range.startContainer);
	const ancestors2 = getInclusiveAncestors(range.endContainer);
	let firstDistinctAncestorIndex = 0;
	while (
		firstDistinctAncestorIndex < ancestors1.length &&
		firstDistinctAncestorIndex < ancestors2.length
	) {
		if (ancestors1[firstDistinctAncestorIndex] !== ancestors2[firstDistinctAncestorIndex]) {
			break;
		}

		++firstDistinctAncestorIndex;
	}
	const firstChildOutside = range.endContainer.childNodes[range.endOffset] || null;
	// Walk along children of startContainer
	for (
		let child: Node | null = range.startContainer.childNodes[range.startOffset] || null;
		child && child !== firstChildOutside && child !== ancestors2[ancestors1.length];
		child = child.nextSibling
	) {
		callback(child);
	}
	// Walk along siblings from startContainer to common ancestor
	for (let i = ancestors1.length - 1; i >= firstDistinctAncestorIndex; --i) {
		for (
			let sibling = ancestors1[i].nextSibling;
			sibling && sibling !== firstChildOutside && sibling !== ancestors2[i];
			sibling = sibling.nextSibling
		) {
			callback(sibling);
		}
	}
	// Walk back down to the endContainer, including its children
	for (let i = firstDistinctAncestorIndex; i < ancestors2.length; ++i) {
		for (
			let child = ancestors2[i].firstChild;
			child && child !== firstChildOutside && child !== ancestors2[i + 1];
			child = child.nextSibling
		) {
			callback(child);
		}
	}
}

/**
 * To clone part of a CharacterData node given node (a CharacterData node), offset (an integer), and
 * count (an integer):
 *
 * @param node   - The CharacterData node to clone part of
 * @param offset - The offset of the part to clone
 * @param count  - The length of the part to clone
 *
 * @returns The clone
 */
function clonePartOfCharacterDataNode(
	node: CharacterData,
	offset: number,
	count: number
): CharacterData {
	// 1. Let clone be a clone of node.
	const clone = node.cloneNode();

	// 2. Set clone's data to the result of substringing data of node with offset and count.
	clone.data = node.substringData(offset, count);

	// 3. If clone is a ProcessingInstruction node, then update attributes from data given clone.
	// (processing instruction attributes not implemented)

	// 4. Return clone.
	return clone;
}

/**
 * To extract range (a live range):
 * To clone the contents of range (a live range):
 * (algorithms merged as they are very similar)
 *
 * @param range   - the live range to extract (or clone) contents of
 * @param isClone - whether to clone the contents of the range or extract them
 *
 * @returns a DocumentFragment with the extracted or cloned contents
 */
function extractRange(range: Range, isClone: boolean): DocumentFragment {
	// 1. Let fragment be the result of creating a document fragment given range's start node's
	// node document.
	const document = getNodeDocument(range.startContainer);
	const fragment = createDocumentFragment(document);

	// 2. If range is collapsed, then return fragment.
	if (range.collapsed) {
		return fragment;
	}

	// 3. Let originalStartNode, originalStartOffset, originalEndNode, and originalEndOffset be
	// range's start node, start offset, end node, and end offset, respectively.
	const originalStartNode = range.startContainer;
	const originalStartOffset = range.startOffset;
	const originalEndNode = range.endContainer;
	const originalEndOffset = range.endOffset;

	// 4. If originalStartNode is originalEndNode and it is a CharacterData node:
	if (originalStartNode === originalEndNode && isCharacterDataNode(originalStartNode)) {
		// 4.1. Let clone be the result of cloning part of a CharacterData node given
		// originalStartNode, originalStartOffset, and originalEndOffset − originalStartOffset.
		const clone = clonePartOfCharacterDataNode(
			originalStartNode,
			originalStartOffset,
			originalEndOffset - originalStartOffset
		);

		// 4.2. Append clone to fragment.
		appendNode(clone, fragment);

		if (!isClone) {
			// 4.3. Replace data of originalStartNode with originalStartOffset, originalEndOffset −
			// originalStartOffset, and the empty string.
			// (step not used when cloning contents)
			originalStartNode.replaceData(
				originalStartOffset,
				originalEndOffset - originalStartOffset,
				''
			);
		}

		// 4.4. Return fragment.
		return fragment;
	}

	// 5. Let commonAncestor be the result of getting the common ancestor of range.
	// (implemented differently for performance reasons, as the ancestors are used in later steps)
	const ancestors1 = getInclusiveAncestors(range.startContainer);
	const ancestors2 = getInclusiveAncestors(range.endContainer);
	let firstDistinctAncestorIndex = 0;
	while (
		firstDistinctAncestorIndex < ancestors1.length &&
		firstDistinctAncestorIndex < ancestors2.length
	) {
		if (ancestors1[firstDistinctAncestorIndex] !== ancestors2[firstDistinctAncestorIndex]) {
			break;
		}

		++firstDistinctAncestorIndex;
	}
	const startContainsEnd = firstDistinctAncestorIndex === ancestors1.length;
	const endContainsStart = firstDistinctAncestorIndex === ancestors2.length;

	// 6. Let firstPartiallyContainedChild be null.
	let firstPartiallyContainedChild: Node | null = null;

	// 7. If originalStartNode is not an inclusive ancestor of originalEndNode, then set
	// firstPartiallyContainedChild to the first child of commonAncestor that is partially
	// contained in range.
	if (!startContainsEnd) {
		firstPartiallyContainedChild = ancestors1[firstDistinctAncestorIndex];
	}

	// 8. Let lastPartiallyContainedChild be null.
	let lastPartiallyContainedChild: Node | null = null;

	// 9. If originalEndNode is not an inclusive ancestor of originalStartNode, then set
	// lastPartiallyContainedChild to the last child of commonAncestor that is partially contained
	// in range.
	if (!endContainsStart) {
		lastPartiallyContainedChild = ancestors2[firstDistinctAncestorIndex];
	}

	// Note: These variable assignments do actually always make sense. For instance, if
	// originalStartNode is not an inclusive ancestor of originalEndNode, originalStartNode is
	// itself partially contained in range, and so are all its ancestors up until a child of
	// commonAncestor. commonAncestor cannot be originalStartNode, because it has to be an inclusive
	// ancestor of originalEndNode. The other case is similar. Also, notice that the two children
	// will never be equal if both are defined.

	// 10. Let containedChildren be a list of all children of commonAncestor that are contained in
	// range, in tree order.
	// (if firstPartiallyContainedChild is null, originalStartNode contains originalEndNode, so
	// there has to be a child at originalStartOffset)
	const containedChildren: Node[] = [];
	const firstChildAfterStart = firstPartiallyContainedChild
		? firstPartiallyContainedChild.nextSibling
		: originalStartNode.childNodes[originalStartOffset];
	const firstChildAfterEnd =
		lastPartiallyContainedChild || originalEndNode.childNodes[originalEndOffset] || null;
	for (
		var child = firstChildAfterStart;
		child && child !== firstChildAfterEnd;
		child = child!.nextSibling
	) {
		// 11. If any member of containedChildren is a doctype, then throw a "HierarchyRequestError"
		// DOMException.
		// Note: We do not have to worry about the first or last partially contained node, because a
		// doctype can never be partially contained. It cannot be a boundary point of a range, and
		// it cannot be the ancestor of anything.
		if (isNodeOfType(child, NodeType.DOCUMENT_TYPE_NODE)) {
			throwHierarchyRequestError(
				isClone
					? 'Can not clone a doctype using cloneContents'
					: 'Can not extract a doctype using extractContents'
			);
		}
		containedChildren.push(child);
	}

	// 12. Let newNode and newOffset be null.
	// 13. If originalStartNode is an inclusive ancestor of originalEndNode, then set newNode to
	// originalStartNode and newOffset to originalStartOffset.
	// (variables not used when cloning contents, as the range does not move)
	let newNode: Node;
	let newOffset: number;
	if (startContainsEnd || isClone) {
		newNode = originalStartNode;
		newOffset = originalStartOffset;
	} else {
		// 14. Otherwise:
		// (steps not used when cloning contents)

		// 14.1. Let referenceNode be originalStartNode.
		// 14.2. While referenceNode’s parent is non-null and is not an inclusive ancestor of
		// originalEndNode: set referenceNode to its parent.
		const referenceNode = ancestors1[firstDistinctAncestorIndex];

		// 14.3. Set newNode to the parent of referenceNode, and newOffset to referenceNode’s
		// index + 1.
		// Note: If referenceNode’s parent is null, it would be the root of range. And then it
		// would be an inclusive ancestor of originalEndNode and we could not reach this point.
		newNode = referenceNode.parentNode!;
		newOffset = 1 + getNodeIndex(referenceNode);
	}

	if (!isClone) {
		// 15. Set range’s start and end to (newNode, newOffset).
		// (step not used when cloning contents)
		range.setStart(newNode, newOffset);
		range.collapse(true);
	}

	// 16. If firstPartiallyContainedChild is a CharacterData node:
	if (
		firstPartiallyContainedChild !== null &&
		isCharacterDataNode(firstPartiallyContainedChild)
	) {
		// Note: In this case, firstPartiallyContainedChild is originalStartNode.
		// 16.1. Let clone be the result of cloning part of a CharacterData node given
		// originalStartNode, originalStartOffset, and originalStartNode’s length −
		// originalStartOffset.
		const clone = clonePartOfCharacterDataNode(
			firstPartiallyContainedChild,
			originalStartOffset,
			firstPartiallyContainedChild.length - originalStartOffset
		);

		// 16.2. Append clone to fragment.
		appendNode(clone, fragment);

		if (!isClone) {
			// 16.3. Replace data of originalStartNode with originalStartOffset, originalStartNode’s
			// length − originalStartOffset, and the empty string.
			// (step not used when cloning contents)
			firstPartiallyContainedChild.replaceData(
				originalStartOffset,
				firstPartiallyContainedChild.length - originalStartOffset,
				''
			);
		}
	} else if (firstPartiallyContainedChild !== null) {
		// 17. Otherwise, if firstPartiallyContainedChild is non-null:

		// 17.1. Let clone be a clone of firstPartiallyContainedChild.
		const clone = firstPartiallyContainedChild.cloneNode();

		// 17.2. Append clone to fragment.
		appendNode(clone, fragment);

		// 17.3. Let subrange be a new Range object whose start is (originalStartNode,
		// originalStartOffset) and whose end is (firstPartiallyContainedChild,
		// firstPartiallyContainedChild’s length).
		const subrange = document.createRange();
		subrange.setStart(originalStartNode, originalStartOffset);
		subrange.setEnd(
			firstPartiallyContainedChild,
			determineLengthOfNode(firstPartiallyContainedChild)
		);

		// 17.4. Let subfragment be the result of extracting / cloning the contents of subrange.
		const subfragment = extractRange(subrange, isClone);
		subrange.detach();

		// 17.5. Append subfragment to clone.
		appendNode(subfragment, clone);
	}

	// 18. For each contained child of containedChildren:
	containedChildren.forEach((containedChild) => {
		if (isClone) {
			// 18.1. Let clone be a clone of contained child with subtree set to true.
			const clone = containedChild.cloneNode(true);

			// 18.2. Append clone to fragment.
			appendNode(clone, fragment);
		} else {
			// append contained child to fragment.
			appendNode(containedChild, fragment);
		}
	});

	// 19. If lastPartiallyContainedChild is a CharacterData node:
	if (lastPartiallyContainedChild && isCharacterDataNode(lastPartiallyContainedChild)) {
		// Note: In this case, lastPartiallyContainedChild is originalEndNode.

		// 19.1. Let clone be the result of cloning part of a CharacterData node given
		// originalEndNode, 0, and originalEndOffset.
		const clone = clonePartOfCharacterDataNode(
			lastPartiallyContainedChild,
			0,
			originalEndOffset
		);

		// 19.2. Append clone to fragment.
		appendNode(clone, fragment);

		if (!isClone) {
			// 19.3. Replace data of originalEndNode with 0, originalEndOffset, and the empty
			// string.
			// (step not used when cloning contents)
			lastPartiallyContainedChild.replaceData(0, originalEndOffset, '');
		}
	} else if (lastPartiallyContainedChild !== null) {
		// 20. Otherwise, if lastPartiallyContainedChild is non-null:

		// 20.1. Let clone be a clone of lastPartiallyContainedChild.
		const clone = lastPartiallyContainedChild.cloneNode();

		// 20.2. Append clone to fragment.
		appendNode(clone, fragment);

		// 20.3. Let subrange be a new Range object whose start is (lastPartiallyContainedChild, 0)
		// and whose end is (originalEndNode, originalEndOffset).
		const subrange = document.createRange();
		subrange.setStart(lastPartiallyContainedChild, 0);
		subrange.setEnd(originalEndNode, originalEndOffset);

		// 20.4. Let subfragment be the result of extracting / cloning the contents of subrange.
		const subfragment = extractRange(subrange, isClone);
		subrange.detach();

		// 20.5. Append subfragment to clone.
		appendNode(subfragment, clone);
	}

	// 21. Return fragment.
	return fragment;
}

/**
 * To get the common ancestor of range (a live range):
 *
 * @param range - The range for which to get the common ancestor
 *
 * @returns The common ancestor of range's start node and end node
 */
function getCommonAncestor(range: NodeRange): Node {
	// 1. Let container be range's start node.
	// 2. While container is not an inclusive ancestor of range's end node: set container to
	// container's parent.
	// 3. Return container.
	// (implemented differently for performance reasons)
	const ancestors1 = getInclusiveAncestors(range.startContainer);
	const ancestors2 = getInclusiveAncestors(range.endContainer);
	let container = ancestors1[0];
	let i = 0;
	while (i < ancestors1.length && i < ancestors2.length) {
		if (ancestors1[i] !== ancestors2[i]) {
			break;
		}

		container = ancestors1[i];
		++i;
	}

	return container;
}

/**
 * Interface Range
 *
 * Objects implementing the Range interface are known as live ranges.
 *
 * @public
 */
export default class Range implements NodeRange {
	public startContainer: Node;
	public startOffset: number;
	public endContainer: Node;
	public endOffset: number;

	public get collapsed(): boolean {
		return isCollapsed(this);
	}

	/**
	 * The new Range() constructor steps are to set this's start and end to (current global object's
	 * associated Document, 0).
	 */
	constructor() {
		const context = getContext(this);
		this.startContainer = context.document;
		this.startOffset = 0;
		this.endContainer = context.document;
		this.endOffset = 0;
		context.addRange(this);
	}

	/**
	 * Returns the node, furthest away from the document, that is an ancestor of both range's start
	 * node and end node.
	 */
	public get commonAncestorContainer(): Node {
		// The commonAncestorContainer getter steps are to return the result of getting the common
		// ancestor of this.
		return getCommonAncestor(this);
	}

	/**
	 * Sets the start boundary point of the range.
	 *
	 * @param node   - The new start container
	 * @param offset - The new start offset
	 */
	setStart(node: Node, offset: number): void {
		expectArity(arguments, 2);
		node = asObject(node, Node);
		offset = asUnsignedLong(offset);

		// 1. If node is a doctype, then throw an InvalidNodeTypeError.
		if (isNodeOfType(node, NodeType.DOCUMENT_TYPE_NODE)) {
			throwInvalidNodeTypeError('Can not set a range under a doctype node');
		}

		// 2. If offset is greater than node’s length, then throw an IndexSizeError.
		if (offset > determineLengthOfNode(node)) {
			throwIndexSizeError('Can not set a range past the end of the node');
		}

		// 3. Let boundaryPoint be the boundary point (node, offset).
		// 4.a. If these steps were invoked as "set the start"
		// 4.a.1. If range’s root is not node’s root or boundaryPoint is after range’s end, then set
		// range’s end to boundaryPoint.
		const rootOfRange = getRootOfRange(this);
		const rootOfNode = getRootOfNode(node);
		if (
			rootOfRange !== rootOfNode ||
			compareBoundaryPointPositions(node, offset, this.endContainer, this.endOffset) ===
				POSITION_AFTER
		) {
			this.endContainer = node;
			this.endOffset = offset;
		}
		// 4.a.2. Set range’s start to boundaryPoint.
		this.startContainer = node;
		this.startOffset = offset;

		// 4.b. If these steps were invoked as "set the end"
		// 4.b.1. If range’s root is not node’s root or boundaryPoint is before range’s start, then
		// set range’s start to boundaryPoint.
		// 4.b.2. Set range’s end to boundaryPoint.
		// (see Range#setEnd for this branch)
	}

	/**
	 * Sets the end boundary point of the range.
	 *
	 * @param node   - The new end container
	 * @param offset - The new end offset
	 */
	setEnd(node: Node, offset: number): void {
		expectArity(arguments, 2);
		node = asObject(node, Node);
		offset = asUnsignedLong(offset);

		// 1. If node is a doctype, then throw an InvalidNodeTypeError.
		if (isNodeOfType(node, NodeType.DOCUMENT_TYPE_NODE)) {
			throwInvalidNodeTypeError('Can not set a range under a doctype node');
		}

		// 2. If offset is greater than node’s length, then throw an IndexSizeError.
		if (offset > determineLengthOfNode(node)) {
			throwIndexSizeError('Can not set a range past the end of the node');
		}

		// 3. Let boundaryPoint be the boundary point (node, offset).
		// 4.a. If these steps were invoked as "set the start"
		// 4.a.1. If range’s root is not node’s root or boundaryPoint is after range’s end, then set
		// range’s end to boundaryPoint.
		// 4.a.2. Set range’s start to boundaryPoint.
		// (see Range#setStart for this branch)

		// 4.b. If these steps were invoked as "set the end"
		// 4.b.1. If range’s root is not node’s root or boundaryPoint is before range’s start, then
		// set range’s start to boundaryPoint.
		const rootOfRange = getRootOfRange(this);
		const rootOfNode = getRootOfNode(node);
		if (
			rootOfRange !== rootOfNode ||
			compareBoundaryPointPositions(node, offset, this.startContainer, this.startOffset) ===
				POSITION_BEFORE
		) {
			this.startContainer = node;
			this.startOffset = offset;
		}
		// 4.b.2. Set range’s end to boundaryPoint.
		this.endContainer = node;
		this.endOffset = offset;
	}

	/**
	 * Sets the start boundary point of the range to the position just before the given node.
	 *
	 * @param node - The node to set the range's start before
	 */
	setStartBefore(node: Node): void {
		expectArity(arguments, 1);
		node = asObject(node, Node);

		// 1. Let parent be node’s parent.
		const parent = node.parentNode;

		// 2. If parent is null, then throw an InvalidNodeTypeError.
		if (parent === null) {
			return throwInvalidNodeTypeError('Can not set range before node without a parent');
		}

		// 3. Set the start of this to boundary point (parent, node’s index).
		this.setStart(parent, getNodeIndex(node));
	}

	/**
	 * Sets the start boundary point of the range to the position just after the given node.
	 *
	 * @param node - The node to set the range's start after
	 */
	setStartAfter(node: Node): void {
		expectArity(arguments, 1);
		node = asObject(node, Node);

		// 1. Let parent be node’s parent.
		const parent = node.parentNode;

		// 2. If parent is null, then throw an InvalidNodeTypeError.
		if (parent === null) {
			return throwInvalidNodeTypeError('Can not set range after node without a parent');
		}

		// 3. Set the start of this to boundary point (parent, node’s index plus 1).
		this.setStart(parent, getNodeIndex(node) + 1);
	}

	/**
	 * Sets the end boundary point of the range to the position just before the given node.
	 *
	 * @param node - The node to set the range's end before
	 */
	setEndBefore(node: Node): void {
		expectArity(arguments, 1);
		node = asObject(node, Node);

		// 1. Let parent be node’s parent.
		const parent = node.parentNode;

		// 2. If parent is null, then throw an InvalidNodeTypeError.
		if (parent === null) {
			return throwInvalidNodeTypeError('Can not set range before node without a parent');
		}

		// 3. Set the end of this to boundary point (parent, node’s index).
		this.setEnd(parent, getNodeIndex(node));
	}

	/**
	 * Sets the end boundary point of the range to the position just after the given node.
	 *
	 * @param node - The node to set the range's end after
	 */
	setEndAfter(node: Node): void {
		expectArity(arguments, 1);
		node = asObject(node, Node);

		// 1. Let parent be node’s parent.
		const parent = node.parentNode;

		// 2. If parent is null, then throw an InvalidNodeTypeError.
		if (parent === null) {
			return throwInvalidNodeTypeError('Can not set range after node without a parent');
		}

		// 3. Set the end of this to boundary point (parent, node’s index plus 1).
		this.setEnd(parent, getNodeIndex(node) + 1);
	}

	/**
	 * Sets the range's boundary points to the same position.
	 *
	 * @param toStart - If true, set both points to the start of the range, otherwise set them to
	 *                  the end
	 */
	collapse(toStart: boolean = false): void {
		if (toStart) {
			this.endContainer = this.startContainer;
			this.endOffset = this.startOffset;
		} else {
			this.startContainer = this.endContainer;
			this.startOffset = this.endOffset;
		}
	}

	selectNode(node: Node): void {
		expectArity(arguments, 1);
		node = asObject(node, Node);

		// 1. Let parent be node’s parent.
		let parent = node.parentNode;

		// 2. If parent is null, then throw an InvalidNodeTypeError.
		if (parent === null) {
			return throwInvalidNodeTypeError('Can not select node with null parent');
		}

		// 3. Let index be node’s index.
		const index = getNodeIndex(node);

		// 4. Set range’s start to boundary point (parent, index).
		this.startContainer = parent;
		this.startOffset = index;

		// 5. Set range’s end to boundary point (parent, index plus 1).
		this.endContainer = parent;
		this.endOffset = index + 1;
	}

	selectNodeContents(node: Node): void {
		expectArity(arguments, 1);
		node = asObject(node, Node);

		// 1. If node is a doctype, then throw an InvalidNodeTypeError.
		if (isNodeOfType(node, NodeType.DOCUMENT_TYPE_NODE)) {
			throwInvalidNodeTypeError('Can not place range inside a doctype node');
		}

		// 2. Let length be the length of node.
		const length = determineLengthOfNode(node);

		// 3. Set start to the boundary point (node, 0).
		this.startContainer = node;
		this.startOffset = 0;

		// 4. Set end to the boundary point (node, length).
		this.endContainer = node;
		this.endOffset = length;
	}

	// Comparison types are exposed as properties of the constructor
	static readonly START_TO_START: number = 0;
	static readonly START_TO_END: number = 1;
	static readonly END_TO_END: number = 2;
	static readonly END_TO_START: number = 3;

	// Comparison types also exist as instance properties, assigned to the prototype below
	public readonly START_TO_START!: number;
	public readonly START_TO_END!: number;
	public readonly END_TO_END!: number;
	public readonly END_TO_START!: number;

	compareBoundaryPoints(how: number, sourceRange: Range): number {
		expectArity(arguments, 2);
		how = asUnsignedShort(how);
		sourceRange = asObject(sourceRange, Range);

		// 1. If how is not one of START_TO_START, START_TO_END, END_TO_END, and END_TO_START, then
		// throw a NotSupportedError.
		if (
			how !== Range.START_TO_START &&
			how !== Range.START_TO_END &&
			how !== Range.END_TO_END &&
			how !== Range.END_TO_START
		) {
			throwNotSupportedError('Unsupported comparison type');
		}

		// 2. If this’s root is not sourceRange’s root, then throw a WrongDocumentError.
		if (getRootOfRange(this) !== getRootOfRange(sourceRange)) {
			throwWrongDocumentError('Can not compare positions of ranges in different trees');
		}

		// 3. Let thisPoint and sourcePoint be null.
		// 4. Switch on how:
		switch (how) {
			// START_TO_START:
			case Range.START_TO_START:
				// Set thisPoint to this’s start and sourcePoint to sourceRange’s start.
				return compareBoundaryPointPositions(
					// thisPoint
					this.startContainer,
					this.startOffset,
					// sourcePoint
					sourceRange.startContainer,
					sourceRange.startOffset
				);

			// START_TO_END:
			case Range.START_TO_END:
				// Set thisPoint to this’s end and sourcePoint to sourceRange’s start.
				return compareBoundaryPointPositions(
					// thisPoint
					this.endContainer,
					this.endOffset,
					// sourcePoint
					sourceRange.startContainer,
					sourceRange.startOffset
				);

			// END_TO_END:
			case Range.END_TO_END:
				// Set thisPoint to this’s end and sourcePoint to sourceRange’s end.
				return compareBoundaryPointPositions(
					// thisPoint
					this.endContainer,
					this.endOffset,
					// sourcePoint
					sourceRange.endContainer,
					sourceRange.endOffset
				);

			// END_TO_START:
			default:
				// Set thisPoint to this’s start and sourcePoint to sourceRange’s end.
				return compareBoundaryPointPositions(
					// thisPoint
					this.startContainer,
					this.startOffset,
					// sourcePoint
					sourceRange.endContainer,
					sourceRange.endOffset
				);
		}

		// 5. Switch on the position of thisPoint relative to sourcePoint:
		// before: Return −1.
		// equal: Return 0.
		// after: Return 1.
		// (handled in switch above)
	}

	/**
	 * Removes the contents of the range
	 */
	deleteContents(): void {
		// 1. If this is collapsed, then return.
		if (this.collapsed) {
			return;
		}

		// 2. Let originalStartNode, originalStartOffset, originalEndNode, and originalEndOffset be
		// this's start node, start offset, end node, and end offset, respectively.
		const originalStartNode = this.startContainer;
		const originalStartOffset = this.startOffset;
		const originalEndNode = this.endContainer;
		const originalEndOffset = this.endOffset;

		// 3. If originalStartNode is originalEndNode and it is a CharacterData node:
		if (originalStartNode === originalEndNode && isCharacterDataNode(originalStartNode)) {
			// 3.1. Replace data of originalStartNode with originalStartOffset, originalEndOffset −
			// originalStartOffset, and the empty string.
			originalStartNode.replaceData(
				originalStartOffset,
				originalEndOffset - originalStartOffset,
				''
			);

			// 3.2. Return.
			return;
		}

		// 4. Let nodesToRemove be a list of all the nodes that are contained in this, in tree
		// order, omitting any node whose parent is also contained in this.
		const nodesToRemove: Node[] = [];
		forEachNodeContainedInRange(this, (node) => {
			nodesToRemove.push(node);
		});

		// 5. Let newNode and newOffset be null.
		let newNode: Node;
		let newOffset: number;
		// 6. If originalStartNode is an inclusive ancestor of originalEndNode, then set newNode to
		// originalStartNode and newOffset to originalStartOffset.
		if (originalStartNode.contains(originalEndNode)) {
			newNode = originalStartNode;
			newOffset = originalStartOffset;
		} else {
			// 7. Otherwise:
			// 7.1. Let referenceNode be originalStartNode.
			let referenceNode = originalStartNode;

			// 7.2. While referenceNode's parent is non-null and is not an inclusive ancestor of
			// originalEndNode: set referenceNode to its parent.
			while (
				referenceNode.parentNode !== null &&
				!referenceNode.parentNode.contains(originalEndNode)
			) {
				referenceNode = referenceNode.parentNode;
			}

			// 7.3. Set newNode to referenceNode’s parent and newOffset to referenceNode’s index + 1.
			// Note: If referenceNode’s parent were null, it would be the root of this. And then it
			// would be an inclusive ancestor of originalEndNode and we could not reach this point.
			newNode = referenceNode.parentNode!;
			newOffset = 1 + getNodeIndex(referenceNode);
		}

		// 8. Set this’s start and end to (newNode, newOffset).
		this.setStart(newNode, newOffset);
		this.collapse(true);

		// 9. If originalStartNode is a CharacterData node, then replace data of originalStartNode
		// with originalStartOffset, originalStartNode's length − originalStartOffset, and the empty
		// string.
		if (isCharacterDataNode(originalStartNode)) {
			originalStartNode.replaceData(
				originalStartOffset,
				originalStartNode.length - originalStartOffset,
				''
			);
		}

		// 10. For each node of nodesToRemove, in tree order: remove node.
		nodesToRemove.forEach((node) => {
			removeNode(node);
		});

		// 11. If originalEndNode is a CharacterData node, then replace data of originalEndNode with
		// 0, originalEndOffset, and the empty string.
		if (isCharacterDataNode(originalEndNode)) {
			originalEndNode.replaceData(0, originalEndOffset, '');
		}
	}

	/**
	 * Move the contents of this range into a new DocumentFragment
	 *
	 * @returns DocumentFragment containing the Range's previous contents
	 */
	extractContents(): DocumentFragment {
		return extractRange(this, false);
	}

	/**
	 * Clone the contents of this range into a new DocumentFragment
	 *
	 * @returns DocumentFragment containing a copy of the Range's contents
	 */
	cloneContents(): DocumentFragment {
		return extractRange(this, true);
	}

	/**
	 * Insert node at the start of this range
	 *
	 * @param node - Node to insert
	 */
	insertNode(node: Node): void {
		expectArity(arguments, 1);
		node = asObject(node, Node);

		insertNodeIntoRange(node, this);
	}

	/**
	 * Wraps the contents of this range in the given new parent
	 *
	 * This only works if the only partially contained nodes are text nodes. Any existing children
	 * of newParent will be removed.
	 *
	 * @param newParent - Node to insert
	 */
	surroundContents(newParent: Node): void {
		expectArity(arguments, 1);
		newParent = asObject(newParent, Node);

		// 1. If a non-Text node is partially contained in this, then throw an "InvalidStateError"
		// DOMException.
		const startNonTextNode = isTextNode(this.startContainer)
			? this.startContainer.parentNode
			: this.startContainer;
		const endNonTextNode = isTextNode(this.endContainer)
			? this.endContainer.parentNode
			: this.endContainer;
		if (startNonTextNode !== endNonTextNode) {
			throwInvalidStateError(
				'Can not use surroundContents on a range that has partially selected a non-Text node'
			);
		}

		// 2. If newParent is a Document, DocumentType, or DocumentFragment node, then throw an
		// "InvalidNodeTypeError" DOMException.
		// Note: For historical reasons CharacterData nodes are not checked here and end up throwing
		// later on as a side effect.
		if (
			isNodeOfType(
				newParent,
				NodeType.DOCUMENT_NODE,
				NodeType.DOCUMENT_TYPE_NODE,
				NodeType.DOCUMENT_FRAGMENT_NODE
			)
		) {
			throwInvalidNodeTypeError(
				'Can not use Document, DocumentType, or DocumentFragment as a parent node in surroundContents'
			);
		}

		// 3. Let fragment be the result of extracting this.
		const fragment = extractRange(this, false);

		// 4. If newParent has children, then replace all with null within newParent.
		if (newParent.firstChild) {
			replaceAllWithNode(null, newParent);
		}

		// 5. Insert newParent into this.
		insertNodeIntoRange(newParent, this);

		// 6. Append fragment to newParent.
		appendNode(fragment, newParent);

		// 7. Select newParent within this.
		this.selectNode(newParent);
	}

	/**
	 * Returns a range with the same start and end as this.
	 *
	 * @returns A copy of this
	 */
	cloneRange(): Range {
		const context = getContext(this);
		const range = new context.Range();
		range.startContainer = this.startContainer;
		range.startOffset = this.startOffset;
		range.endContainer = this.endContainer;
		range.endOffset = this.endOffset;
		return range;
	}

	/**
	 * Stops tracking the range.
	 *
	 * (non-standard) According to the spec, this method must do nothing. However, it is not yet
	 * possible in all browsers to allow garbage collection while keeping track of active ranges to
	 * be updated by mutations. Therefore, unless your code will only run in environments that
	 * implement the WeakRef proposal (https://github.com/tc39/proposal-weakrefs), make sure to call
	 * this method to stop updating the range and free up its resources.
	 */
	detach(): void {
		const context = getContext(this);
		context.removeRange(this);
	}

	/**
	 * Returns true if the given point is after or equal to the start point and before or equal to
	 * the end point of this.
	 *
	 * @param node   - Node of point to check
	 * @param offset - Offset of point to check
	 *
	 * @returns Whether the point is in the range
	 */
	isPointInRange(node: Node, offset: number): boolean {
		expectArity(arguments, 2);
		node = asObject(node, Node);
		offset = asUnsignedLong(offset);

		// 1. If node’s root is not this’s root, then return false.
		if (getRootOfNode(node) !== getRootOfRange(this)) {
			return false;
		}

		// 2. If node is a doctype, then throw an InvalidNodeTypeError.
		if (isNodeOfType(node, NodeType.DOCUMENT_TYPE_NODE)) {
			throwInvalidNodeTypeError('Point can not be under a doctype');
		}

		// 3. If offset is greater than node’s length, then throw an IndexSizeError.
		if (offset > determineLengthOfNode(node)) {
			throwIndexSizeError('Offset should not be past the end of node');
		}

		// 4. If (node, offset) is before start or after end, then return false.
		if (
			compareBoundaryPointPositions(node, offset, this.startContainer, this.startOffset) ===
				POSITION_BEFORE ||
			compareBoundaryPointPositions(node, offset, this.endContainer, this.endOffset) ===
				POSITION_AFTER
		) {
			return false;
		}

		// 5. Return true.
		return true;
	}

	/**
	 * Compares the given point to the range's boundary points.
	 *
	 * @param node   - Node of point to check
	 * @param offset - Offset of point to check
	 *
	 * @returns -1, 0 or 1 depending on whether the point is before, inside or after the range,
	 *         respectively
	 */
	comparePoint(node: Node, offset: number): number {
		expectArity(arguments, 2);
		node = asObject(node, Node);
		offset = asUnsignedLong(offset);

		// 1. If node’s root is not this’s root, then throw a WrongDocumentError.
		if (getRootOfNode(node) !== getRootOfRange(this)) {
			throwWrongDocumentError('Can not compare point to range in different trees');
		}

		// 2. If node is a doctype, then throw an InvalidNodeTypeError.
		if (isNodeOfType(node, NodeType.DOCUMENT_TYPE_NODE)) {
			throwInvalidNodeTypeError('Point can not be under a doctype');
		}

		// 3. If offset is greater than node’s length, then throw an IndexSizeError.
		if (offset > determineLengthOfNode(node)) {
			throwIndexSizeError('Offset should not be past the end of node');
		}

		// 4. If (node, offset) is before start, then return −1.
		if (
			compareBoundaryPointPositions(node, offset, this.startContainer, this.startOffset) ===
			POSITION_BEFORE
		) {
			return -1;
		}

		// 5. If (node, offset) is after end, then return 1.
		if (
			compareBoundaryPointPositions(node, offset, this.endContainer, this.endOffset) ===
			POSITION_AFTER
		) {
			return 1;
		}

		// 6. Return 0.
		return 0;
	}

	/**
	 * Returns true if range overlaps the range from before node to after node.
	 *
	 * @param node - The node to check
	 *
	 * @returns Whether the range intersects node
	 */
	intersectsNode(node: Node): boolean {
		expectArity(arguments, 1);
		node = asObject(node, Node);

		// 1. If node’s root is not this’s root, then return false.
		if (getRootOfNode(node) !== getRootOfRange(this)) {
			return false;
		}

		// 2. Let parent be node’s parent.
		const parent = node.parentNode;

		// 3. If parent is null, then return true.
		if (parent === null) {
			return true;
		}

		// 4. Let offset be node’s index.
		const offset = getNodeIndex(node);

		// 5. If (parent, offset) is before end and (parent, offset + 1) is after start, then
		// return true.
		// 6. Return false.
		return (
			compareBoundaryPointPositions(parent, offset, this.endContainer, this.endOffset) ===
				POSITION_BEFORE &&
			compareBoundaryPointPositions(
				parent,
				offset + 1,
				this.startContainer,
				this.startOffset
			) === POSITION_AFTER
		);
	}

	/**
	 * The stringification behavior must run these steps:
	 */
	toString(): string {
		// 1. Let string be the empty string.
		let s: string[] = [];

		// 2. If this's start node is this's end node and it is a Text node, then return the
		// substring of that Text node's data beginning at this's start offset and ending at this's
		// end offset.
		const startContainer = this.startContainer;
		if (isTextNode(startContainer)) {
			if (this.startContainer === this.endContainer) {
				return startContainer.substringData(
					this.startOffset,
					this.endOffset - this.startOffset
				);
			}

			// 3. If this's start node is a Text node, then append the substring of that node's data
			// from this's start offset until the end to string.
			s.push(
				startContainer.substringData(
					this.startOffset,
					startContainer.length - this.startOffset
				)
			);
		}

		// 4. Append the concatenation of the data of all Text nodes that are contained in this, in
		// tree order, to string.
		forEachNodeContainedInRange(this, (node) => {
			forEachInclusiveDescendant(node, (node) => {
				if (isTextNode(node)) {
					s.push(node.data);
				}
			});
		});

		// 5. If this's end node is a Text node, then append the substring of that node's data from
		// its start until this’s end offset to string.
		const endContainer = this.endContainer;
		if (isTextNode(endContainer)) {
			s.push(endContainer.substringData(0, this.endOffset));
		}

		// 6. Return string.
		return s.join('');
	}
}

// The constants are readonly in the typings, so assign them through a mutable view
const rangePrototype = Range.prototype as { -readonly [K in keyof Range]: Range[K] };
rangePrototype.START_TO_START = Range.START_TO_START;
rangePrototype.START_TO_END = Range.START_TO_END;
rangePrototype.END_TO_END = Range.END_TO_END;
rangePrototype.END_TO_START = Range.END_TO_START;

const POSITION_BEFORE = -1;
const POSITION_EQUAL = 0;
const POSITION_AFTER = 1;

/**
 * The position of a boundary point (nodeA, offsetA) relative to a boundary point (nodeB, offsetB)
 * is before, equal, or after, as returned by these steps:
 *
 * Note: for efficiency reasons, this implementation deviates from the algorithm given in 5.2.
 *
 * This implementation assumes it is called on nodes under the same root (step 1 of the spec
 * asserts that nodeA and nodeB have the same root).
 *
 * @param nodeA   - First boundary point's node
 * @param offsetA - First boundary point's offset
 * @param nodeB   - Second boundary point's node
 * @param offsetB - Second boundary point's offset
 *
 * @returns -1, 0 or 1, depending on the boundary points' relative positions
 */
function compareBoundaryPointPositions(
	nodeA: Node,
	offsetA: number,
	nodeB: Node,
	offsetB: number
): number {
	if (nodeA !== nodeB) {
		const ancestors1 = getInclusiveAncestors(nodeA);
		const ancestors2 = getInclusiveAncestors(nodeB);

		// Skip common parents
		while (ancestors1[0] && ancestors2[0] && ancestors1[0] === ancestors2[0]) {
			ancestors1.shift();
			ancestors2.shift();
		}

		// Compute offsets at the level under the last common parent. Add 0.5 to bias positions
		// inside the parent vs. those before or after.
		if (ancestors1.length) {
			offsetA = getNodeIndex(ancestors1[0]) + 0.5;
		}
		if (ancestors2.length) {
			offsetB = getNodeIndex(ancestors2[0]) + 0.5;
		}
	}

	// Compare positions at this level
	if (offsetA === offsetB) {
		return POSITION_EQUAL;
	}
	return offsetA < offsetB ? POSITION_BEFORE : POSITION_AFTER;
}

/**
 * The root of a live range is the root of its start node.
 *
 * @param range - The range to get the root of
 *
 * @returns The root of range
 */
function getRootOfRange(range: Range): Node {
	return getRootOfNode(range.startContainer);
}
