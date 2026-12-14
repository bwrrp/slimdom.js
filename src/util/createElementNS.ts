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
	// 1. Let namespace, prefix, and localName be the result of passing namespace and qualifiedName
	// to validate and extract.
	const {
		namespace: validatedNamespace,
		prefix,
		localName,
	} = validateAndExtract(namespace, qualifiedName);

	// 2. Let is be null.
	// 3. If options is a dictionary and options["is"] exists, then set is to it.
	// (custom elements not implemented)

	// 4. Return the result of creating an element given document, localName, namespace, prefix,
	// is, and true.
	return createElement(document, localName, validatedNamespace, prefix);
}
