import { codepoint, codepoints, complete, or, preceded } from 'prsc';

import Element from '../Element';
import { throwInvalidCharacterError, throwNamespaceError } from './errorHelpers';

// 1.5. Name validation

export const HTML_NAMESPACE = 'http://www.w3.org/1999/xhtml';
export const XML_NAMESPACE = 'http://www.w3.org/XML/1998/namespace';
export const XMLNS_NAMESPACE = 'http://www.w3.org/2000/xmlns/';

// ASCII whitespace is U+0009 TAB, U+000A LF, U+000C FF, U+000D CR, or U+0020 SPACE.
function isAsciiWhitespace(cp: number): boolean {
	return cp === 0x09 || cp === 0x0a || cp === 0x0c || cp === 0x0d || cp === 0x20;
}

// An ASCII digit is a code point in the range U+0030 (0) to U+0039 (9), inclusive.
function isAsciiDigit(cp: number): boolean {
	return 0x30 <= cp && cp <= 0x39;
}

// An ASCII upper alpha is a code point in the range U+0041 (A) to U+005A (Z), inclusive.
// An ASCII lower alpha is a code point in the range U+0061 (a) to U+007A (z), inclusive.
// An ASCII alpha is an ASCII upper alpha or ASCII lower alpha.
function isAsciiAlpha(cp: number): boolean {
	return (0x41 <= cp && cp <= 0x5a) || (0x61 <= cp && cp <= 0x7a);
}

// ASCII whitespace, U+0000 NULL, U+002F (/), or U+003E (>)
function isValidNamespacePrefixOrElementNameAfterAsciiAlphaCodePoint(cp: number): boolean {
	return !isAsciiWhitespace(cp) && cp !== 0x00 && cp !== 0x2f && cp !== 0x3e;
}
const NamespacePrefix = complete(
	codepoints(isValidNamespacePrefixOrElementNameAfterAsciiAlphaCodePoint, [
		'valid namespace prefix',
	])
);

/**
 * A string is a valid namespace prefix if its length is at least 1 and it does not contain ASCII
 * whitespace, U+0000 NULL, U+002F (/), or U+003E (>).
 *
 * @param prefix - The string to check
 *
 * @returns Whether prefix is a valid namespace prefix
 */
export function isValidNamespacePrefix(prefix: string): boolean {
	return NamespacePrefix(prefix, 0).success;
}

// ASCII whitespace, U+0000 NULL, U+002F (/), U+003D (=), or U+003E (>)
function isValidAttributeLocalNameCodePoint(cp: number): boolean {
	return isValidNamespacePrefixOrElementNameAfterAsciiAlphaCodePoint(cp) && cp !== 0x3d;
}
const AttributeLocalName = complete(
	codepoints(isValidAttributeLocalNameCodePoint, ['valid attribute local name'])
);

/**
 * A string is a valid attribute local name if its length is at least 1 and it does not contain
 * ASCII whitespace, U+0000 NULL, U+002F (/), U+003D (=), or U+003E (>).
 *
 * @param localName - The string to check
 *
 * @returns Whether localName is a valid attribute local name
 */
export function isValidAttributeLocalName(localName: string): boolean {
	return AttributeLocalName(localName, 0).success;
}

// U+003A (:), U+005F (_), or in the range U+0080 to U+10FFFF, inclusive
function isValidElementLocalNameStartCodePoint(cp: number): boolean {
	return cp === 0x3a || cp === 0x5f || (0x80 <= cp && cp <= 0x10ffff);
}

// ASCII alphas, ASCII digits, U+002D (-), U+002E (.), U+003A (:), U+005F (_), or in the range
// U+0080 to U+10FFFF, inclusive
function isValidElementLocalNameSubsequentCodePoint(cp: number): boolean {
	return (
		isAsciiAlpha(cp) ||
		isAsciiDigit(cp) ||
		cp === 0x2d ||
		cp === 0x2e ||
		isValidElementLocalNameStartCodePoint(cp)
	);
}

const ElementLocalName = complete(
	or([
		// Step 2: an ASCII alpha, followed by anything except ASCII whitespace, U+0000 NULL,
		// U+002F (/), or U+003E (>)
		preceded(
			codepoint(isAsciiAlpha, ['ASCII alpha']),
			codepoints(isValidNamespacePrefixOrElementNameAfterAsciiAlphaCodePoint)
		),
		// Steps 3 and 4
		// (isValidElementLocalNameStartCodePoint excludes isAsciiAlpha, so this
		// branch never matches anything rejected by the first after an alpha)
		preceded(
			codepoint(isValidElementLocalNameStartCodePoint, ['valid element local name start']),
			codepoints(isValidElementLocalNameSubsequentCodePoint)
		),
	])
);

/**
 * A string name is a valid element local name if the following steps return true:
 *
 * @param name - The string to check
 *
 * @returns Whether name is a valid element local name
 */
export function isValidElementLocalName(name: string): boolean {
	// 1. If name’s length is 0, then return false.
	// 2. If name’s 0th code point is an ASCII alpha, then:
	// 2.1. If name contains ASCII whitespace, U+0000 NULL, U+002F (/), or U+003E (>), then
	// return false.
	// 2.2. Return true.
	// 3. If name’s 0th code point is not U+003A (:), U+005F (_), or in the range U+0080 to
	// U+10FFFF, inclusive, then return false.
	// 4. If name’s subsequent code points, if any, are not ASCII alphas, ASCII digits, U+002D (-),
	// U+002E (.), U+003A (:), U+005F (_), or in the range U+0080 to U+10FFFF, inclusive, then
	// return false.
	// 5. Return true.
	// (implemented by the ElementLocalName parser above)
	return ElementLocalName(name, 0).success;
}

