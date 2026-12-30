import { ParentNode, NonDocumentTypeChildNode, ChildNode } from './mixins';
import { getChildren, getPreviousElementSibling, getNextElementSibling } from './mixins';
import Attr from './Attr';
import Document from './Document';
import Node from './Node';
import { getContext } from './context/Context';
import { serializeFragment } from './dom-parsing/serializationAlgorithms';
import {
	appendNodes,
	getDescendantTextContent,
	insertNodesAfter,
	insertNodesBefore,
	moveNode,
	prependNodes,
	removeFromParent,
	replaceChildren,
	replaceWithNodes,
	stringReplaceAll,
} from './util/mutationAlgorithms';
import {
	appendAttribute,
	changeAttribute,
	removeAttribute,
	replaceAttribute,
} from './util/attrMutations';
import {
	expectArity,
	throwInUseAttributeError,
	throwInvalidCharacterError,
	throwNotFoundError,
} from './util/errorHelpers';
import {
	isValidAttributeLocalName,
	validateAndExtract,
	locateNamespacePrefix,
	XML_NAMESPACE,
	XMLNS_NAMESPACE,
} from './util/namespaceHelpers';
import { createAttribute } from './util/createNode';
import { NodeType } from './util/NodeType';
import {
	asNullableObject,
	asNullableString,
	asObject,
	ifNullActAsIfEmptyString,
} from './util/typeHelpers';
import {
	getListOfElementsWithNamespaceAndLocalName,
	getListOfElementsWithQualifiedName,
} from './util/treeHelpers';

/**
 * 4.9. Interface Element
 *
 * @public
 */
