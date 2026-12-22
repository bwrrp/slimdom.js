import { replaceData, substringData, default as CharacterData } from './CharacterData';
import Document from './Document';
import { getContext } from './context/Context';
import { createTextNode } from './util/createNode';
import { expectArity, throwIndexSizeError } from './util/errorHelpers';
import { insertNode } from './util/mutationAlgorithms';
import { NodeType, isNodeOfType } from './util/NodeType';
import { getNodeIndex } from './util/treeHelpers';
import { asUnsignedLong } from './util/typeHelpers';

/**
 * 3.11. Interface Text
 *
 * @public
 */
export default class Text extends CharacterData {
	// Node

	public get nodeType(): number {
		return NodeType.TEXT_NODE;
	}

	public get nodeName(): string {
		return '#text';
	}

	// Text

	/**
	 * Returns a new Text node whose data is data and node document is current global object’s
	 * associated Document.
	 *
	 * @param data - The data for the new text node
	 */
	constructor(data: string = '') {
		super(data);

		const context = getContext(this);
		this.ownerDocument = context.document;
	}

	/**
	 * Splits data at the given offset and returns the remainder as Text node.
	 *
	 * @param offset - The offset at which to split
	 *
	 * @returns a text node containing the second half of the split node's data
	 */
	public splitText(offset: number): Text {
		expectArity(arguments, 1);
		offset = asUnsignedLong(offset);

		return splitText(this, offset);
	}

	/**
	 * (non-standard) Creates a copy of this, not including its children.
	 *
	 * @param document - The node document to associate with the copy
	 *
	 * @returns A shallow copy of this
	 */
	public _copy(document: Document): Text {
		// Set copy to the result of creating a node that implements the same interfaces as node,
		// given document.
		// Set copy’s data to that of node.
		const context = getContext(document);
		const copy = new context.Text(this.data);
		copy.ownerDocument = document;
		return copy;
	}

	/**
	 * Returns the combined data of all direct Text node siblings.
	 *
	 * @returns the concatenation of the data of the contiguous Text nodes of this, in
	 *          tree order.
	 */
	public get wholeText(): string {
		const allData: string[] = [this.data];

		let previousSibling = this.previousSibling;
		while (
			previousSibling !== null &&
			isNodeOfType(previousSibling, NodeType.TEXT_NODE, NodeType.CDATA_SECTION_NODE)
		) {
			const data = (previousSibling as Text).data;
			allData.unshift(data);
			previousSibling = previousSibling.previousSibling;
		}

		let nextSibling = this.nextSibling;
		while (
			nextSibling !== null &&
			isNodeOfType(nextSibling, NodeType.TEXT_NODE, NodeType.CDATA_SECTION_NODE)
		) {
			const data = (nextSibling as Text).data;
			allData.push(data);
			nextSibling = nextSibling.nextSibling;
		}

		return allData.join('');
	}
}

/**
 * To split node (a Text node) given offset (an integer):
 *
 * @param node   - The text node to split
 * @param offset - The offset to split at
 *
 * @returns a text node containing the second half of the split node's data
 */
function splitText(node: Text, offset: number): Text {
	// 1. Let length be node’s length.
	const length = node.length;

	// 2. If offset is greater than length, then throw an IndexSizeError.
	if (offset > length) {
		throwIndexSizeError("can not split past the node's length");
	}

	// 3. Let count be length − offset.
	const count = length - offset;

	// 4. Let newData be the result of substringing data of node with offset and count.
	const newData = substringData(node, offset, count);

	// 5. Let newNode be the result of creating a text node given node’s node document and newData.
	const newNode = createTextNode(node.ownerDocument!, newData);

	// 6. Let parent be node’s parent.
	const parent = node.parentNode;

	// 7. If parent is non-null:
	if (parent !== null) {
		// 7.1. Insert newNode into parent before node’s next sibling.
		insertNode(newNode, parent, node.nextSibling);

		const indexOfNodePlusOne = getNodeIndex(node) + 1;
		const context = getContext(node);
		context.forEachRange((range) => {
			// 7.2. For each live range whose start node is node and start offset is greater than
			// offset, set its start node to newNode and decrease its start offset by offset.
			if (range.startContainer === node && range.startOffset > offset) {
				range.startContainer = newNode;
				range.startOffset -= offset;
			}

			// 7.3. For each live range whose end node is node and end offset is greater than
			// offset, set its end node to newNode and decrease its end offset by offset.
			if (range.endContainer === node && range.endOffset > offset) {
				range.endContainer = newNode;
				range.endOffset -= offset;
			}

			// 7.4. For each live range whose start node is parent and start offset is equal to the
			// index of node plus 1, increase its start offset by 1.
			if (range.startContainer === parent && range.startOffset === indexOfNodePlusOne) {
				range.startOffset += 1;
			}

			// 7.5. For each live range whose end node is parent and end offset is equal to the
			// index of node plus 1, increase its end offset by 1.
			if (range.endContainer === parent && range.endOffset === indexOfNodePlusOne) {
				range.endOffset += 1;
			}
		});
	}

	// 8. Replace data of node with offset, count, and the empty string.
	replaceData(node, offset, count, '');

	// 9. Return newNode.
	return newNode;
}
