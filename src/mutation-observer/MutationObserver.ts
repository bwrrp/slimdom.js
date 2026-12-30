import MutationRecord from './MutationRecord';
import NotifySet from './NotifyList';
import RegisteredObserver from './RegisteredObserver';
import { removeTransientRegisteredObservers } from './RegisteredObservers';
import Node from '../Node';
import { WeakRef } from '../context/WeakRef';
import { expectArity } from '../util/errorHelpers';
import { asObject, asOptionalBoolean } from '../util/typeHelpers';

/**
 * @public
 */
export interface MutationObserverInit {
	/**
	 * Whether to observe childList mutations.
	 */
	childList?: boolean;

	/**
	 * Whether to observe attribute mutations.
	 */
	attributes?: boolean;

	/**
	 * Whether to observe character data mutations.
	 */
	characterData?: boolean;

	/**
	 * Whether to observe mutations on any descendant in addition to those on the target.
	 */
	subtree?: boolean;

	/**
	 * Whether to record the previous value of attributes.
	 */
	attributeOldValue?: boolean;

	/**
	 * Whether to record the previous value of character data nodes.
	 */
	characterDataOldValue?: boolean;
}

export type MutationCallback = (records: MutationRecord[], observer: MutationObserver) => void;

/**
 * The mutation observer counter of the agent, shared by all MutationObserver objects.
 */
let mutationObserverCounter = 0;

/**
 * 3.3.1. Interface MutationObserver
 *
 * A MutationObserver object can be used to observe mutations to the tree of nodes.
 *
 * @public
 */
export default class MutationObserver {
	/**
	 * The function that will be called when control returns to the event loop, if there are any
	 * queued records. The function is passed the MutationRecords and the observer instance that
	 * collected them.
	 */
	public _callback: MutationCallback;

	/**
	 * The node list (a list of weak references to nodes) on which this observer is a
	 * RegisteredObserver's observer.
	 */
	public _nodes: WeakRef<Node>[] = [];

	/**
	 * The list of MutationRecord objects collected so far.
	 */
	public _recordQueue: MutationRecord[] = [];

	/**
	 * The transient node set (a set of weak references to nodes).
	 *
	 * Instead of the nodes, this tracks the transient registered observers created for this
	 * observer, to simplify their removal. As these are removed the next time mutation observers are
	 * notified, the nodes are only referenced until then.
	 */
	public _transients: RegisteredObserver[] = [];

	/**
	 * The creation index, which determines the order in which observers are notified.
	 */
	public _creationIndex: number;

	/**
	 * Constructs a MutationObserver object and sets its callback to callback. The callback is
	 * invoked with a list of MutationRecord objects as first argument and the constructed
	 * MutationObserver object as second argument. It is invoked after nodes registered with the
	 * observe() method, are mutated.
	 *
	 * @param callback - Function called after mutations have been observed.
	 */
	constructor(callback: MutationCallback) {
		expectArity(arguments, 1);
		callback = asObject(callback, Function);

		// The new MutationObserver(callback) constructor steps are:
		// 1. Set this's callback to callback.
		this._callback = callback;

		// 2. Set this's creation index to this's relevant agent's mutation observer counter.
		this._creationIndex = mutationObserverCounter;

		// 3. Increase this's relevant agent's mutation observer counter by 1.
		mutationObserverCounter += 1;
	}

