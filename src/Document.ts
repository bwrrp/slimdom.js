import { NonElementParentNode, ParentNode, getChildren } from './mixins';
import Attr from './Attr';
import CDATASection from './CDATASection';
import Comment from './Comment';
import DocumentFragment from './DocumentFragment';
import DocumentType from './DocumentType';
import DOMImplementation from './DOMImplementation';
import { createElement, default as Element } from './Element';
import Node from './Node';
import ProcessingInstruction from './ProcessingInstruction';
import Text from './Text';
import Range from './Range';
import { getContext } from './context/Context';
import { isValidXmlName } from './dom-parsing/parsingAlgorithms';
import cloneNode from './util/cloneNode';
import createElementNS from './util/createElementNS';
import {
	expectArity,
	throwInvalidCharacterError,
	throwNotSupportedError,
} from './util/errorHelpers';
import {
	adoptNode,
	appendNodes,
	moveNode,
	prependNodes,
	replaceChildren,
} from './util/mutationAlgorithms';
import { NodeType, isNodeOfType } from './util/NodeType';
import {
	isValidAttributeLocalName,
	isValidElementLocalName,
	validateAndExtract,
} from './util/namespaceHelpers';
import { asNullableObject, asNullableString, asObject } from './util/typeHelpers';
import {
	getListOfElementsWithNamespaceAndLocalName,
	getListOfElementsWithQualifiedName,
} from './util/treeHelpers';

/**
 * Options for {@link Document.importNode}.
 *
 * @public
 */
export interface ImportNodeOptions {
	/**
	 * If true, only node itself is imported, without its descendants. Defaults to false.
	 */
	selfOnly?: boolean;
}

/**
 * 3.5. Interface Document
 *
 * @public
 */
export default class Document extends Node implements NonElementParentNode, ParentNode {
	// Node

	public get nodeType(): number {
		return NodeType.DOCUMENT_NODE;
	}

	public get nodeName(): string {
		return '#document';
	}

	public get nodeValue(): string | null {
		return null;
	}

	public set nodeValue(_newValue: string | null) {
		// Do nothing.
	}

	public get textContent(): string | null {
		return null;
	}

	public set textContent(_newValue: string | null) {
		// Do nothing.
	}

	public lookupPrefix(namespace: string | null): string | null {
		expectArity(arguments, 1);

		// 1. If namespace is null or the empty string, then return null.
		// (not necessary due to recursion)

		// 2. Switch on this:
		// Document
		// 1. If this's document element is null, then return null.
		if (this.documentElement === null) {
			return null;
		}

		// 2. Return the result of locating a namespace prefix for this's document element using
		// namespace.
		return this.documentElement.lookupPrefix(namespace);
	}

