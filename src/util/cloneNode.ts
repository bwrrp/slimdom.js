import Document from '../Document';
import Node from '../Node';

import { isDocument } from './NodeType';
import { getNodeDocument } from './treeHelpers';

// 3.4. Interface Node

/**
 * To clone a node, with an optional document and clone children flag, run these steps:
 *
 * @param node          - The node to clone
 * @param cloneChildren - Whether to also clone node's descendants
 * @param document      - The document used to create the copy
 */
export default function cloneNode<TNode extends Node>(
	node: TNode,
	cloneChildren: boolean,
	document?: Document
): TNode {
	// 1. If document is not given, then set document to node’s node document.
	if (!document) {
		document = getNodeDocument(node);
	}

	// 2. Assert: node is not a document or node is document.

	// 3. If node is an element:
	// 3.1. Let copy be the result of creating an element, given document, node’s local name, node’s
	// namespace, node’s namespace prefix, and node’s is value.
	// 3.2. For each attribute of node’s attribute list:
	// 3.2.1. Let copyAttribute be a clone of attribute.
	// 3.2.2. Append copyAttribute to copy.
	// 4. Otherwise, let copy be a node that implements the same interfaces as node, and fulfills
	// these additional requirements, switching on node:
	// Document: Set copy’s encoding, content type, URL, origin, type, and mode, to those of node.
	// DocumentType: Set copy’s name, public ID, and system ID, to those of node.
	// Attr: Set copy’s namespace, namespace prefix, local name, and value, to those of node.
	// Text, Comment: Set copy’s data, to that of node.
	// ProcessingInstruction: Set copy’s target and data to those of node.
	// Any other node: —
	// (all handled by _copy method)
	const copy = node._copy(document) as TNode;

	// 5. If node is a document, then set document to copy.
	if (isDocument(node)) {
		document = copy as unknown as Document;
	}

	// 6. Set copy’s node document to document.
	// (handled by _copy method)

	// 7. Run any cloning steps defined for node in other applicable specifications and pass copy,
	// node, document, and the clone children flag if set, as parameters.
	// (cloning steps not implemented)

	// 8. If the clone children flag is set, then for each child child of node, in tree order:
	// append the result of cloning child with document and the clone children flag set, to copy.
	if (cloneChildren) {
		for (let child = node.firstChild; child; child = child.nextSibling) {
			copy.appendChild(cloneNode(child, true, document));
		}
	}

	// 9. If node is a shadow host whose shadow root’s clonable is true:
	// 9.1. Assert: copy is not a shadow host.
	// 9.2. Run attach a shadow root with copy, node’s shadow root’s mode, true, node’s shadow
	// root’s serializable, node’s shadow root’s delegates focus, and node’s shadow root’s slot
	// assignment.
	// 9.3. Set copy’s shadow root’s declarative to node’s shadow root’s declarative.
	// 9.4. For each child child of node’s shadow root, in tree order: append the result of cloning
	// child with document and the clone children flag set, to copy’s shadow root.
	// (shadow dom not implemented)

	// 10. Return copy.
	return copy;
}
