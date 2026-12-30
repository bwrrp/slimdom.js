import Document from '../Document';
import { createElement } from '../Element';
import { expectArity } from '../util/errorHelpers';
import { appendNode } from '../util/mutationAlgorithms';
import { parseXmlDocument } from './parsingAlgorithms';

const SUPPORTED_TYPES = [
	'text/html',
	'text/xml',
	'application/xml',
	'application/xhtml+xml',
	'image/svg+xml',
];

/**
 * HTML Standard: The DOMParser interface
 *
 * The DOMParser interface allows authors to create new Document objects by parsing strings, as
 * either HTML or XML.
 *
 * @public
 */
export default class DOMParser {
	/**
	 * Constructs a new DOMParser object.
	 */
	public constructor() {
		// The new DOMParser() constructor steps are to do nothing.
	}

	/**
	 * Parses string using either the HTML or XML parser, according to type, and returns the
	 * resulting Document. type can be "text/html" (which will invoke the HTML parser), or any of
	 * "text/xml", "application/xml", "application/xhtml+xml", or "image/svg+xml" (which will
	 * invoke the XML parser).
	 *
	 * For the XML parser, if string cannot be parsed, then the returned Document will contain
	 * elements describing the resulting error.
	 *
	 * Values other than the above for type will cause a TypeError exception to be thrown.
	 *
	 * Note: This implementation does not support HTML parsing.
	 *
	 * @param str  - The string to parse
	 * @param type - The mime type to parse the string as
	 *
	 * @returns  Either the document resulting from successfully parsing str, or a document
	 *           describing the error.
	 */
	public parseFromString(str: string, type: string): Document {
		expectArity(arguments, 2);
		str = String(str);
		type = String(type);

		// (conversion of type to the DOMParserSupportedType enum)
		if (!SUPPORTED_TYPES.includes(type)) {
			throw new TypeError(
				`The type "${type}" is not a valid value in the DOMParserSupportedType enumeration.`
			);
		}

		// 1. Let compliantString be the result of invoking the get trusted type compliant string
		// algorithm with TrustedHTML, this's relevant global object, string, "DOMParser
		// parseFromString", and "script".
		// (trusted types not implemented)

		// 2. Let relevantDocument be this's relevant global object's associated Document.
		// (relevant global object not implemented)

		// 3. Let document be a new Document, whose content type is type, origin is
		// relevantDocument's origin, and URL is relevantDocument's URL.
		// NOTE: The document's encoding will be left as its default, of UTF-8. In particular, any
		// XML declarations or meta elements found while parsing compliantString will have no
		// effect.
		// (content type, origin and URL not implemented)
		// (for simplicity, the document is constructed during parsing and the error document, if
		// XML parsing fails, is constructed separately below)
		let document: Document;

		// 4. Switch on type:
		switch (type) {
			case 'text/html':
				// 4.1. Parse HTML from a string given document and compliantString.
				// NOTE: Since document does not have a browsing context, scripting is disabled.
				// (HTML parsing not implemented)
				throw new Error('HTML parsing is not implemented');

			default:
				// Otherwise
				try {
					// 4.1. Create an XML parser parser, associated with document, and with XML
					// scripting support disabled.
					// 4.2. Parse compliantString using parser.
					document = parseXmlDocument(str);
				} catch (error: unknown) {
					// 4.3. If the previous step resulted in an XML well-formedness or XML namespace
					// well-formedness error:
					// 4.3.1. Assert: document has no child nodes.
					document = new Document();

					// 4.3.2. Let root be the result of creating an element given document,
					// "parsererror", and "http://www.mozilla.org/newlayout/xml/parsererror.xml".
					const root = createElement(
						document,
						'parsererror',
						'http://www.mozilla.org/newlayout/xml/parsererror.xml'
					);

					// 4.3.3. Optionally, add attributes or children to root to describe the
					// nature of the parsing error.
					appendNode(document.createTextNode(`${error}`), root);

					// 4.3.4. Append root to document.
					appendNode(root, document);
				}
		}

		// 5. Return document.
		return document;
	}
}
