import Attr from '../Attr';
import CDATASection from '../CDATASection';
import Comment from '../Comment';
import Document from '../Document';
import DocumentFragment from '../DocumentFragment';
import DocumentType from '../DocumentType';
import ProcessingInstruction from '../ProcessingInstruction';
import Text from '../Text';
import { getContext } from '../context/Context';

// 3.6. Interface DocumentType

/**
 * To create a doctype given document (a document), name (a string), publicId (a string) with
 * default the empty string, and systemId (a string) with default the empty string:
 *
 * @param document - The node document for the new doctype
 * @param name     - The name of the new doctype
 * @param publicId - The public ID of the new doctype
 * @param systemId - The system ID of the new doctype
 *
 * @returns The new doctype
 */
export function createDoctype(
	document: Document,
	name: string,
	publicId: string = '',
	systemId: string = ''
): DocumentType {
	// 1. Let doctype be the result of creating a node that implements DocumentType, given
	// document.
	// 2. Set doctype’s name to name, public ID to publicId, and system ID to systemId.
	const context = getContext(document);
	const doctype = new context.DocumentType(name, publicId, systemId);
	doctype.ownerDocument = document;

	// 3. Return doctype.
	return doctype;
}

// 3.7. Interface DocumentFragment

/**
 * To create a document fragment given document (a document): return the result of creating a node
 * that implements DocumentFragment, given document.
 *
 * @param document - The node document for the new document fragment
 *
 * @returns The new document fragment
 */
export function createDocumentFragment(document: Document): DocumentFragment {
	const context = getContext(document);
	const fragment = new context.DocumentFragment();
	fragment.ownerDocument = document;
	return fragment;
}

// 3.9.2. Interface Attr

/**
 * To create an attribute given document (a document), localName (a string), namespace (a string or
 * null) with default null, prefix (a string or null) with default null, and value (a string) with
 * default the empty string:
 *
 * @param document  - The node document for the new attribute
 * @param localName - The local name of the new attribute
 * @param namespace - The namespace of the new attribute
 * @param prefix    - The namespace prefix of the new attribute
 * @param value     - The value of the new attribute
 *
 * @returns The new attribute
 */
export function createAttribute(
	document: Document,
	localName: string,
	namespace: string | null = null,
	prefix: string | null = null,
	value: string = ''
): Attr {
	// 1. Let attribute be the result of creating a node that implements Attr, given document.
	// 2. Set attribute’s namespace to namespace, namespace prefix to prefix, local name to
	// localName, and value to value.
	const context = getContext(document);
	const attribute = new context.Attr(namespace, prefix, localName, value, null);
	attribute.ownerDocument = document;

	// 3. Return attribute.
	return attribute;
}

// 3.11. Interface Text

/**
 * To create a text node given document (a document) and data (a string):
 *
 * @param document - The node document for the new text node
 * @param data     - The data for the new text node
 *
 * @returns The new text node
 */
export function createTextNode(document: Document, data: string): Text {
	// 1. Let text be the result of creating a node that implements Text, given document.
	// 2. Set text’s data to data.
	const context = getContext(document);
	const text = new context.Text(data);
	text.ownerDocument = document;

	// 3. Return text.
	return text;
}

// 3.12. Interface CDATASection

/**
 * To create a CDATA section node given document (a document) and data (a string):
 *
 * @param document - The node document for the new CDATA section
 * @param data     - The data for the new CDATA section
 *
 * @returns The new CDATA section
 */
export function createCDATASectionNode(document: Document, data: string): CDATASection {
	// 1. Let node be the result of creating a node that implements CDATASection, given document.
	// 2. Set node’s data to data.
	const context = getContext(document);
	const node = new context.CDATASection(data);
	node.ownerDocument = document;

	// 3. Return node.
	return node;
}

// 3.13. Interface ProcessingInstruction

/**
 * To create a processing instruction node given document (a document), target (a string), and data
 * (a string):
 *
 * @param document - The node document for the new processing instruction
 * @param target   - The target for the new processing instruction
 * @param data     - The data for the new processing instruction
 *
 * @returns The new processing instruction
 */
export function createProcessingInstructionNode(
	document: Document,
	target: string,
	data: string
): ProcessingInstruction {
	// 1. Let pi be the result of creating a node that implements ProcessingInstruction, given
	// document.
	// 2. Initialize pi with target and data.
	// (the constructor initializes pi)
	const context = getContext(document);
	const pi = new context.ProcessingInstruction(target, data);
	pi.ownerDocument = document;

	// 3. Return pi.
	return pi;
}

// 3.14. Interface Comment

/**
 * To create a comment node given document (a document) and data (a string):
 *
 * @param document - The node document for the new comment
 * @param data     - The data for the new comment
 *
 * @returns The new comment
 */
export function createCommentNode(document: Document, data: string): Comment {
	// 1. Let comment be the result of creating a node that implements Comment, given document.
	// 2. Set comment’s data to data.
	const context = getContext(document);
	const comment = new context.Comment(data);
	comment.ownerDocument = document;

	// 3. Return comment.
	return comment;
}
