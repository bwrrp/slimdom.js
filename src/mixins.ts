import CharacterData from './CharacterData';
import Document from './Document';
import DocumentFragment from './DocumentFragment';
import Element from './Element';
import Node from './Node';

import { isElement } from './util/NodeType';
import { moveNode } from './util/mutationAlgorithms';

/**
 * 4.2.4. Mixin NonElementParentNode
 */
export interface NonElementParentNode {}
// Document implements NonElementParentNode;
// DocumentFragment implements NonElementParentNode;

/**
 * 4.2.6. Mixin ParentNode
 */
export interface ParentNode {
	readonly children: Element[];

	firstElementChild: Element | null;
	lastElementChild: Element | null;
	childElementCount: number;

	prepend(...nodes: (Node | string)[]): void;
	append(...nodes: (Node | string)[]): void;
	replaceChildren(...nodes: (Node | string)[]): void;
	moveBefore(node: Node, child: Node | null): void;
}
// Document implements ParentNode;
// DocumentFragment implements ParentNode;
// Element implements ParentNode;

/**
 * Converts the nodes argument of the ParentNode and ChildNode methods to a list of (Node or
 * DOMString) values, as WebIDL does: each value that is not a node is converted to a string.
 *
 * @param nodes - The rest argument of the method, which is converted in place
 *
 * @returns nodes
 */
export function asNodesOrStrings(nodes: unknown[]): (Node | string)[] {
	for (let i = 0; i < nodes.length; ++i) {
		const value = nodes[i];
		if (!(value instanceof Node)) {
			nodes[i] = String(value);
		}
	}
	return nodes as (Node | string)[];
}

/**
 * Returns the element children of node.
 *
 * (Non-standard) According to the spec, the children getter should return a live HTMLCollection.
 * This implementation returns a static array instead.
 *
 * @param node - The node to get element children of
 *
 * @returns The
 */
export function getChildren(node: ParentNode): Element[] {
	const elements: Element[] = [];
	for (let child = node.firstElementChild; child; child = child.nextElementSibling) {
		elements.push(child);
	}
	return elements;
}

/**
 * The moveBefore(node, child) method steps are:
 *
 * @param thisObject - The node on which the method is called
 * @param node       - The node to move
 * @param child      - The child before which to move node, or null to move it to the end
 */
export function moveBefore(thisObject: Node & ParentNode, node: Node, child: Node | null): void {
	// 1. Let referenceChild be child.
	let referenceChild = child;

	// 2. If referenceChild is node, then set referenceChild to node’s next sibling.
	if (referenceChild === node) {
		referenceChild = node.nextSibling;
	}

	// 3. Move node into this before referenceChild.
	moveNode(node, thisObject, referenceChild);
}

/**
 * 4.2.7. Mixin NonDocumentTypeChildNode
 */
export interface NonDocumentTypeChildNode {
	readonly previousElementSibling: Element | null;
	readonly nextElementSibling: Element | null;
}
// Element implements NonDocumentTypeChildNode;
// CharacterData implements NonDocumentTypeChildNode;

export function getPreviousElementSibling(node: Node): Element | null {
	for (let sibling = node.previousSibling; sibling; sibling = sibling.previousSibling) {
		if (isElement(sibling)) {
			return sibling;
		}
	}

	return null;
}

export function getNextElementSibling(node: Node): Element | null {
	for (let sibling = node.nextSibling; sibling; sibling = sibling.nextSibling) {
		if (isElement(sibling)) {
			return sibling;
		}
	}

	return null;
}

/**
 * 4.2.8. Mixin ChildNode
 */
export interface ChildNode {
	before(...nodes: (Node | string)[]): void;
	after(...nodes: (Node | string)[]): void;
	replaceWith(...nodes: (Node | string)[]): void;
	remove(): void;
}
// DocumentType implements ChildNode;
// Element implements ChildNode;
// CharacterData implements ChildNode;
