/**
 * @typedef {'list' | 'band'} SignupKind
 */

/**
 * @typedef {Object} SignupInput
 * @property {SignupKind} kind
 * @property {string} name
 * @property {string} town
 * @property {string} contact
 * @property {string[]} roles
 * @property {string[]} crews
 * @property {string} instrument
 * @property {string} style
 * @property {string} musicLink
 */

/**
 * @typedef {SignupInput & { id: string, createdAt: string }} Signup
 */

/**
 * @typedef {Object} SignupStore
 * @property {(input: SignupInput) => Promise<Signup>} insert
 * @property {() => Promise<Signup[]>} list
 */

export {};
