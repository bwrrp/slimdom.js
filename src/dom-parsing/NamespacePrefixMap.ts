import Attr from '../Attr';
import Element from '../Element';
import { isAttrNode } from '../util/NodeType';
import { XML_NAMESPACE, XMLNS_NAMESPACE } from '../util/namespaceHelpers';

export type PrefixIndex = { value: number };

// 3.2.1.1.2 The Namespace Prefix Map

/**
 * A namespace prefix map is an ordered map from strings or null to lists of strings.
 *
 * The keys are namespaces, with null representing no namespace; the values are lists of prefixes
 * that map to that namespace.
 *
 * This deviates from the specification to fix a number of bugs in the spec that
 * can cause it to otherwise produce non-well-formed markup or markup that does
 * not capture the author's intent - see:
 * - https://github.com/w3c/DOM-Parsing/issues/44
 * - https://github.com/w3c/DOM-Parsing/issues/45
 * - https://github.com/w3c/DOM-Parsing/issues/48
 * - https://github.com/w3c/DOM-Parsing/issues/75
 *
 * Instead of only tracking candidate prefixes by namespace, this also tracks
 * the current prefix to namespace mapping so we can properly detect when
 * prefixes have been redefined. This implementation also tracks maps as a tree
 * to avoid copying, as well as the need to separately track locally defined
 * prefixes.
 */
export class NamespacePrefixMap {
	private _parent: NamespacePrefixMap | null;

	private _nsByPrefix = new Map<string | null, string | null>();

	private _prefixCandidatesByNs: Map<string | null, (string | null)[]> = new Map();

	private constructor(parent: NamespacePrefixMap | null) {
		this._parent = parent;
	}

	public static new(): NamespacePrefixMap {
		const map = new NamespacePrefixMap(null);
		// Register implicitly declared namespaces
		map.add(null, null);
		map.add('xml', XML_NAMESPACE);
		map.add('xmlns', XMLNS_NAMESPACE);
		return map;
	}

	/**
	 * To add a string prefix to a namespace prefix map map given a namespace ns:
	 *
	 * @param prefix - The prefix to add
	 * @param ns     - The namespace to add for prefix
	 */
	public add(prefix: string | null, ns: string | null): void {
		const candidates = this._prefixCandidatesByNs.get(ns);
		// 1. If map does not contain ns:
		if (candidates === undefined) {
			// 1.1. Let candidates be « prefix ».
			// 1.2. Set map[ns] to candidates.
			this._prefixCandidatesByNs.set(ns, [prefix]);
		} else {
			// 2. Otherwise:
			// 2.1. Let candidates be map[ns].
			// 2.2. Append prefix to candidates.
			candidates.push(prefix);
		}

		// NOTE: The steps in retrieve a preferred prefix string use the list to track the most
		// recently used prefix associated with a given namespace, which will be the prefix at the
		// end of the list. This list can contain duplicates of the same prefix seen earlier (and
		// that's OK).

		this._nsByPrefix.set(prefix, ns);
	}

	/**
	 * Records that the current element or one of its attributes uses prefix for ns, which is
	 * already in scope without a declaration on the element.
	 *
	 * This prevents the element's later attributes from redeclaring the prefix, which would change
	 * the namespace of the nodes using it. As ns is already associated with prefix in scope, this
	 * does not change the result of prefixToNamespace or the candidate prefixes for any namespace.
	 *
	 * See https://github.com/w3c/DOM-Parsing/issues/75
	 *
	 * @param prefix - The prefix used
	 * @param ns     - The namespace for which prefix is used
	 */
	public markPrefixAsUsed(prefix: string | null, ns: string | null): void {
		this._nsByPrefix.set(prefix, ns);
	}

	public recordNamespaceInformation(element: Element): NamespacePrefixMap {
		const map = new NamespacePrefixMap(this);
		for (const attr of element.attributes) {
			if (attr.namespaceURI !== XMLNS_NAMESPACE) {
				// Not a namespace declaration attribute
				continue;
			}

			const namespaceUri = attr.value === '' ? null : attr.value;
			const definedPrefix = attr.prefix === null ? null : attr.localName;
			map.add(definedPrefix, namespaceUri);
		}
		return map;
	}

