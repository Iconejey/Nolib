import { getSocket } from './socket.js';

/**
 * Default tag function for constructing raw strings from template literals
 * @param {TemplateStringsArray} strings - Template strings array
 * @param  {...any} values - Values to interpolate into the template
 * @returns {string} The final string
 */
function raw(strings, ...values) {
	if (typeof strings === 'string') return strings;
	return strings.reduce((result, str, i) => result + str + (i < values.length ? values[i] : ''), '');
}

/**
 * Allows to write multi-line text with auto trimming and tabs removal.
 * @param {TemplateStringsArray} strings - Template strings array
 * @param  {...any} values - Values to interpolate into the template
 * @returns {string} The clean text
 */
function ml(strings, ...values) {
	return raw(strings, ...values)
		.trim()
		.replaceAll('\t', '');
}

/**
 * Handle html strings and allow self closing custom component tags
 * @param {TemplateStringsArray} strings - Template strings array
 * @param  {...any} values - Values to interpolate into the template
 * @returns {string} The final HTML string
 */
function html(strings, ...values) {
	return raw(strings, ...values).replaceAll(/<(\w+-[\w-]+)[^>]*\/>/gm, (match, tag) => match.replace('/>', `></${tag}>`));
}

/**
 * Emmet-like template string tag for generating elements with tag, id, classes, attributes, and content
 * @param {TemplateStringsArray} strings - Template strings array
 * @param  {...any} values - Values to interpolate into the template
 * @returns {HTMLElement} The generated HTMLElement
 * @example
 * const $element = emmet`div#myId.myClass[title="My Title"]{Hello World}`;
 * document.body.appendChild($element);
 */
