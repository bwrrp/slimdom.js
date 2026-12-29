import Document from './Document';
import Element from './Element';
import Node from './Node';
import { getContext } from './context/Context';
import { changeAttribute } from './util/attrMutations';
import { expectArity } from './util/errorHelpers';
import { NodeType } from './util/NodeType';
import { ifNullActAsIfEmptyString } from './util/typeHelpers';

/**
 * 3.9.2. Interface Attr
 *
 * @public
 */
export default class Attr extends Node {
	// Node

	public get nodeType(): number {
		return NodeType.ATTRIBUTE_NODE;
	}

	public get nodeName(): string {
		// Return the qualified name
		return this.name;
	}

	public get nodeValue(): string | null {
		return this._value;
	}

	public set nodeValue(newValue: string | null) {
		newValue = ifNullActAsIfEmptyString(newValue);

		// Set an existing attribute value with this and the given value.
		setExistingAttributeValue(this, newValue);
	}

	public get textContent(): string | null {
		return this._value;
	}

	public set textContent(newValue: string | null) {
		newValue = ifNullActAsIfEmptyString(newValue);

		// Set an existing attribute value with node and value.
		setExistingAttributeValue(this, newValue);
	}

	public lookupPrefix(namespace: string | null): string | null {
		expectArity(arguments, 1);

		// 1. If namespace is null or the empty string, then return null.
		// (not necessary due to recursion)

		// 2. Switch on the interface this implements:
		// Attr
		// 1. If this's element is null, then return null.
		if (this.ownerElement === null) {
			return null;
		}

		// 2. Return the result of locating a namespace prefix for this's element using namespace.
		return this.ownerElement.lookupPrefix(namespace);
	}

	public lookupNamespaceURI(prefix: string | null): string | null {
		expectArity(arguments, 1);

		// 1. If prefix is the empty string, then set it to null.
		// (not necessary due to recursion)

		// 2. Return the result of running locate a namespace for this using prefix.

		// To locate a namespace for node given prefix, switch on the interface node implements:
		// Attr
		// 1. If its element is null, then return null.
		if (this.ownerElement === null) {
			return null;
		}

		// 2. Return the result of running locate a namespace on its element using prefix.
		return this.ownerElement.lookupNamespaceURI(prefix);
	}

	// Attr

	public readonly namespaceURI: string | null;
	public readonly prefix: string | null;
	public readonly localName: string;
	public readonly name: string;

	private _value: string;

	public get value(): string {
		return this._value;
	}

	public set value(value: string) {
		setExistingAttributeValue(this, value);
	}

	public ownerElement: Element | null;

	/**
	 * (non-standard) use Document#createAttribute(NS) or Element#setAttribute(NS) to create
	 * attribute nodes
	 *
	 * @param namespace - The namespace URI for the attribute
	 * @param prefix    - The prefix for the attribute
	 * @param localName - The local name for the attribute
	 * @param value     - The value for the attribute
	 * @param element   - The element for the attribute, or null if the attribute is not attached to
	 *                    an element
	 */
	constructor(
		namespace: string | null,
		prefix: string | null,
		localName: string,
		value: string,
		element: Element | null
	) {
		super();

		this.namespaceURI = namespace;
		this.prefix = prefix;
		this.localName = localName;
		this.name = prefix === null ? localName : `${prefix}:${localName}`;
		this._value = value;
		this.ownerElement = element;
		this.ownerDocument = element ? element.ownerDocument : getContext(this).document;
	}

	/**
	 * (non-standard) Creates a copy of this, not including its children.
	 *
	 * @param document - The node document to associate with the copy
	 *
	 * @returns A shallow copy of this
	 */
	public _copy(document: Document): Attr {
		// Set copy to the result of creating a node that implements the same interfaces as node,
		// given document.
		// Set copy’s namespace, namespace prefix, local name, and value to those of node.
		const context = getContext(document);
		const copy = new context.Attr(
			this.namespaceURI,
			this.prefix,
			this.localName,
			this.value,
			null
		);
		copy.ownerDocument = document;
		return copy;
	}
}

/**
 * To set an existing attribute value, given attribute (an attribute) and value (a string):
 *
 * @param attribute - The attribute to set the value of
 * @param value     - The new value for attribute
 */
function setExistingAttributeValue(attribute: Attr, value: string) {
	value = String(value);

	// 1. If attribute’s element is null, then set attribute’s value to value and return.
	if (attribute.ownerElement === null) {
		(attribute as any)._value = value;
		return;
	}

	// 2. Let element be attribute’s element.
	// 3. Let verifiedValue be the result of calling get trusted type compliant attribute value
	// with attribute’s local name, attribute’s namespace, element, and value.
	// (trusted types not implemented, so verifiedValue is value)

	// 4. If attribute’s element is null, then set attribute’s value to verifiedValue and return.
	// (only possible if trusted types callbacks remove the attribute, which can not happen here)

	// 5. Change attribute to verifiedValue.
	changeAttribute(attribute, value);
}
