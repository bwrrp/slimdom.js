import Document from '../Document';
import { createElement, default as Element } from '../Element';
import { validateAndExtract } from './namespaceHelpers';

// 3.5. Interface Document

/**
 * The internal createElementNS steps, given document, namespace, qualifiedName, and options, are as
 * follows:
 *
 * @param document      - The node document for the new element
 * @param namespace     - The namespace for the new element
 * @param qualifiedName - The qualified name for the new element
 *
 * @returns The new element
 */
export default function createElementNS(
	document: Document,
	namespace: string | null,
	qualifiedName: string
): Element {
	// 1. Let (namespace, prefix, localName) be the result of validating and extracting namespace
	// and qualifiedName given "element".
	const {
		namespace: validatedNamespace,
		prefix,
		localName,
	} = validateAndExtract(namespace, qualifiedName, 'element');

	// 2. Let registry and is be the result of flattening element creation options given options
	// and this.
	// (custom elements not implemented)

	// 3. Return the result of creating an element given document, localName, namespace, prefix,
	// is, true, and registry.
	return createElement(document, localName, validatedNamespace, prefix);
}
