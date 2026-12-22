import CharacterData from './CharacterData';
import Document from './Document';
import { getContext } from './context/Context';
import { isValidXmlName } from './dom-parsing/parsingAlgorithms';
import { expectArity, throwInvalidCharacterError } from './util/errorHelpers';
import { NodeType } from './util/NodeType';

/**
 * To initialize pi (a ProcessingInstruction node), given target and data:
 *
 * @param pi     - The processing instruction to initialize
 * @param target - The target of the processing instruction
 * @param data   - The data of the processing instruction
 */
function initializeProcessingInstruction(
	pi: ProcessingInstruction,
	target: string,
	data: string
): void {
	// 1. If target does not match the Name production, then throw an InvalidCharacterError.
	if (!isValidXmlName(target)) {
		throwInvalidCharacterError('The target is not a valid Name');
	}

	// 2. If data contains the string "?>", then throw an InvalidCharacterError.
	if (data.indexOf('?>') >= 0) {
		throwInvalidCharacterError('Data must not contain the string "?>"');
	}

	// 3. Set pi’s target to target.
	pi.target = target;

	// 4. Set pi’s data to data.
	// (already handled by the base class constructor)

	// 5. Update attributes from data given pi.
	// (processing instruction attributes not implemented)
}

/**
 * 3.13. Interface ProcessingInstruction
 *
 * @public
 */
export default class ProcessingInstruction extends CharacterData {
	// Node

	public get nodeType(): number {
		return NodeType.PROCESSING_INSTRUCTION_NODE;
	}

	public get nodeName(): string {
		return this.target;
	}

	// ProcessingInstruction

	public target!: string;

	/**
	 * Returns a new ProcessingInstruction node whose target is target, data is data, and node
	 * document is current global object’s associated Document.
	 *
	 * @param target - The target of the processing instruction
	 * @param data   - The data of the processing instruction
	 */
	constructor(target: string, data: string = '') {
		super(data);
		expectArity(arguments, 1);
		target = String(target);
		data = String(data);

		// 1. Set this’s node document to current global object’s associated Document.
		const context = getContext(this);
		this.ownerDocument = context.document;

		// 2. Initialize this with target and data.
		initializeProcessingInstruction(this, target, data);
	}

	/**
	 * (non-standard) Creates a copy of this, not including its children.
	 *
	 * @param document - The node document to associate with the copy
	 *
	 * @returns A shallow copy of this
	 */
	public _copy(document: Document): ProcessingInstruction {
		// Set copy to the result of creating a node that implements the same interfaces as node,
		// given document.
		// 1. Set copy’s target and data to those of node.
		// (data is set directly, as it may contain "?>" if it was changed after initialization)
		const context = getContext(document);
		const copy = new context.ProcessingInstruction(this.target);
		copy._data = this._data;
		copy.ownerDocument = document;

		// 2. Update attributes from data given copy.
		// (processing instruction attributes not implemented)

		return copy;
	}
}