	private _localPrefixToNamespace(prefix: string | null): string | null | undefined {
		return this._nsByPrefix.get(prefix);
	}

	private _inheritedPrefixToNamespace(prefix: string | null): string | null | undefined {
		return this._parent?.prefixToNamespace(prefix);
	}

	public prefixToNamespace(prefix: string | null): string | null | undefined {
		const ns = this._localPrefixToNamespace(prefix);
		if (ns !== undefined) {
			return ns;
		}
		return this._inheritedPrefixToNamespace(prefix);
	}

	public shouldSerializeDeclaration(prefix: string | null, ns: string | null): boolean {
		// An existing declaration attribute should be skipped if it doesn't
		// match the local scope. It can be skipped if it doesn't change the
		// inherited value.
		return (
			this.prefixToNamespace(prefix) === ns && this._inheritedPrefixToNamespace(prefix) !== ns
		);
	}

	private _getCandidatePrefix(
		namespaceUri: string | null,
		allowDefault: boolean
	): string | null | undefined {
		let ancestor: NamespacePrefixMap | null = this;
		while (ancestor) {
			const candidates = ancestor._prefixCandidatesByNs.get(namespaceUri);
			if (candidates !== undefined) {
				for (let i = candidates.length - 1; i >= 0; --i) {
					const candidate = candidates[i];
					if (!allowDefault && candidate === null) {
						continue;
					}
					// Check if this candidate prefix is valid in the current scope
					if (this.prefixToNamespace(candidate) === namespaceUri) {
						return candidate;
					}
				}
			}
			ancestor = ancestor._parent;
		}
		return undefined;
	}

	public getPreferredPrefix(node: Element | Attr, prefixIndex: PrefixIndex): string | null {
		// XML namespace must use the "xml" prefix
		if (node.namespaceURI === XML_NAMESPACE) {
			return 'xml';
		}

		// XMLNS namespace must use "xmlns", except for default namespace
		// declarations, which use no prefix
		const isAttr = isAttrNode(node);
		if (node.namespaceURI === XMLNS_NAMESPACE) {
			if (isAttr && node.prefix === null) {
				return null;
			}
			return 'xmlns';
		}

		// attributes in the null namespace don't have a prefix
		if (isAttr && node.namespaceURI === null) {
			return null;
		}

		// elements use no prefix if their namespace is the inherited default
		// namespace
		if (!isAttr) {
			let inheritedNs = this._inheritedPrefixToNamespace(null) ?? null;
			if (node.namespaceURI === inheritedNs) {
				// The caller should add this to the map to ensure that any
				// current default namespace declaration is ignored.
				return null;
			}
		}

		// If the authored prefix resolves to the requested namespace in scope,
		// we can use it, except that attributes in a namespace can't use an
		// empty prefix.
		if (
			(!isAttr || node.prefix !== null) &&
			this.prefixToNamespace(node.prefix) === node.namespaceURI
		) {
			return node.prefix;
		}

		// If any prefixes in scope resolve to the requested namespace, use the
		// most recent one.
		const candidatePrefix = this._getCandidatePrefix(node.namespaceURI, !isAttr);
		if (candidatePrefix !== undefined) {
			return candidatePrefix;
		}

		// No suitable existing declaration, try to use the authored prefix

		// Attributes can't use the authored prefix if it is null or conflicts
		// with an existing local declaration
		if (isAttr) {
			const namespaceForPrefix = this._localPrefixToNamespace(node.prefix);
			const isValidPrefix =
				node.prefix !== null &&
				(namespaceForPrefix === undefined || namespaceForPrefix === node.namespaceURI);

			if (!isValidPrefix) {
				// Collision - generate a new prefix
				while (true) {
					const generatedPrefix = `ns${prefixIndex.value}`;
					prefixIndex.value += 1;
					if (this._localPrefixToNamespace(generatedPrefix) === undefined) {
						return generatedPrefix;
					}
				}
			}
		}

		return node.prefix;
	}
}