// ASCII whitespace, U+0000 NULL, or U+003E (>)
function isValidDoctypeNameCodePoint(cp: number): boolean {
	return !isAsciiWhitespace(cp) && cp !== 0x00 && cp !== 0x3e;
}
const DoctypeName = complete(codepoints(isValidDoctypeNameCodePoint));

/**
 * A string is a valid doctype name if it does not contain ASCII whitespace, U+0000 NULL, or
 * U+003E (>).
 *
 * Note: The empty string is a valid doctype name.
 *
 * @param name - The string to check
 *
 * @returns Whether name is a valid doctype name
 */
export function isValidDoctypeName(name: string): boolean {
	return DoctypeName(name, 0).success;
}

/**
 * To validate and extract a namespace and qualifiedName, given a context:
 *
 * @param namespace     - Namespace for the qualified name
 * @param qualifiedName - Qualified name to validate and extract the components of
 * @param context       - Whether the name is used for an element or for an attribute
 *
 * @returns Namespace, prefix and localName
 */
export function validateAndExtract(
	namespace: string | null,
	qualifiedName: string,
	context: 'element' | 'attribute'
): { namespace: string | null; prefix: string | null; localName: string } {
	// 1. If namespace is the empty string, then set it to null.
	if (namespace === '') {
		namespace = null;
	}

	// 2. Let prefix be null.
	let prefix: string | null = null;

	// 3. Let localName be qualifiedName.
	let localName = qualifiedName;

	// 4. If qualifiedName contains a U+003A (:):
	const index = qualifiedName.indexOf(':');
	if (index >= 0) {
		// 4.1. Let splitResult be the result of running strictly split given qualifiedName and
		// U+003A (:).
		// 4.2. Set prefix to splitResult[0].
		prefix = qualifiedName.substring(0, index);
		// 4.3. Set localName to splitResult[1].
		// (strictly split would discard anything after a second colon, this was fixed in a later
		// version of the standard to set localName to the part after the first colon instead)
		localName = qualifiedName.substring(index + 1);
	}

	// 5. If prefix is not a valid namespace prefix, then throw an InvalidCharacterError.
	// (a later version of the standard only performs this check if prefix is non-null)
	if (prefix !== null && !isValidNamespacePrefix(prefix)) {
		throwInvalidCharacterError('The prefix is not a valid namespace prefix');
	}

	// 6. If context is "attribute" and localName is not a valid attribute local name, then throw
	// an InvalidCharacterError.
	if (context === 'attribute' && !isValidAttributeLocalName(localName)) {
		throwInvalidCharacterError('The local name is not a valid attribute local name');
	}

	// 7. If context is "element" and localName is not a valid element local name, then throw an
	// InvalidCharacterError.
	if (context === 'element' && !isValidElementLocalName(localName)) {
		throwInvalidCharacterError('The local name is not a valid element local name');
	}

	// 8. If prefix is non-null and namespace is null, then throw a NamespaceError.
	if (prefix !== null && namespace === null) {
		throwNamespaceError('Qualified name with prefix can not have a null namespace');
	}

	// 9. If prefix is "xml" and namespace is not the XML namespace, then throw a NamespaceError.
	if (prefix === 'xml' && namespace !== XML_NAMESPACE) {
		throwNamespaceError('xml prefix can only be used for the XML namespace');
	}

	// 10. If either qualifiedName or prefix is "xmlns" and namespace is not the XMLNS namespace,
	// then throw a NamespaceError.
	if ((qualifiedName === 'xmlns' || prefix === 'xmlns') && namespace !== XMLNS_NAMESPACE) {
		throwNamespaceError('xmlns prefix or qualifiedName must use the XMLNS namespace');
	}

	// 11. If namespace is the XMLNS namespace and neither qualifiedName nor prefix is "xmlns",
	// then throw a NamespaceError.
	if (namespace === XMLNS_NAMESPACE && qualifiedName !== 'xmlns' && prefix !== 'xmlns') {
		throwNamespaceError('xmlns prefix or qualifiedName must be used for the XMLNS namespace');
	}

	// 12. Return (namespace, prefix, localName).
	return { namespace, prefix, localName };
}

/**
 * To locate a namespace prefix for an element using namespace, run these steps:
 *
 * @param element    - The element at which to start the lookup
 * @param namespace  - Namespace for which to look up the prefix
 *
 * @returns The prefix, or null if there isn't one
 */
export function locateNamespacePrefix(element: Element, namespace: string | null): string | null {
	// 1. If element’s namespace is namespace and its namespace prefix is non-null, then return its
	// namespace prefix.
	if (element.namespaceURI === namespace && element.prefix !== null) {
		return element.prefix;
	}

	// 2. If element has an attribute whose namespace prefix is "xmlns" and value is namespace, then
	// return element’s first such attribute’s local name.
	const attr = Array.from(element.attributes).find(
		(attr) => attr.prefix === 'xmlns' && attr.value === namespace
	);
	if (attr) {
		return attr.localName;
	}

	// 3. If element’s parent element is non-null, then return the result of running locate a
	// namespace prefix on that element using namespace.
	if (element.parentElement !== null) {
		return locateNamespacePrefix(element.parentElement, namespace);
	}

	// 4. Return null.
	return null;
}
