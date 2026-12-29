import { NonElementParentNode, ParentNode, getChildren } from './mixins';
import Document from './Document';
import Element from './Element';
import Node from './Node';
import { getContext } from './context/Context';
import { expectArity } from './util/errorHelpers';
import {
	appendNodes,
	prependNodes,
	getDescendantTextContent,
	stringReplaceAll,
	replaceChildren,
	moveNode,
} from './util/mutationAlgorithms';
import { NodeType } from './util/NodeType';
import { asNullableObject, asObject, ifNullActAsIfEmptyString } from './util/typeHelpers';

/**
 * @public
 */
export default class DocumentFragment extends Node implements NonElementParentNode, ParentNode {
	// Node

	public get nodeType(): number {
		return NodeType.DOCUMENT_FRAGMENT_NODE;
	}

	public get nodeName(): string {
		return '#document-fragment';
	}

	public get nodeValue(): string | null {
		return null;
	}

	public set nodeValue(newValue: string | null) {
		// Do nothing.
	}

	public get textContent(): string | null {
		// The descendant text content of node.
		return getDescendantTextContent(this);
	}

	public set textContent(newValue: string | null) {
		newValue = ifNullActAsIfEmptyString(newValue);

		// String replace all with value within node.
		stringReplaceAll(this, newValue);
	}

	public lookupPrefix(namespace: string | null): string | null {
		expectArity(arguments, 1);

		// 1. If namespace is null or the empty string, then return null.
		// (not necessary due to return value)

		// 2. Switch on the interface this implements:
		// DocumentFragment: Return null.
		return null;
	}

	public lookupNamespaceURI(prefix: string | null): string | null {
		expectArity(arguments, 1);

		// 1. If prefix is the empty string, then set it to null.
		// (not necessary due to return value)

		// 2. Return the result of running locate a namespace for this using prefix.

		// To locate a namespace for node given prefix, switch on the interface node implements:
		// DocumentFragment
		// Return null.
		return null;
	}

	// ParentNode

	public get children(): Element[] {
		return getChildren(this);
	}

	public firstElementChild: Element | null = null;
	public lastElementChild: Element | null = null;
	public childElementCount: number = 0;

	public prepend(...nodes: (Node | string)[]): void {
		prependNodes(this, nodes);
	}

	public append(...nodes: (Node | string)[]): void {
		appendNodes(this, nodes);
	}

	public replaceChildren(...nodes: (Node | string)[]): void {
		replaceChildren(this, nodes);
	}

	public moveBefore(node: Node, child: Node | null): void {
		expectArity(arguments, 2);
		node = asObject(node, Node);
		child = asNullableObject(child, Node);

		// 1. Let referenceChild be child.
		let referenceChild = child;

		// 2. If referenceChild is node, then set referenceChild to node’s next sibling.
		if (referenceChild === node) {
			referenceChild = node.nextSibling;
		}

		// 3. Move node into this before referenceChild.
		moveNode(node, this, referenceChild);
	}

	/**
	 * Return a new DocumentFragment node whose node document is current global object’s associated
	 * Document.
	 */
	constructor() {
		super();

		const context = getContext(this);
		this.ownerDocument = context.document;
	}

	/**
	 * (non-standard) Creates a copy of this, not including its children.
	 *
	 * @param document - The node document to associate with the copy
	 *
	 * @returns A shallow copy of this
	 */
	public _copy(document: Document): DocumentFragment {
		// Set copy to the result of creating a node that implements the same interfaces as node,
		// given document.
		const context = getContext(document);
		const copy = new context.DocumentFragment();
		copy.ownerDocument = document;
		return copy;
	}
}
