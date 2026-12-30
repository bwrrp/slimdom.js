import {
	CompleteChars,
	CompleteName,
	CompletePubidChars,
	CompleteQName,
	CompleteWhitespace,
} from './grammar';

/**
 * Returns true if all characters in value match the Char production.
 *
 * @param value - The string to check
 *
 * @returns true if all characters in value match Char, otherwise false
 */
export function matchesCharProduction(value: string): boolean {
	return CompleteChars(value, 0).success;
}

/**
 * Returns true if name matches the Name production from XML 1.0 (fifth edition).
 *
 * The DOM standard uses more lenient rules when validating names passed to methods such as
 * createElement and setAttribute. Use this function to also check that a name is valid in XML.
 *
 * @public
 *
 * @param name - The name to check
 *
 * @returns true if name matches Name, otherwise false
 */
export function isValidXmlName(name: string): boolean {
	return CompleteName(name, 0).success;
}

/**
 * Returns true if name matches the QName production from Namespaces in XML 1.0.
 *
 * The DOM standard uses more lenient rules when validating names passed to methods such as
 * createElementNS and setAttributeNS. Use this function to also check that a qualified name is
 * valid in namespace-aware XML.
 *
 * @public
 *
 * @param name - The name to check
 *
 * @returns true if name matches QName, otherwise false
 */
export function isValidXmlQName(name: string): boolean {
	return CompleteQName(name, 0).success;
}

/**
 * Returns true if all characters in value match the PubidChar production.
 *
 * @param value - The string to check
 *
 * @returns true if all characters in value match PubidChar, otherwise false
 */
export function matchesPubidCharProduction(value: string): boolean {
	return CompletePubidChars(value, 0).success;
}

/**
 * Returns true if all characters in value match the S production.
 *
 * @param value - The string to check
 *
 * @returns true if all characters in value match S, otherwise false
 */
export function isWhitespace(value: string): boolean {
	return CompleteWhitespace(value, 0).success;
}
