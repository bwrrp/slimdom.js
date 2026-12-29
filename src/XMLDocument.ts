import Document from './Document';
import { getContext } from './context/Context';

/**
 * @public
 */
export default class XMLDocument extends Document {
	/**
	 * (non-standard) Creates a copy of this, not including its children.
	 *
	 * @param document - The node document to associate with the copy
	 *
	 * @returns A shallow copy of this
	 */
	public _copy(document: Document): XMLDocument {
		// 1. Set copy’s encoding, content type, URL, origin, type, mode, and allow declarative
		// shadow roots, to those of node.
		// 2. Set copy’s base URL override to the result of running node’s get the base URL.
		// 3. If node’s custom element registry’s is scoped is true, then set copy’s custom element
		// registry to node’s custom element registry.
		// (properties not implemented)

		const context = getContext(document);
		return new context.XMLDocument();
	}
}