function emmet(strings, ...values) {
	const raw_string = raw(strings, ...values);
	const match = raw_string.match(/^([a-zA-Z0-9\-]+)?(?:#([a-zA-Z0-9\-_]+))?(?:\.([a-zA-Z0-9\-_\.]+))?(?:\[([^\]]+)\])?(?:\{([^}]*)\})?$/);

	if (!match) throw new Error(`Invalid emmet string: ${raw_string}`);

	const [, tag = 'div', id, classList, attrString, content] = match;
	const $element = document.createElement(tag);

	if (id) $element.id = id;
	if (classList) $element.className = classList.replace(/\./g, ' ');

	if (attrString) {
		const attrRegex = /([a-zA-Z0-9\-_]+)(?:="([^"]*)")?/g;
		let attrMatch;
		while ((attrMatch = attrRegex.exec(attrString)) !== null) {
			const [, attrName, attrValue] = attrMatch;
			$element.setAttribute(attrName, attrValue || '');
		}
	}

	if (content) $element.textContent = content;

	return $element;
}

/**
 * Shorthand for document.querySelector - returns the first element that matches the CSS selector.
 * Supports both function call syntax $('selector') and template tag syntax $`selector`.
 * @param {TemplateStringsArray|string} strings - Template strings array or CSS selector string
 * @param {...any} values - Values to interpolate into the template
 * @returns {Element|null} The first matching element or null if no match found
 * @example
 * // Select element by ID (function call)
 * const header = $('#header');
 *
 * // Select element by class (template tag)
 * const button = $`.submit-btn`;
 *
 * // Select by complex selector with template interpolation
 * const type = 'email';
 * const input = $`form input[type="${type}"]`;
 */
function $(strings, ...values) {
	return document.querySelector(raw(strings, ...values));
}

/**
 * Shorthand for document.querySelectorAll - returns all elements that match the CSS selector.
 * Supports both function call syntax $$('selector') and template tag syntax $$`selector`.
 * @param {TemplateStringsArray|string} strings - Template strings array or CSS selector string
 * @param {...any} values - Values to interpolate into the template
 * @returns {NodeList} A NodeList containing all matching elements
 * @example
 * // Select all elements with a class (function call)
 * const buttons = $$('.btn');
 *
 * // Select all list items (template tag)
 * const items = $$`li`;
 *
 * // Convert to array with template interpolation
 * const itemClass = 'item';
 * const itemsArray = Array.from($$`.${itemClass}`);
 */
function $$(strings, ...values) {
	return document.querySelectorAll(raw(strings, ...values));
}

/**
 * Extends HTMLElement prototype with $ property for scoped querySelector.
 * Supports both function call syntax element.$('selector') and template tag syntax element.$`selector`.
 * @memberof HTMLElement.prototype
 * @type {function}
 * @param {TemplateStringsArray|string} strings - Template strings array or CSS selector string
 * @param {...any} values - Values to interpolate into the template
 * @returns {Element|null} The first matching child element or null
 * @example
 * const container = $('#container');
 * const childButton = container.$('.child-button');
 * const item = container.$`.item-${id}`;
 */
Object.defineProperty(HTMLElement.prototype, '$', {
	get() {
		return (strings, ...values) => this.querySelector(raw(strings, ...values));
	}
});

/**
 * Extends HTMLElement prototype with $$ property for scoped querySelectorAll.
 * Supports both function call syntax element.$$('selector') and template tag syntax element.$$`selector`.
 * @memberof HTMLElement.prototype
 * @type {function}
 * @param {TemplateStringsArray|string} strings - Template strings array or CSS selector string
 * @param {...any} values - Values to interpolate into the template
 * @returns {NodeList} A NodeList containing all matching child elements
 * @example
 * const form = $('#myForm');
 * const inputs = form.$$('input');
 * const buttons = form.$$`.btn-${type}`;
 */
Object.defineProperty(HTMLElement.prototype, '$$', {
	get() {
		return (strings, ...values) => this.querySelectorAll(raw(strings, ...values));
	}
});

/**
 * Extends HTMLElement prototype with emmet property to create and append a child element.
 * Supports both function call syntax element.emmet('selector') and template tag syntax element.emmet`selector`.
 * @memberof HTMLElement.prototype
 * @type {function}
 * @param {TemplateStringsArray|string} strings - Template strings array or emmet selector string
 * @param {...any} values - Values to interpolate into the template
 * @returns {HTMLElement} The created and appended child element
 * @example
 * const toggle = button.emmet`button.toggle{Click me}`;
 */
Object.defineProperty(HTMLElement.prototype, 'emmet', {
	get() {
		return (strings, ...values) => {
			const $element = emmet(strings, ...values);
			this.appendChild($element);
			return $element;
		};
	}
});

/**
 * Extends HTMLElement prototype with premmet property to create and prepend a child element as first child.
 * Supports both function call syntax element.premmet('selector') and template tag syntax element.premmet`selector`.
 * @memberof HTMLElement.prototype
 * @type {function}
 * @param {TemplateStringsArray|string} strings - Template strings array or emmet selector string
 * @param {...any} values - Values to interpolate into the template
 * @returns {HTMLElement} The created and prepended child element
 * @example
 * const $header = $container.premmet`h1#title{Welcome}`;
 */
Object.defineProperty(HTMLElement.prototype, 'premmet', {
	get() {
		return (strings, ...values) => {
			const $element = emmet(strings, ...values);
			this.prepend($element);
			return $element;
		};
	}
});

/**
 * Base class for creating custom HTML components
 * Extends HTMLElement and provides lifecycle methods
 * @class
 * @extends HTMLElement
 */
class CustomComponent extends HTMLElement {
	static defined = false;

	static get tag() {
		return this.name
			?.replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
			.replace(/([a-z\d])([A-Z])/g, '$1-$2')
			.toLowerCase();
	}

	constructor() {
		super();

		// Global event listeners
		this.global_listeners = [];

		// Socket event listeners
		this.socket_listeners = [];

		// Reactive property listeners map
		this.property_listeners = new Map();

		let last_accessed_prop = null;
		let capturing_first_arg = false;
		let pending_bind_callback = null;

		const normalize_callback = cb => {
			if ('innerHTML' in cb) return val => (cb.innerHTML = val);
			return cb;
		};

		// Create getters for each selector in class static selectors attribute
		for (const prop in this.constructor.selectors || {}) {
			const selector = this.constructor.selectors[prop];

			// Multiple elements
			if (prop.startsWith('$$')) {
				Object.defineProperty(this, prop, {
					get: () => this.$$(selector)
				});
			}

			// Single element
			else {
				Object.defineProperty(this, prop, {
					get: () => this.$(selector)
				});
			}
		}

		return new Proxy(this, {
			get: (target, prop, receiver) => {
				if (prop === 'bind') {
					capturing_first_arg = true;
					last_accessed_prop = null;
					return (prop_val_or_initial, callback) => {
						capturing_first_arg = false;
						const cb = normalize_callback(callback);

						let prop_name = last_accessed_prop;
						last_accessed_prop = null;

						if (prop_name && target[prop_name] === callback) prop_name = null;

						if (prop_name) {
							if (!this.property_listeners.has(prop_name)) {
								this.property_listeners.set(prop_name, []);
							}
							this.property_listeners.get(prop_name).push(cb);
							cb?.(target[prop_name]);
							return target[prop_name];
						} else if (prop_val_or_initial in target) {
							const name = prop_val_or_initial;
							if (!this.property_listeners.has(name)) {
								this.property_listeners.set(name, []);
							}
							this.property_listeners.get(name).push(cb);
							cb?.(target[name]);
							return target[name];
						} else {
							pending_bind_callback = cb;
							return prop_val_or_initial;
						}
					};
				}

				if (capturing_first_arg) {
					last_accessed_prop = prop;
					capturing_first_arg = false;
				}

				return Reflect.get(target, prop, receiver);
			},
			set: (target, prop, val, receiver) => {
				const old_val = target[prop];
				const result = Reflect.set(target, prop, val, receiver);

				if (pending_bind_callback) {
					const cb = pending_bind_callback;
					pending_bind_callback = null;
					if (!this.property_listeners.has(prop)) {
						this.property_listeners.set(prop, []);
					}
					this.property_listeners.get(prop).push(cb);
					cb?.(val);
				} else if (old_val !== val) {
					this.property_listeners.get(prop)?.forEach(cb => cb?.(val, old_val));
				}

				return result;
			}
		});
	}

	/**
	 * Binds a callback function or DOM element innerHTML to a property change
	 * @param {any} prop_val_or_initial - Initial value, property value, or property name string
	 * @param {function|HTMLElement} callback - Callback function or DOM element target
	 */
	bind(prop_val_or_initial, callback) {}

	get socket() {
		return getSocket();
	}

	/**
	 * Adds a socket event listener auto-removed on disconnect event
	 * @param {string} event_name - Socket event name
	 * @param {function} callback - Callback function
	 */
	socketListener(event_name, callback) {
		const bound_callback = callback.bind(this);
		this.socket?.on(event_name, bound_callback);
		this.socket_listeners.push([event_name, bound_callback]);
	}

	/**
	 * Emits a socket event using the client socket
	 * @param {string} event_name - Socket event name
	 * @param {...any} args - Event arguments
	 */
	emit(event_name, ...args) {
		this.socket?.emit(event_name, ...args);
	}

	/**
	 * Adds an event listener on window and removes it on diconnect event
	 * @param {string} event_name - Event name
	 * @param {function} callback - The callback to call on event
	 */
	globalListener(event_name, callback) {
		window.addEventListener(event_name, callback);
		this.global_listeners.push([event_name, callback]);
	}

	disconnectedCallback() {
		for (const [event_name, callback] of this.global_listeners) {
			window.removeEventListener(event_name, callback);
		}

		for (const [event_name, callback] of this.socket_listeners) {
			this.socket?.off(event_name, callback);
		}
	}
}

function register(ComponentClass) {
	if (ComponentClass.defined) return;
	const tag = ComponentClass.tag;
	if (!tag) throw new Error('Missing custom component tag');
	ComponentClass.defined = true;
	console.log(`Defining <${tag}> component`);
	customElements.define(tag, ComponentClass);
}
