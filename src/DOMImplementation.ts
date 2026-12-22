import Document from './Document';
import DocumentType from './DocumentType';
import { createElement } from './Element';
import XMLDocument from './XMLDocument';
import { getContext } from './context/Context';
import createElementNS from './util/createElementNS';
import { createDoctype, createTextNode } from './util/createNode';
import { appendNode } from './util/mutationAlgorithms';
import { expectArity, throwInvalidCharacterError } from './util/errorHelpers';
import { HTML_NAMESPACE, isValidDoctypeName } from './util/namespaceHelpers';
import { asNullableObject, asNullableString, legacyNullToEmptyString } from './util/typeHelpers';

/**
 * @public
 */
export default class DOMImplementation {
	private _document: Document;

	/**
	 * (non-standard) Use Document#implementation to access instances of this class
	 *
	 * @param document - The document to associate with this instance
	 */
	constructor(document: Document) {
		this._document = document;
	}

	/**
	 * Returns a doctype, with the given name, publicId, and systemId.
	 *
	 * @param name     - Name for the doctype
	 * @param publicId - Public ID for the doctype
	 * @param systemId - System ID for the doctype
	 *
	 * @returns The new doctype node
	 */
	createDocumentType(name: string, publicId: string, systemId: string): DocumentType {
		expectArity(arguments, 3);
		name = String(name);
		publicId = String(publicId);
		systemId = String(systemId);

		// 1. If name is not a valid doctype name, then throw an InvalidCharacterError.
		if (!isValidDoctypeName(name)) {
			throwInvalidCharacterError('The name is not a valid doctype name');
		}

		// 2. Return the result of creating a doctype given the associated document of this, name,
		// publicId, and systemId.
		return createDoctype(this._document, name, publicId, systemId);
	}

	/**
	 * Returns an XMLDocument, with a document element whose local name is qualifiedName and whose
	 * namespace is namespace (unless qualifiedName is the empty string), and with doctype, if it is
	 * given, as its doctype.
	 *
	 * @param namespace     - The namespace for the root element
	 * @param qualifiedName - The qualified name for the root element, or empty string to not create
	 *                        a root element
	 * @param doctype       - The doctype for the new document, or null to not add a doctype
	 *
	 * @returns The new XMLDocument
	 */
	createDocument(
		namespace: string | null,
		qualifiedName: string | null,
		doctype: DocumentType | null = null
	): XMLDocument {
		expectArity(arguments, 2);
		namespace = asNullableString(namespace);
		// [LegacyNullToEmptyString] for qualifiedName
		qualifiedName = legacyNullToEmptyString(qualifiedName);
		doctype = asNullableObject(doctype, DocumentType);

		// 1. Let document be the result of creating a document that implements XMLDocument, given
		// this’s relevant realm.
		// (the context of this’s associated document takes the role of its relevant realm)
		const context = getContext(this._document);
		const document = new context.XMLDocument();

		// 2. Let element be null.
		let element = null;

		// 3. If qualifiedName is not the empty string, then set element to the result of running
		// the internal createElementNS steps, given document, namespace, qualifiedName, and an
		// empty dictionary.
		if (qualifiedName !== '') {
			element = createElementNS(document, namespace, qualifiedName);
		}

		// 4. If doctype is non-null, append doctype to document.
		if (doctype) {
			document.appendChild(doctype);
		}

		// 5. If element is non-null, append element to document.
		if (element) {
			document.appendChild(element);
		}

		// 6. document’s origin is this’s associated document’s origin.
		// (origin not implemented)

		// 7. document’s content type is determined by namespace:
		// HTML namespace: application/xhtml+xml
		// SVG namespace: image/svg+xml
		// Any other namespace: application/xml
		// (content type not implemented)

		// 8. Return document.
		return document;
	}

	/**
	 * Returns a HTML document with a basic tree already constructed.
	 *
	 * @param title - Optional title for the new HTML document
	 *
	 * @returns The new document
	 */
	createHTMLDocument(title?: string | null): Document {
		title = asNullableString(title);

		// 1. Let doc be the result of creating a document that implements Document, given this’s
		// relevant realm.
		// (the context of this’s associated document takes the role of its relevant realm)
		const context = getContext(this._document);
		const doc = new context.Document();

		// 2. Set doc’s type to "html" and content type to "text/html".
		// (type and content type not implemented)

		// 3. Let doctype be the result of creating a doctype given doc and "html".
		const doctype = createDoctype(doc, 'html');

		// 4. Append doctype to doc.
		appendNode(doctype, doc);

		// 5. Append the result of creating an element given doc, "html", and the HTML namespace,
		// to doc.
		const htmlElement = createElement(doc, 'html', HTML_NAMESPACE);
		appendNode(htmlElement, doc);

		// 6. Append the result of creating an element given doc, "head", and the HTML namespace,
		// to the html element created earlier.
		const headElement = createElement(doc, 'head', HTML_NAMESPACE);
		appendNode(headElement, htmlElement);

		// 7. If title is given:
		if (title !== null) {
			// 7.1. Append the result of creating an element given doc, "title", and the HTML
			// namespace, to the head element created earlier.
			const titleElement = createElement(doc, 'title', HTML_NAMESPACE);
			appendNode(titleElement, headElement);

			// 7.2. Let text be the result of creating a text node given doc and title (which could
			// be the empty string).
			const text = createTextNode(doc, title);

			// 7.3. Append text to the title element created earlier.
			appendNode(text, titleElement);
		}

		// 8. Append the result of creating an element given doc, "body", and the HTML namespace,
		// to the html element created earlier.
		appendNode(createElement(doc, 'body', HTML_NAMESPACE), htmlElement);

		// 9. doc’s origin is this’s associated document’s origin.
		// (origin not implemented)

		// 10. Return doc.
		return doc;
	}
}
