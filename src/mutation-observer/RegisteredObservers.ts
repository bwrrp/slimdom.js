import { MutationObserverInit, default as MutationObserver } from './MutationObserver';
import { MutationRecordInit } from './MutationRecord';
import RegisteredObserver from './RegisteredObserver';
import { Context } from '../context/Context';
import Node from '../Node';
import { createWeakRef } from '../context/WeakRef';

/**
 * Each node has an associated list of registered observers.
 */
export default class RegisteredObservers {
	/**
	 * The node for which this RegisteredObservers lists registered MutationObserver objects.
	 */
	private _node: Node;

	private _registeredObservers: RegisteredObserver[] = [];

	/**
	 * @param node - Node for which this instance holds RegisteredObserver instances.
	 */
	constructor(node: Node) {
		this._node = node;
	}

	/**
	 * Registers a given MutationObserver with the given options.
	 *
	 * @param observer - Observer to create a registration for
	 * @param options  - Options for the registration
	 */
	public register(observer: MutationObserver, options: MutationObserverInit) {
		// (continuing from MutationObserver#observe)
		// 7. Let registered be the registered observer in target's registered observer list that
		// is not a transient registered observer and whose observer is this, if any; otherwise
		// null.
		// Note: If target was in a subtree that this observes and was removed or moved, target's
		// registered observer list can also contain transient registered observers whose observer
		// is this. These are ignored, as they are removed the next time mutation observers are
		// notified.
		const registered = this._registeredObservers.find(
			(registered) => registered.source === null && registered.observer === observer
		);

		// 8. If registered is non-null:
		if (registered !== undefined) {
			// 8.1. For each node of this's transient node set: remove all transient registered
			// observers whose source is registered from node's registered observer list.
			removeTransientRegisteredObserversForSource(registered);

			// 8.2. Set registered's options to options.
			registered.options = options;
		} else {
			// 9. Otherwise:
			// 9.1. Append a new registered observer whose observer is this and options is options
			// to target's registered observer list.
			this._registeredObservers.push(new RegisteredObserver(observer, this._node, options));

			// 9.2. Append a weak reference to target to this's node list.
			observer._nodes.push(createWeakRef(this._node));
		}
	}

	/**
	 * Removes the given transient registered observer, if it is still present.
	 *
	 * Transient registered observers never have a corresponding entry in the observer's node list.
	 * They are tracked in MutationObserver#_transients, but may have already been removed from this
	 * list by removeForObserver, as disconnect() removes all registered observers on the nodes in
	 * its node list before removing its transient registered observers.
	 *
	 * @param transientRegisteredObserver - The registered observer to remove
	 */
	public removeTransientRegisteredObserver(
		transientRegisteredObserver: RegisteredObserver
	): void {
		const index = this._registeredObservers.indexOf(transientRegisteredObserver);
		if (index >= 0) {
			this._registeredObservers.splice(index, 1);
		}
	}

	/**
	 * Remove any registered observer on the associated node for which observer is the observer.
	 *
	 * As this only occurs for all nodes at once, it is the caller's responsibility to remove the
	 * associated node from the observer's list of nodes.
	 *
	 * @param observer - Observer for which to remove the registration
	 */
	public removeForObserver(observer: MutationObserver): void {
		// Filter the array in-place
		let write = 0;
		for (let read = 0, l = this._registeredObservers.length; read < l; ++read) {
			const registered = this._registeredObservers[read];
			if (registered.observer === observer) {
				continue;
			}

			if (read !== write) {
				this._registeredObservers[write] = registered;
			}
			++write;
		}
		this._registeredObservers.length = write;
	}

	/**
	 * Determines interested observers for the given record.
	 *
	 * @param type                - The type of mutation record to queue
	 * @param target              - The target node
	 * @param data                - The data for the mutation record
	 * @param interestedObservers - Array of mutation observer objects to append to
	 * @param pairedStrings       - Paired strings for the mutation observer objects
	 */
	public collectInterestedObservers(
		type: string,
		target: Node,
		data: MutationRecordInit,
		interestedObservers: MutationObserver[],
		pairedStrings: (string | null | undefined)[]
	) {
		// (continuing from queueMutationRecord)
		// 3. ...and then for each registered of node's registered observer list:
		this._registeredObservers.forEach((registeredObserver) => {
			registeredObserver.collectInterestedObservers(
				type,
				target,
				data,
				interestedObservers,
				pairedStrings
			);
		});
	}

