import Document from '../Document';
import Node from '../Node';

import { insertNode } from './mutationAlgorithms';
import { getNodeDocument } from './treeHelpers';

/**
 * To clone a single node given node (a node), document (a document), and fallbackRegistry (null or
 * a CustomElementRegistry object):
 *
 * @param node     - The node to clone
 * @param document - The document used to create the copy
 *
 * @returns The copy
 */
export function cloneSingleNode<TNode extends Node>(node: TNode, document: Document): TNode {
	// 1. Let copy be null.
	// 2. If node is an element:
	// 2.1. Let registry be node’s custom element registry.
	// 2.2. If registry is null and node’s keep custom element registry null is false, then set
	// registry to fallbackRegistry.
	// 2.3. If registry is a global custom element registry, then set registry to document’s
	// custom element registry’s effective global custom element registry.
	// (custom elements not implemented)
	// 2.4. Set copy to the result of creating an element, given document, node’s local name,
	// node’s namespace, node’s namespace prefix, node’s is value, false, and registry.
	// 2.5. Set copy’s keep custom element registry null to node’s keep custom element registry
	// null.
	// (custom elements not implemented)
	// 2.6. For each attribute of node’s attribute list:
	// 2.6.1. Let copyAttribute be the result of cloning a single node given attribute, document,
	// and null.
	// 2.6.2. Append copyAttribute to copy.
	// 3. Otherwise, if node is a document, set copy to the result of creating a document that
	// implements the same interfaces as node, given document’s relevant realm.
	// 4. Otherwise, set copy to the result of creating a node that implements the same interfaces
	// as node, given document.
	// 5. Fulfill these additional requirements, switching on the interface node implements:
	// Document:
	// 1. Set copy’s encoding, content type, URL, origin, type, mode, and allow declarative shadow
	// roots, to those of node.
	// 2. Set copy’s base URL override to the result of running node’s get the base URL.
	// (base URL not implemented)
	// 3. If node’s custom element registry’s is scoped is true, then set copy’s custom element
	// registry to node’s custom element registry.
	// DocumentType: Set copy’s name, public ID, and system ID to those of node.
	// Attr: Set copy’s namespace, namespace prefix, local name, and value to those of node.
	// Text, Comment: Set copy’s data to that of node.
	// ProcessingInstruction:
	// 1. Set copy’s target and data to those of node.
	// 2. Update attributes from data given copy.
	// (processing instruction attributes not implemented)
	// Otherwise: Do nothing.
	// 6. Assert: copy is a node.
	// 7. If node is a document, then set document to copy.
	// 8. Set copy’s node document to document.
	// (all handled by _copy method)
	const copy = node._copy(document) as TNode;

	// 9. Return copy.
	return copy;
}

/**
 * To clone a node given node (a node), document (a document) with default node’s node document,
 * subtree (a boolean) with default false, parent (a node or null) with default null,
 * fallbackRegistry (null or a CustomElementRegistry object) with default null, and
 * excludeDescendant (null or an algorithm that takes a node and returns a boolean) with default
 * null:
 *
 * @param node     - The node to clone
 * @param document - The document used to create the copy
 * @param subtree  - Whether to also clone node's descendants
 * @param parent   - The node to append the copy to, if any
 *
 * @returns The copy
 */
export default function cloneNode<TNode extends Node>(
	node: TNode,
	document: Document = getNodeDocument(node),
	subtree: boolean,
	parent: Node | null = null
): TNode {
	// 1. Assert: node is not a document or node is document.

	// 2. Let copy be the result of cloning a single node given node, document, and
	// fallbackRegistry.
	const copy = cloneSingleNode(node, document);

	// 3. Run any cloning steps defined for node in other applicable specifications and pass node,
	// copy, and subtree as parameters.
	// (cloning steps not implemented)

	// 4. If parent is non-null, then append copy to parent.
	// (we deviate from the spec here by inserting copy without the pre-insert validity checks and
	// with suppressObservers set to true. The checks can not fail as parent is a copy of node's
	// parent and copies are appended in the same order as their originals. As the copies are not
	// reachable until clone returns, they can not have registered observers or be part of a live
	// range. Running these steps would make cloning a deeply nested tree quadratic in its depth,
	// as each of them walks the ancestors of parent.)
	if (parent !== null) {
		insertNode(copy, parent, null, true);
	}

	// 5. If subtree is true:
	if (subtree) {
		// 5.1. Let childFallbackRegistry be fallbackRegistry.
		// 5.2. If node is an element, its custom element registry is null, and its keep custom
		// element registry null is true, then set childFallbackRegistry to null.
		// (custom elements not implemented)

		// 5.3. Clone the children of node into copy with document set to document,
		// fallbackRegistry set to childFallbackRegistry, and excludeDescendant set to
		// excludeDescendant.
		cloneChildren(node, copy, document);
	}

	// 6. If node is an element, node is a shadow host, and node’s shadow root’s clonable is true:
	// 6.1. Assert: copy is not a shadow host.
	// 6.2. Let shadowRootRegistry be node’s shadow root’s custom element registry.
	// 6.3. If shadowRootRegistry is a global custom element registry, then set shadowRootRegistry
	// to document’s custom element registry’s effective global custom element registry.
	// 6.4. Attach a shadow root with copy, node’s shadow root’s mode, node’s shadow root’s
	// delegates focus, node’s shadow root’s serializable, node’s shadow root’s slot assignment,
	// true, and shadowRootRegistry.
	// 6.5. Set copy’s shadow root’s declarative to node’s shadow root’s declarative.
	// 6.6. Set copy’s shadow root’s keep custom element registry null to node’s shadow root’s keep
	// custom element registry null.
	// 6.7. Clone the children of node’s shadow root into copy’s shadow root with document set to
	// document and excludeDescendant set to excludeDescendant.
	// Note: This intentionally does not pass the fallbackRegistry argument.
	// (shadow dom not implemented)

	// 7. Return copy.
	return copy;
}

/**
 * To clone the children of node (a node) into parent (a node), given document (a document) with
 * default node’s node document, fallbackRegistry (null or a CustomElementRegistry object) with
 * default null, and excludeDescendant (null or an algorithm that takes a node and returns a
 * boolean) with default null:
 *
 * @param node     - The node whose children to clone
 * @param parent   - The node to append the clones to
 * @param document - The document used to create the clones
 */
function cloneChildren(node: Node, parent: Node, document: Document): void {
	// 1. For each child of node’s children, in tree order:
	for (let child = node.firstChild; child; child = child.nextSibling) {
		// 1.1. If excludeDescendant is non-null and excludeDescendant given child returns true,
		// then continue.
		// (excludeDescendant not implemented, as it is only used by other specifications)

		// 1.2. Clone a node given child with document set to document, subtree set to true, parent
		// set to parent, fallbackRegistry set to fallbackRegistry, and excludeDescendant set to
		// excludeDescendant.
		cloneNode(child, document, true, parent);
	}
}
