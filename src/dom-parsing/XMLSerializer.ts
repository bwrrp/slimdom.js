import Node from '../Node';
import { asObject } from '../util/typeHelpers';
import { produceXmlSerialization } from './serializationAlgorithms';

/**
 * HTML Standard: The XMLSerializer interface
 *
 * @public
 */
export default class XMLSerializer {
	/**
	 * Constructs a new XMLSerializer object.
	 */
	public constructor() {
		// The new XMLSerializer() constructor steps are to do nothing.
	}

	/**
	 * Returns the result of serializing root to XML.
	 *
	 * Throws an "InvalidStateError" DOMException if root cannot be serialized to XML.
	 *
	 * @param root - The node to serialize
	 *
	 * @returns The XML resulting from serialization
	 */
	public serializeToString(root: Node): string {
		// (root is converted to a Node, which throws a TypeError if it is not one)
		root = asObject(root, Node);

		// 1. Return the XML serialization of root given false.
		const result: string[] = [];
		produceXmlSerialization(root, false, result);
		return result.join('');
	}
}

/**
 * Serializes root into a string using an XML serialization. Throws if the result would not be
 * well-formed XML.
 *
 * Non-standard: the HTML Standard does not provide a way to serialize arbitrary nodes while
 * enforcing well-formedness.
 *
 * @public
 *
 * @param root - The node to serialize
 *
 * @returns The XML resulting from serialization
 */
export function serializeToWellFormedString(root: Node): string {
	root = asObject(root, Node);

	// Return the XML serialization of root given true.
	const result: string[] = [];
	produceXmlSerialization(root, true, result);
	return result.join('');
}