	/**
	 * Instructs the user agent to observe a given target (a node) and report any mutations based on
	 * the criteria given by options (an object).
	 *
	 * NOTE: Adding an observer to an element is just like addEventListener, if you observe the
	 * element multiple times it does not make a difference. Meaning if you observe element twice,
	 * the observe callback does not fire twice, nor will you have to run disconnect() twice. In
	 * other words, once an element is observed, observing it again with the same will do nothing.
	 * However if the callback object is different it will of course add another observer to it.
	 *
	 * @param target  - Node (or root of subtree) to observe
	 * @param options - Determines which types of mutations to observe
	 */
	observe(target: Node, options: MutationObserverInit) {
		expectArity(arguments, 2);
		target = asObject(target, Node);

		// Convert options to a MutationObserverInit dictionary, converting its members in
		// lexicographical order and applying defaults from IDL. This creates a new object, so the
		// steps below do not modify the object passed by the caller. (attributeFilter not yet
		// implemented)
		options = {
			attributeOldValue: asOptionalBoolean(options.attributeOldValue),
			attributes: asOptionalBoolean(options.attributes),
			characterData: asOptionalBoolean(options.characterData),
			characterDataOldValue: asOptionalBoolean(options.characterDataOldValue),
			childList: Boolean(options.childList),
			subtree: Boolean(options.subtree),
		};

		// 1. If either options["attributeOldValue"] or options["attributeFilter"] exists, and
		// options["attributes"] does not exist, then set options["attributes"] to true.
		if (options.attributeOldValue !== undefined && options.attributes === undefined) {
			options.attributes = true;
		}

		// 2. If options["characterDataOldValue"] exists and options["characterData"] does not
		// exist, then set options["characterData"] to true.
		if (options.characterDataOldValue !== undefined && options.characterData === undefined) {
			options.characterData = true;
		}
		// 3. If none of options["childList"], options["attributes"], and options["characterData"]
		// is true, then throw a TypeError.
		if (!(options.childList || options.attributes || options.characterData)) {
			throw new TypeError(
				'The options object must set at least one of "attributes", "characterData", or ' +
					'"childList" to true.'
			);
		}

		// 4. If options["attributeOldValue"] is true and options["attributes"] is false, then throw
		// a TypeError.
		if (options.attributeOldValue && !options.attributes) {
			throw new TypeError(
				'The options object may only set "attributeOldValue" to true when "attributes" ' +
					'is true or not present.'
			);
		}

		// 5. If options["attributeFilter"] exists and options["attributes"] is false, then throw a
		// TypeError. (attributeFilter not yet implemented)

		// 6. If options["characterDataOldValue"] is true and options["characterData"] is false,
		// then throw a TypeError.
		if (options.characterDataOldValue && !options.characterData) {
			throw new TypeError(
				'The options object may only set "characterDataOldValue" to true when ' +
					'"characterData" is true or not present.'
			);
		}

		// 7. Let registered be the registered observer in target's registered observer list that
		// is not a transient registered observer and whose observer is this, if any; otherwise
		// null.
		// 8. If registered is non-null:
		// 8.1. For each node of this's transient node set: remove all transient registered
		// observers whose source is registered from node's registered observer list.
		// 8.2. Set registered's options to options.
		// 9. Otherwise:
		// 9.1. Append a new registered observer whose observer is this and options is options to
		// target's registered observer list.
		// 9.2. Append a weak reference to target to this's node list.
		target._registeredObservers.register(this, options);
	}

	/**
	 * Stops the MutationObserver instance from receiving notifications of DOM mutations. Until the
	 * observe() method is used again, observer's callback will not be invoked.
	 */
	disconnect() {
		// 1. For each node of this’s node list: remove any registered observer from node’s
		// registered observer list for which this is the observer.
		this._nodes.forEach((ref) => ref.deref()?._registeredObservers.removeForObserver(this));

		// 2. Remove transient registered observers for this.
		removeTransientRegisteredObservers(this);

		// 3. Empty this's node list.
		this._nodes.length = 0;

		// 4. Empty this’s record queue.
		this._recordQueue.length = 0;
	}

	/**
	 * Empties the MutationObserver instance's record queue and returns what was in there.
	 *
	 * @returns An Array of MutationRecord objects that were recorded.
	 */
	takeRecords(): MutationRecord[] {
		// 1. Let records be a clone of this's record queue.
		const records = this._recordQueue.concat();
		// 2. Empty this's record queue
		this._recordQueue.length = 0;
		// 3. Return records
		return records;
	}
}