	public lookupNamespaceURI(prefix: string | null): string | null {
		expectArity(arguments, 1);

		// 1. If prefix is the empty string, then set it to null.
		// (not necessary due to recursion)

		// 2. Return the result of running locate a namespace for this using prefix.

		// To locate a namespace for a node using prefix, switch on node: Document
		// 1. If its document element is null, then return null.
		if (this.documentElement === null) {
			return null;
		}

		// 2. Return the result of running locate a namespace on its document element using prefix.
		return this.documentElement.lookupNamespaceURI(prefix);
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

	// Document

	/**
	 * Returns a reference to the DOMImplementation object associated with the document.
	 */
	public readonly implementation: DOMImplementation = new DOMImplementation(this);

	/**
	 * The doctype, or null if there is none.
	 */
	public doctype: DocumentType | null = null;

	/**
	 * The document element, or null if there is none.
	 */
	public documentElement: Element | null = null;

	/**
	 * Creates a new Document.
	 *
	 * Note: Unlike DOMImplementation#createDocument(), this constructor does not return an
	 * XMLDocument object, but a document (Document object).
	 */
	constructor() {
		super();
	}

	/**
	 * Returns the list of elements with the given qualified name.
	 *
	 * @param qualifiedName - Qualified name of the elements to collect.
	 *
	 * @returns  The list of elements with matching qualified name.
	 */
	public getElementsByTagName(qualifiedName: string): Element[] {
		expectArity(arguments, 1);
		qualifiedName = String(qualifiedName);

		return getListOfElementsWithQualifiedName(qualifiedName, this);
	}

	/**
	 * Returns the list of elements with the given namespace and local name.
	 *
	 * @param namespace - Namespace URI of the elements to collect.
	 * @param localName - Local name of the elements to collect
	 *
	 * @returns  The list of elements with matching namespace and local name.
	 */
	public getElementsByTagNameNS(namespace: string | null, localName: string): Element[] {
		expectArity(arguments, 2);
		namespace = asNullableString(namespace);
		localName = String(localName);

		return getListOfElementsWithNamespaceAndLocalName(namespace, localName, this);
	}

	/**
	 * Creates a new element in the null namespace.
	 *
	 * @param localName - Local name of the element
	 *
	 * @returns The new element
	 */
	public createElement(localName: string): Element {
		expectArity(arguments, 1);
		localName = String(localName);

		// 1. If localName is not a valid element local name, then throw an InvalidCharacterError.
		if (!isValidElementLocalName(localName)) {
			throwInvalidCharacterError('The local name is not a valid element local name');
		}

		// 2. If this is an HTML document, then set localName to localName in ASCII
		// lowercase.
		// (html documents not implemented)

		// 3. Let registry and is be the result of flattening element creation options given options
		// and this.
		// (custom elements not implemented)

		// 4. Let namespace be the HTML namespace, if this is an HTML document or this’s content
		// type is "application/xhtml+xml"; otherwise null.
		// (html documents not implemented)
		const namespace: string | null = null;

		// 5. Return the result of creating an element given this, localName, namespace, null, is,
		// true, and registry.
		return createElement(this, localName, namespace, null);
	}

	/**
	 * Creates a new element in the given namespace.
	 *
	 * @param namespace     - Namespace URI for the new element
	 * @param qualifiedName - Qualified name for the new element
	 *
	 * @returns The new element
	 */
	public createElementNS(namespace: string | null, qualifiedName: string): Element {
		expectArity(arguments, 2);
		namespace = asNullableString(namespace);
		qualifiedName = String(qualifiedName);

		// return the result of running the internal createElementNS steps, given this,
		// namespace, qualifiedName, and options.
		return createElementNS(this, namespace, qualifiedName);
	}

	/**
	 * Returns a new DocumentFragment node with its node document set to this.
	 *
	 * @returns The new document fragment
	 */
	public createDocumentFragment(): DocumentFragment {
		const context = getContext(this);
		const documentFragment = new context.DocumentFragment();
		documentFragment.ownerDocument = this;
		return documentFragment;
	}

	/**
	 * Returns a new Text node with its data set to data and node document set to this.
	 *
	 * @param data - Data for the new text node
	 *
	 * @returns The new text node
	 */
	public createTextNode(data: string): Text {
		expectArity(arguments, 1);
		data = String(data);

		const context = getContext(this);
		const text = new context.Text(data);
		text.ownerDocument = this;
		return text;
	}

	/**
	 * Returns a new CDATA section with the given data and node document set to this.
	 *
	 * @param data - Data for the new CDATA section
	 *
	 * @returns The new CDATA section
	 */
	public createCDATASection(data: string): CDATASection {
		expectArity(arguments, 1);
		data = String(data);

		// 1. If this is an HTML document, then throw a NotSupportedError.
		// (html documents not implemented)

		// 2. If data contains the string "]]>", then throw an InvalidCharacterError.
		if (data.indexOf(']]>') >= 0) {
			throwInvalidCharacterError('Data must not contain the string "]]>"');
		}

		// 3. Return a new CDATASection node with its data set to data and node document set to the
		// this.
		const context = getContext(this);
		const cdataSection = new context.CDATASection(data);
		cdataSection.ownerDocument = this;
		return cdataSection;
	}

	/**
	 * Returns a new Comment node with its data set to data and node document set to this.
	 *
	 * @param data - Data for the new comment
	 *
	 * @returns The new comment node
	 */
	public createComment(data: string): Comment {
		expectArity(arguments, 1);
		data = String(data);

		const context = getContext(this);
		const comment = new context.Comment(data);
		comment.ownerDocument = this;
		return comment;
	}

	/**
	 * Creates a new processing instruction node, with target set to target, data set to data, and
	 * node document set to this.
	 *
	 * @param target - Target for the new processing instruction
	 * @param data   - Data for the new processing instruction
	 *
	 * @returns The new processing instruction
	 */
	public createProcessingInstruction(target: string, data: string): ProcessingInstruction {
		expectArity(arguments, 2);
		target = String(target);
		data = String(data);

		// 1. If target does not match the Name production, then throw an InvalidCharacterError.
		if (!isValidXmlName(target)) {
			throwInvalidCharacterError('The target is not a valid Name');
		}

		// 2. If data contains the string "?>", then throw an InvalidCharacterError.
		if (data.indexOf('?>') >= 0) {
			throwInvalidCharacterError('Data must not contain the string "?>"');
		}

		// 3. Return a new ProcessingInstruction node, with target set to target, data set to data,
		// and node document set to this.
		const context = getContext(this);
		const pi = new context.ProcessingInstruction(target, data);
		pi.ownerDocument = this;
		return pi;
	}

	/**
	 * Creates a copy of a node from an external document that can be inserted into the current
	 * document.
	 *
	 * @param node    - The node to import
	 * @param options - Whether to also import node's descendants, or an ImportNodeOptions object
	 */
	public importNode<TNode extends Node>(
		node: TNode,
		options: boolean | ImportNodeOptions = false
	): TNode {
		expectArity(arguments, 1);
		node = asObject(node, Node);

		// 1. If node is a document or shadow root, then throw a NotSupportedError.
		if (isNodeOfType(node, NodeType.DOCUMENT_NODE)) {
			throwNotSupportedError('importing a Document node is not supported');
		}

		// 2. Let subtree be false.
		let subtree = false;

		// 3. Let registry be null.
		// (custom elements not implemented)

		// 4. If options is a boolean, then set subtree to options.
		// (WebIDL converts null and objects to the dictionary, and anything else to a boolean)
		if (typeof options !== 'object' && typeof options !== 'function') {
			subtree = Boolean(options);
		} else {
			// 5. Otherwise:
			// 5.1. Set subtree to the negation of options["selfOnly"].
			subtree = !(options !== null && Boolean(options.selfOnly));

			// 5.2. If options["customElementRegistry"] exists, then set registry to it.
			// 5.3. If registry’s is scoped is false and registry is not this’s custom element
			// registry, then throw a NotSupportedError.
			// (custom elements not implemented)
		}

		// 6. If registry is null, then set registry to the result of looking up a custom element
		// registry given this.
		// (custom elements not implemented)

		// 7. Return the result of cloning a node given node with document set to this, subtree set
		// to subtree, and fallbackRegistry set to registry.
		return cloneNode(node, this, subtree);
	}

	/**
	 * Adopts a node. The node and its subtree is removed from the document it's in (if any), and
	 * its ownerDocument is changed to the current document. The node can then be inserted into the
	 * current document.
	 *
	 * @param node - The node to adopt
	 */
	public adoptNode<TNode extends Node>(node: TNode): TNode {
		expectArity(arguments, 1);
		node = asObject(node, Node);

		// 1. If node is a document, then throw a NotSupportedError.
		if (isNodeOfType(node, NodeType.DOCUMENT_NODE)) {
			throwNotSupportedError('adopting a Document node is not supported');
		}

		// 2. If node is a shadow root, then throw a HierarchyRequestError.
		// 3. If node is a DocumentFragment node whose host is non-null, then return.
		// (shadow dom and HTML templates not implemented)

		// 4. Adopt node into this.
		adoptNode(node, this);

		// 5. Return node.
		return node;
	}

	/**
	 * Creates a new attribute node with the null namespace and given local name.
	 *
	 * @param localName - The local name of the attribute
	 *
	 * @returns The new attribute node
	 */
	public createAttribute(localName: string): Attr {
		expectArity(arguments, 1);
		localName = String(localName);

		// 1. If localName is not a valid attribute local name, then throw an InvalidCharacterError.
		if (!isValidAttributeLocalName(localName)) {
			throwInvalidCharacterError('The local name is not a valid attribute local name');
		}

		// 2. If this is an HTML document, then set localName to localName in ASCII
		// lowercase.
		// (html documents not implemented)

		// 3. Return a new attribute whose local name is localName and node document is context
		// object.
		const context = getContext(this);
		const attr = new context.Attr(null, null, localName, '', null);
		attr.ownerDocument = this;
		return attr;
	}

	/**
	 * Creates a new attribute node with the given namespace and qualified name.
	 *
	 * @param namespace     - Namespace URI for the new attribute, or null for the null namespace
	 * @param qualifiedName - Qualified name for the new attribute
	 *
	 * @returns The new attribute node
	 */
	public createAttributeNS(namespace: string | null, qualifiedName: string): Attr {
		expectArity(arguments, 2);
		namespace = asNullableString(namespace);
		qualifiedName = String(qualifiedName);

		// 1. Let (namespace, prefix, localName) be the result of validating and extracting
		// namespace and qualifiedName given "attribute".
		const {
			namespace: validatedNamespace,
			prefix,
			localName,
		} = validateAndExtract(namespace, qualifiedName, 'attribute');

		// 2. Return a new attribute whose namespace is namespace, namespace prefix is prefix, local
		// name is localName, and node document is this.
		const context = getContext(this);
		const attr = new context.Attr(validatedNamespace, prefix, localName, '', null);
		attr.ownerDocument = this;
		return attr;
	}

	/**
	 * Creates a new live Range, initially positioned at the root of this document.
	 *
	 * @returns The new Range
	 */
	public createRange(): Range {
		const context = getContext(this);
		const range = new context.Range();
		range.startContainer = this;
		range.startOffset = 0;
		range.endContainer = this;
		range.endOffset = 0;
		return range;
	}

	/**
	 * (non-standard) Creates a copy of this, not including its children.
	 *
	 * @param document - The node document to associate with the copy
	 *
	 * @returns A shallow copy of this
	 */
	public _copy(document: Document): Document {
		// 1. Set copy’s encoding, content type, URL, origin, type, mode, and allow declarative
		// shadow roots, to those of node.
		// 2. If node’s custom element registry’s is scoped is true, then set copy’s custom element
		// registry to node’s custom element registry.
		// (properties not implemented)

		const context = getContext(document);
		return new context.Document();
	}
}