export default class Element
	extends Node
	implements ParentNode, NonDocumentTypeChildNode, ChildNode
{
	// Node

	public get nodeType(): number {
		return NodeType.ELEMENT_NODE;
	}

	public get nodeName(): string {
		return this.tagName;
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
		namespace = asNullableString(namespace);

		// 1. If namespace is null or the empty string, then return null.
		if (namespace === null || namespace === '') {
			return null;
		}

		// 2. Switch on the interface this implements:
		// Element: Return the result of locating a namespace prefix for this using namespace.
		return locateNamespacePrefix(this, namespace);
	}

	public lookupNamespaceURI(prefix: string | null): string | null {
		expectArity(arguments, 1);
		prefix = asNullableString(prefix);

		// 1. If prefix is the empty string, then set it to null.
		if (prefix === '') {
			prefix = null;
		}

		// 2. Return the result of running locate a namespace for this using prefix.

		// To locate a namespace for node given prefix, switch on the interface node implements:
		// Element
		// 1. If prefix is "xml", then return the XML namespace.
		if (prefix === 'xml') {
			return XML_NAMESPACE;
		}

		// 2. If prefix is "xmlns", then return the XMLNS namespace.
		if (prefix === 'xmlns') {
			return XMLNS_NAMESPACE;
		}

		// 3. If its namespace is non-null and its namespace prefix is prefix, then return
		// namespace.
		if (this.namespaceURI !== null && this.prefix === prefix) {
			return this.namespaceURI;
		}

		// 4. If it has an attribute whose namespace is the XMLNS namespace, namespace prefix is
		// "xmlns", and local name is prefix, or if prefix is null and it has an attribute whose
		// namespace is the XMLNS namespace, namespace prefix is null, and local name is "xmlns",
		// then return its value if it is not the empty string, and null otherwise.
		let ns = null;
		if (prefix !== null) {
			const attr = this.getAttributeNodeNS(XMLNS_NAMESPACE, prefix);
			if (attr && attr.prefix === 'xmlns') {
				ns = attr.value;
			}
		} else {
			const attr = this.getAttributeNodeNS(XMLNS_NAMESPACE, 'xmlns');
			if (attr && attr.prefix === null) {
				ns = attr.value;
			}
		}
		if (ns !== null) {
			return ns !== '' ? ns : null;
		}

		// 5. If its parent element is null, then return null.
		const parentElement = this.parentElement;
		if (parentElement === null) {
			return null;
		}

		// 6. Return the result of running locate a namespace on its parent element using prefix.
		return parentElement.lookupNamespaceURI(prefix);
	}

	// ChildNode

	public before(...nodes: (Node | string)[]): void {
		insertNodesBefore(this, nodes);
	}

	public after(...nodes: (Node | string)[]): void {
		insertNodesAfter(this, nodes);
	}

	public replaceWith(...nodes: (Node | string)[]): void {
		replaceWithNodes(this, nodes);
	}

	public remove(): void {
		removeFromParent(this);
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

	// NonDocumentTypeChildNode

	public get previousElementSibling(): Element | null {
		return getPreviousElementSibling(this);
	}

	public get nextElementSibling(): Element | null {
		return getNextElementSibling(this);
	}

	// Element

	public readonly namespaceURI: string | null;
	public readonly prefix: string | null;
	public readonly localName: string;
	public readonly tagName: string;

	/**
	 * (non-standard) Use Document#createElement or Document#createElementNS to create an Element.
	 *
	 * @param namespace - Namespace for the element
	 * @param prefix    - Prefix for the element
	 * @param localName - Local name for the element
	 */
	constructor(namespace: string | null, prefix: string | null, localName: string) {
		super();

		this.namespaceURI = namespace;
		this.prefix = prefix;
		this.localName = localName;
		this.tagName = prefix === null ? localName : `${prefix}:${localName}`;
	}

	/**
	 * Returns whether the element has any attributes.
	 *
	 * @returns True if the element has attributes, otherwise false
	 */
	public hasAttributes(): boolean {
		return this.attributes.length > 0;
	}

	/**
	 * The attributes for the element.
	 *
	 * Non-standard: the spec defines this as a NamedNodeMap, while this implementation uses an
	 * array.
	 */
	public readonly attributes: Attr[] = [];

	/**
	 * Get the value of the specified attribute.
	 *
	 * @param qualifiedName - The qualified name of the attribute
	 *
	 * @returns The value of the attribute, or null if no such attribute exists
	 */
	public getAttribute(qualifiedName: string): string | null {
		expectArity(arguments, 1);
		qualifiedName = String(qualifiedName);

		// 1. Let attr be the result of getting an attribute given qualifiedName and this.
		const attr = getAttributeByName(qualifiedName, this);

		// 2. If attr is null, return null.
		if (attr === null) {
			return null;
		}

		// 3. Return attr’s value.
		return attr.value;
	}

	/**
	 * Get the value of the specified attribute.
	 *
	 * @param namespace - The namespace of the attribute
	 * @param localName - The local name of the attribute
	 *
	 * @returns The value of the attribute, or null if no such attribute exists
	 */
	public getAttributeNS(namespace: string | null, localName: string): string | null {
		expectArity(arguments, 2);
		namespace = asNullableString(namespace);
		localName = String(localName);

		// 1. Let attr be the result of getting an attribute given namespace, localName, and this.
		const attr = getAttributeByNamespaceAndLocalName(namespace, localName, this);

		// 2. If attr is null, return null.
		if (attr === null) {
			return null;
		}

		// 3. Return attr’s value.
		return attr.value;
	}

	/**
	 * Sets the value of the specified attribute.
	 *
	 * @param qualifiedName - The qualified name of the attribute
	 * @param value         - The new value for the attribute
	 */
	public setAttribute(qualifiedName: string, value: string): void {
		expectArity(arguments, 2);
		qualifiedName = String(qualifiedName);
		value = String(value);

		// 1. If qualifiedName is not a valid attribute local name, then throw an
		// InvalidCharacterError.
		// Note: Despite the parameter naming, qualifiedName is only used as a qualified name if an
		// attribute already exists with that qualified name. Otherwise, it is used as the local name
		// of the new attribute. We only need to validate it for the latter case.
		if (!isValidAttributeLocalName(qualifiedName)) {
			throwInvalidCharacterError('The qualified name is not a valid attribute local name');
		}

		// 2. If this is in the HTML namespace and its node document is an HTML
		// document, then set qualifiedName to qualifiedName in ASCII lowercase.
		// (html documents not implemented)

		// 3. Let attribute be the first attribute in this's attribute list whose qualified name is
		// qualifiedName, and null otherwise.
		const attribute = getAttributeByName(qualifiedName, this);

		// 4. Let verifiedValue be the result of running these steps:
		// 4.1. If attribute is null, then return the result of calling get trusted type compliant
		// attribute value with qualifiedName, null, this, and value.
		// 4.2. Return the result of calling get trusted type compliant attribute value with
		// attribute's local name, attribute's namespace, this, and value.
		// (trusted types not implemented, so verifiedValue is value)

		// 5. Set attribute to the first attribute in this's attribute list whose qualified name is
		// qualifiedName, and null otherwise.
		// (not necessary, as the attribute list can only change here if trusted types callbacks
		// modify it)

		// 6. If attribute is non-null, then change attribute to verifiedValue and return.
		if (attribute !== null) {
			changeAttribute(attribute, value);
			return;
		}

		// 7. Set attribute to the result of creating an attribute given this’s node document,
		// qualifiedName, null, null, and verifiedValue.
		const newAttribute = createAttribute(this.ownerDocument!, qualifiedName, null, null, value);

		// 8. Append attribute to this.
		appendAttribute(newAttribute, this);
	}

	/**
	 * Sets the value of the specified attribute.
	 *
	 * @param namespace     - The namespace of the attribute
	 * @param qualifiedName - The qualified name of the attribute
	 * @param value         - The value for the attribute
	 */
	public setAttributeNS(namespace: string | null, qualifiedName: string, value: string): void {
		expectArity(arguments, 3);
		namespace = asNullableString(namespace);
		qualifiedName = String(qualifiedName);
		value = String(value);

		// 1. Let (namespace, prefix, localName) be the result of validating and extracting
		// namespace and qualifiedName given "attribute".
		const {
			namespace: validatedNamespace,
			prefix,
			localName,
		} = validateAndExtract(namespace, qualifiedName, 'attribute');

		// 2. Let verifiedValue be the result of calling get trusted type compliant attribute value
		// with localName, namespace, this, and value.
		// (trusted types not implemented, so verifiedValue is value)

		// 3. Set an attribute value for this using localName, verifiedValue, prefix, and
		// namespace.
		setAttributeValue(this, localName, value, prefix, validatedNamespace);
	}

	/**
	 * Removes the specified attribute.
	 *
	 * @param qualifiedName - The qualified name of the attribute
	 */
	public removeAttribute(qualifiedName: string): void {
		expectArity(arguments, 1);
		qualifiedName = String(qualifiedName);

		removeAttributeByName(qualifiedName, this);
	}

	/**
	 * Removes the specified attribute.
	 *
	 * @param namespace - The namespace of the attribute
	 * @param localName - The local name of the attribute
	 */
	public removeAttributeNS(namespace: string | null, localName: string): void {
		expectArity(arguments, 2);
		namespace = asNullableString(namespace);
		localName = String(localName);

		removeAttributeByNamespaceAndLocalName(namespace, localName, this);
	}

	/**
	 * If force is not given, "toggles" qualifiedName, removing it if it is present and adding it if
	 * it is not present. If force is true, adds qualifiedName. If force is false, removes
	 * qualifiedName.
	 *
	 * Returns true if qualifiedName is now present, and false otherwise.
	 *
	 * @param qualifiedName - The qualified name of the attribute to toggle
	 * @param force         - If true, adds the attribute, if false removes it
	 */
	public toggleAttribute(qualifiedName: string, force?: boolean): boolean {
		expectArity(arguments, 1);
		qualifiedName = String(qualifiedName);
		if (force !== undefined) {
			force = Boolean(force);
		}

		// 1. If qualifiedName is not a valid attribute local name, then throw an
		// "InvalidCharacterError" DOMException.
		// Note: See the discussion above about why we validate it as a local name, instead of a
		// qualified name.
		if (!isValidAttributeLocalName(qualifiedName)) {
			throwInvalidCharacterError('The qualified name is not a valid attribute local name');
		}

		// 2. If this is in the HTML namespace and its node document is an HTML
		// document, then set qualifiedName to qualifiedName in ASCII lowercase.
		// (html documents not implemented)

		// 3. Let attribute be the first attribute in this’s attribute list whose
		// qualified name is qualifiedName, and null otherwise.
		const attribute = getAttributeByName(qualifiedName, this);

		// 4. If attribute is null:
		if (attribute === null) {
			// 4.1. If force is not given or is true,
			if (force === undefined || force === true) {
				// ...then append the result of creating an attribute given this’s node document
				// and qualifiedName to this,
				appendAttribute(createAttribute(this.ownerDocument!, qualifiedName), this);
				// ...and then return true.
				return true;
			}

			// 4.2. Return false.
			return false;
		}

		// 5. If force is not given or is false,
		if (force === undefined || force === false) {
			// ...remove an attribute given qualifiedName and this,
			removeAttributeByName(qualifiedName, this);
			// ...and then return false.
			return false;
		}

		// 6. Return true.
		return true;
	}

	/**
	 * Returns true if the specified attribute exists and false otherwise.
	 *
	 * @param qualifiedName - The qualified name of the attribute
	 */
	public hasAttribute(qualifiedName: string): boolean {
		expectArity(arguments, 1);
		qualifiedName = String(qualifiedName);

		// 1. If this is in the HTML namespace and its node document is an HTML document, then set
		// qualifiedName to qualifiedName in ASCII lowercase.
		// (html documents not implemented)

		// 2. Return true if this has an attribute whose qualified name is qualifiedName; otherwise
		// false.
		return getAttributeByName(qualifiedName, this) !== null;
	}

	/**
	 * Returns true if the specified attribute exists and false otherwise.
	 *
	 * @param namespace - The namespace of the attribute
	 * @param localName - The local name of the attribute
	 */
	public hasAttributeNS(namespace: string | null, localName: string): boolean {
		expectArity(arguments, 2);
		namespace = asNullableString(namespace);
		localName = String(localName);

		// 1. If namespace is the empty string, then set it to null.
		// (handled by getAttributeByNamespaceAndLocalName, called below)
		// 2. Return true if this has an attribute whose namespace is namespace and local name is
		// localName; otherwise false.
		return getAttributeByNamespaceAndLocalName(namespace, localName, this) !== null;
	}

	/**
	 * Returns the specified attribute node, or null if no such attribute exists.
	 *
	 * @param qualifiedName - The qualified name of the attribute
	 *
	 * @returns The attribute, or null if no such attribute exists
	 */
	public getAttributeNode(qualifiedName: string): Attr | null {
		expectArity(arguments, 1);
		qualifiedName = String(qualifiedName);

		return getAttributeByName(qualifiedName, this);
	}

	/**
	 * Returns the specified attribute node, or null if no such attribute exists.
	 *
	 * @param namespace - The namespace of the attribute
	 * @param localName - The local name of the attribute
	 *
	 * @returns The attribute, or null if no such attribute exists
	 */
	public getAttributeNodeNS(namespace: string | null, localName: string): Attr | null {
		expectArity(arguments, 2);
		namespace = asNullableString(namespace);
		localName = String(localName);

		return getAttributeByNamespaceAndLocalName(namespace, localName, this);
	}

	/**
	 * Sets an attribute given its node
	 *
	 * @param attr - The attribute node to set
	 *
	 * @returns The previous attribute node for the attribute
	 */
	public setAttributeNode(attr: Attr): Attr | null {
		expectArity(arguments, 1);
		attr = asObject(attr, Attr);

		return setAttribute(attr, this);
	}

	/**
	 * Sets an attribute given its node
	 *
	 * @param attr - The attribute node to set
	 *
	 * @returns The previous attribute node for the attribute
	 */
	public setAttributeNodeNS(attr: Attr): Attr | null {
		expectArity(arguments, 1);
		attr = asObject(attr, Attr);

		return setAttribute(attr, this);
	}

	/**
	 * Removes an attribute given its node
	 *
	 * @param attr - The attribute node to remove
	 *
	 * @returns The removed attribute node
	 */
	public removeAttributeNode(attr: Attr): Attr {
		expectArity(arguments, 1);
		attr = asObject(attr, Attr);

		// 1. If this’s attribute list does not contain attr, then throw a NotFoundError.
		if (this.attributes.indexOf(attr) < 0) {
			throwNotFoundError('the specified attribute does not exist');
		}

		// 2. Remove attr.
		removeAttribute(attr);

		// 3. Return attr.
		return attr;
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
	 * (non-standard) Creates a copy of the given node
	 *
	 * @param document - The node document to associate with the copy
	 * @param other    - The node to copy
	 *
	 * @returns A shallow copy of the node
	 */
	public _copy(document: Document): Element {
		// 2.1. Let registry be node’s custom element registry.
		// 2.2. If registry is null and node’s keep custom element registry null is false, then set
		// registry to fallbackRegistry.
		// 2.3. If registry is a global custom element registry, then set registry to document’s
		// custom element registry’s effective global custom element registry.
		// (custom elements not implemented)

		// 2.4. Set copy to the result of creating an element, given document, node’s local name,
		// node’s namespace, node’s namespace prefix, node’s is value, false, and registry.
		const copyElement = createElement(document, this.localName, this.namespaceURI, this.prefix);

		// 2.5. Set copy’s keep custom element registry null to node’s keep custom element registry
		// null.
		// (custom elements not implemented)

		// 2.6. For each attribute of node’s attribute list:
		for (const attr of this.attributes) {
			// 2.6.1. Let copyAttribute be the result of cloning a single node given attribute,
			// document, and null.
			const copyAttribute = attr._copy(document);

			// 2.6.2. Append copyAttribute to copy.
			appendAttribute(copyAttribute, copyElement);
		}

		return copyElement;
	}

	// From the HTML Standard

	/**
	 * Returns a fragment of HTML or XML that represents the element's contents.
	 *
	 * In the case of an XML document, throws an "InvalidStateError" DOMException if the element
	 * cannot be serialized to XML.
	 */
	public get innerHTML() {
		// The innerHTML getter steps are to return the result of running fragment serializing
		// algorithm steps with this and true.
		return serializeFragment(this, true);
	}

	/**
	 * Returns a fragment of HTML or XML that represents the element and its contents.
	 *
	 * In the case of an XML document, throws an "InvalidStateError" DOMException if the element
	 * cannot be serialized to XML.
	 */
	public get outerHTML() {
		// 1. Let element be a fictional node whose only child is this.
		// 2. Return the result of running fragment serializing algorithm steps with element and
		// true.
		return serializeFragment(this, true, true);
	}
}

/**
 * To create an element internal given document (a document), interface (an interface), localName (a
 * string), namespace (a string or null), prefix (a string or null), state (a string), is (a string
 * or null), and registry (null or a CustomElementRegistry object):
 *
 * @param document  - The node document for the new element
 * @param localName - The local name for the new element
 * @param namespace - The namespace URI for the new element, or null for the null namespace
 * @param prefix    - The prefix for the new element, or null for no prefix
 *
 * @returns The new element
 */
function createElementInternal(
	document: Document,
	localName: string,
	namespace: string | null,
	prefix: string | null
): Element {
	// 1. Let element be the result of creating a node that implements interface, given document.
	// 2. Set element’s namespace to namespace, namespace prefix to prefix, local name to
	// localName, custom element registry to registry, custom element state to state, custom
	// element definition to null, and is value to is.
	// (custom elements not implemented, so registry, state, definition and is value are omitted)
	const context = getContext(document);
	const element = new context.Element(namespace, prefix, localName);
	element.ownerDocument = document;

	// 3. Assert: element’s attribute list is empty.

	// 4. Return element.
	return element;
}

/**
 * To create an element, given document (a document), localName (a string), namespace (a string or
 * null), prefix (a string or null) with default null, is (a string or null) with default null,
 * synchronousCustomElements (a boolean) with default false, and registry ("default", null, or a
 * CustomElementRegistry object) with default "default":
 *
 * @param document  - The node document for the new element
 * @param localName - The local name for the new element
 * @param namespace - The namespace URI for the new element, or null for the null namespace
 * @param prefix    - The prefix for the new element, or null for no prefix
 *
 * @returns The new element
 */
export function createElement(
	document: Document,
	localName: string,
	namespace: string | null,
	prefix: string | null = null
): Element {
	// 1. Let result be null.
	let result = null;

	// 2. If registry is "default", then set registry to the result of looking up a custom element
	// registry given document.
	// (custom elements not implemented)

	// 3. Let definition be the result of looking up a custom element definition given registry,
	// namespace, localName, and is.
	// (custom elements not implemented)

	// 4. If definition is non-null, and definition’s name is not equal to its local name (i.e.,
	// definition represents a customized built-in element):
	// 4.1. Let interface be the element interface for localName and the HTML namespace.
	// 4.2. Set result to the result of creating an element internal given document, interface,
	// localName, the HTML namespace, prefix, "undefined", is, and registry.
	// 4.3. If synchronousCustomElements is true, then run this step while catching any exceptions:
	// 4.3.1. Upgrade result using definition.
	// 4.3.catch. If this step threw an exception exception:
	// 4.3.catch.1. Report exception for definition’s constructor’s corresponding JavaScript
	// object’s associated realm’s global object.
	// 4.3.catch.2. Set result’s custom element state to "failed".
	// 4.4. Otherwise, enqueue a custom element upgrade reaction given result and definition.
	// (custom elements not implemented)

	// 5. Otherwise, if definition is non-null:
	// 5.1. If synchronousCustomElements is true:
	// 5.1.1. Let C be definition’s constructor.
	// 5.1.2. Let previousRegistry be the surrounding agent’s active custom element constructor
	// map[C] with default null.
	// 5.1.3. Set the surrounding agent’s active custom element constructor map[C] to registry.
	// 5.1.4. Run these steps while catching any exceptions:
	// 5.1.4.1. Set result to the result of constructing C, with no arguments.
	// 5.1.4.2. Assert: one of the following is true:
	// - result’s custom element state is "custom" and its custom element definition is non-null;
	// - result’s custom element state is "precustomized"; or
	// - result’s custom element state is neither "custom" nor "precustomized" and its custom
	//   element definition is null.
	// 5.1.4.3. Assert: result’s namespace is the HTML namespace.
	// IDL enforces that result is an HTMLElement object, which all use the HTML namespace.
	// 5.1.4.4. If result’s attribute list is not empty, then throw a NotSupportedError.
	// 5.1.4.5. If result has children, then throw a NotSupportedError.
	// 5.1.4.6. If result’s parent is non-null, then throw a NotSupportedError.
	// 5.1.4.7. If result’s node document is not document, then throw a NotSupportedError.
	// 5.1.4.8. If result’s local name is not equal to localName, then throw a NotSupportedError.
	// 5.1.4.9. Set result’s namespace prefix to prefix.
	// 5.1.4.10. Set result’s is value to null.
	// 5.1.4.11. Set result’s custom element registry to registry.
	// 5.1.4.catch. If any of these steps threw an exception exception:
	// 5.1.4.catch.1. Report exception for definition’s constructor’s corresponding JavaScript
	// object’s associated realm’s global object.
	// 5.1.4.catch.2. Set result to the result of creating an element internal given document,
	// HTMLUnknownElement, localName, the HTML namespace, prefix, "failed", null, and registry.
	// 5.1.5. If previousRegistry is null, then remove the surrounding agent’s active custom element
	// constructor map[C].
	// 5.1.6. Otherwise, set the surrounding agent’s active custom element constructor map[C] to
	// previousRegistry.
	// 5.2. Otherwise:
	// 5.2.1. Set result to the result of creating an element internal given document,
	// HTMLElement, localName, the HTML namespace, prefix, "undefined", null, and registry.
	// 5.2.2. Enqueue a custom element upgrade reaction given result and definition.
	// (custom elements not implemented)

	// 6. Otherwise:
	// 6.1. Let interface be the element interface for localName and namespace.
	// (interfaces other than Element not implemented)

	// 6.2. Set result to the result of creating an element internal given document, interface,
	// localName, namespace, prefix, "uncustomized", is, and registry.
	result = createElementInternal(document, localName, namespace, prefix);

	// 6.3. If namespace is the HTML namespace, and either localName is a valid custom element name
	// or is is non-null, then set result’s custom element state to "undefined".
	// (custom elements not implemented)

	// 7. Return result.
	return result;
}

/**
 * To get an attribute by name given qualifiedName (a string) and element (an element):
 *
 * @param qualifiedName - The qualified name of the attribute to get
 * @param element       - The element to get the attribute on
 *
 * @returns The first matching attribute, or null otherwise
 */
function getAttributeByName(qualifiedName: string, element: Element): Attr | null {
	// 1. If element is in the HTML namespace and its node document is an HTML document, then set
	// qualifiedName to qualifiedName in ASCII lowercase.
	// (html documents not implemented)

	// 2. Return the first attribute in element’s attribute list whose qualified name is
	// qualifiedName; otherwise null.
	return element.attributes.find((attr) => attr.name === qualifiedName) || null;
}

/**
 * To get an attribute by namespace and local name given namespace (null or a string), localName (a
 * string), and element (an element):
 *
 * @param namespace - Namespace for the attribute
 * @param localName - Local name for the attribute
 * @param element   - The element to get the attribute on
 *
 * @returns The first matching attribute, or null otherwise
 */
function getAttributeByNamespaceAndLocalName(
	namespace: string | null,
	localName: string,
	element: Element
): Attr | null {
	// 1. If namespace is the empty string, then set it to null.
	if (namespace === '') {
		namespace = null;
	}

	// 2. Return the attribute in element’s attribute list whose namespace is namespace and local
	// name is localName, if any; otherwise null.
	return (
		element.attributes.find(
			(attr) => attr.namespaceURI === namespace && attr.localName === localName
		) || null
	);
}

/**
 * To set an attribute given attr (an attribute) and element (an element):
 *
 * @param attr    - The new attribute to set
 * @param element - The element to set attr on
 *
 * @returns The previous attribute with attr's namespace and local name, or null if there was no such
 *         attribute
 */
function setAttribute(attr: Attr, element: Element): Attr | null {
	// 1. Let verifiedValue be the result of calling get trusted type compliant attribute value
	// with attr’s local name, attr’s namespace, element, and attr’s value.
	// (trusted types not implemented, so verifiedValue is attr’s value)

	// 2. If attr’s element is neither null nor element, throw an InUseAttributeError.
	if (attr.ownerElement !== null && attr.ownerElement !== element) {
		throwInUseAttributeError('attribute is in use by another element');
	}

	// 3. Let oldAttr be the result of getting an attribute given attr’s namespace, attr’s local
	// name, and element.
	const oldAttr = getAttributeByNamespaceAndLocalName(attr.namespaceURI, attr.localName, element);

	// 4. If oldAttr is attr, return attr.
	if (oldAttr === attr) {
		return attr;
	}

	// 5. Set attr’s value to verifiedValue.
	// (trusted types not implemented, so verifiedValue is already attr’s value)

	// 6. If oldAttr is non-null, then replace oldAttr with attr.
	if (oldAttr !== null) {
		replaceAttribute(oldAttr, attr);
	} else {
		// 7. Otherwise, append attr to element.
		appendAttribute(attr, element);
	}

	// 8. Return oldAttr.
	return oldAttr;
}

/**
 * To set an attribute value given element (an element), localName (a string), value (a string),
 * prefix (null or a string) with default null, and namespace (null or a string) with default null:
 *
 * @param element   - Element to set the attribute value on
 * @param localName - Local name of the attribute
 * @param value     - New value of the attribute
 * @param prefix    - Prefix of the attribute
 * @param namespace - Namespace of the attribute
 */
function setAttributeValue(
	element: Element,
	localName: string,
	value: string,
	prefix: string | null,
	namespace: string | null
): void {
	// 1. Let attribute be the result of getting an attribute given namespace, localName, and
	// element.
	const attribute = getAttributeByNamespaceAndLocalName(namespace, localName, element);

	// 2. If attribute is null, then append the result of creating an attribute given element’s
	// node document, localName, namespace, prefix, and value to element, and then return.
	if (attribute === null) {
		appendAttribute(
			createAttribute(element.ownerDocument!, localName, namespace, prefix, value),
			element
		);
		return;
	}

	// 3. Change attribute to value.
	changeAttribute(attribute, value);
}

/**
 * To remove an attribute by name given qualifiedName (a string) and element (an element):
 *
 * @param qualifiedName - Qualified name of the attribute
 * @param element       - The element to remove the attribute from
 *
 * @returns The removed attribute, or null if no matching attribute exists
 */
function removeAttributeByName(qualifiedName: string, element: Element): Attr | null {
	// 1. Let attr be the result of getting an attribute given qualifiedName and element.
	const attr = getAttributeByName(qualifiedName, element);

	// 2. If attr is non-null, then remove attr.
	if (attr !== null) {
		removeAttribute(attr);
	}

	// 3. Return attr.
	return attr;
}

/**
 * To remove an attribute by namespace and local name given namespace (null or a string), localName
 * (a string), and element (an element):
 *
 * @param namespace - The namespace of the attribute
 * @param localName - The local name of the attribute
 * @param element   - The element to remove the attribute from
 *
 * @returns The removed attribute, or null if no matching attribute exists
 */
function removeAttributeByNamespaceAndLocalName(
	namespace: string | null,
	localName: string,
	element: Element
): Attr | null {
	// 1. Let attr be the result of getting an attribute given namespace, localName, and element.
	const attr = getAttributeByNamespaceAndLocalName(namespace, localName, element);

	// 2. If attr is non-null, then remove attr.
	if (attr !== null) {
		removeAttribute(attr);
	}

	// 3. Return attr.
	return attr;
}