	/**
	 * Adds the transient registered observers that node gets for the registered observers of this
	 * node, as part of "add transient registered observers".
	 *
	 * @param node    - The node that was removed or moved
	 * @param context - The context of node
	 */
	public addTransientRegisteredObserversTo(node: Node, context: Context): void {
		// (continued from addTransientRegisteredObservers)
		// 1. ...and then for each registered of inclusiveAncestor's registered observer list:
		this._registeredObservers.forEach((registered) => {
			// 1.1. If registered's options["subtree"] is false, then continue.
			if (!registered.options.subtree) {
				return;
			}

			// 1.2. Let observer be registered's observer.
			const observer = registered.observer;

			// 1.3. Let source be registered's source if registered is a transient registered
			// observer; otherwise registered.
			const source = registered.source || registered;

			// 1.4. If node's registered observer list contains a transient registered observer
			// whose source is source, then continue.
			if (node._registeredObservers.hasTransientWithSource(source)) {
				return;
			}

			// 1.5. Append a new transient registered observer whose observer is observer, options
			// is source's options, and source is source to node's registered observer list.
			// 1.6. Append a weak reference to node to observer's transient node set.
			// (the RegisteredObserver constructor adds the transient registered observer to
			// observer._transients, which also tracks its node)
			node._registeredObservers._registeredObservers.push(
				new RegisteredObserver(observer, node, source.options, source)
			);

			// 1.7. Append observer to the surrounding agent's pending mutation observers.
			context._notifySet.appendPendingObserver(observer);

			// 1.8. Queue a mutation observer microtask.
			context._notifySet.queueMutationObserverMicrotask();
		});
	}

	/**
	 * Returns whether this list contains a transient registered observer whose source is source.
	 *
	 * @param source - The source to look for
	 *
	 * @returns Whether such a transient registered observer exists
	 */
	public hasTransientWithSource(source: RegisteredObserver): boolean {
		return this._registeredObservers.some((registered) => registered.source === source);
	}
}

/**
 * To add transient registered observers given node (a node) and parent (a node):
 *
 * @param node    - The node that was removed or moved
 * @param parent  - The former parent of node
 * @param context - The context of node
 */
export function addTransientRegisteredObservers(node: Node, parent: Node, context: Context): void {
	// 1. For each inclusive ancestor inclusiveAncestor of parent, and then for each registered of
	// inclusiveAncestor's registered observer list:
	for (
		let inclusiveAncestor: Node | null = parent;
		inclusiveAncestor;
		inclusiveAncestor = inclusiveAncestor.parentNode
	) {
		inclusiveAncestor._registeredObservers.addTransientRegisteredObserversTo(node, context);
	}
}

/**
 * To remove transient registered observers for observer (a MutationObserver object):
 *
 * @param observer - The mutation observer object to remove transient registered observers for
 */
export function removeTransientRegisteredObservers(observer: MutationObserver): void {
	// 1. For each node of observer's transient node set: remove all transient registered observers
	// whose observer is observer from node's registered observer list.
	observer._transients.forEach((transientRegisteredObserver) => {
		transientRegisteredObserver.node._registeredObservers.removeTransientRegisteredObserver(
			transientRegisteredObserver
		);
	});

	// 2. Empty observer's transient node set.
	observer._transients.length = 0;
}

/**
 * Removes all transient registered observer whose source is source.
 *
 * @param source - The registered observer to remove transient registered observers for
 */
export function removeTransientRegisteredObserversForSource(source: RegisteredObserver): void {
	for (let i = source.observer._transients.length - 1; i >= 0; --i) {
		const transientRegisteredObserver = source.observer._transients[i];
		if (transientRegisteredObserver.source !== source) {
			continue;
		}

		transientRegisteredObserver.node._registeredObservers.removeTransientRegisteredObserver(
			transientRegisteredObserver
		);
		source.observer._transients.splice(i, 1);
	}
}
