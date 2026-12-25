# Nolib

Personal component-oriented native framework library.

## Examples

### 1. Basic Component & Selectors

Define custom elements extending `CustomComponent` with automatic tag name resolution (`PascalCase` to `kebab-case`). Map DOM selectors using static `selectors` (`$` for single element, `$$` for multiple elements).

```js
class ActionButton extends CustomComponent {
	static selectors = {
		$button: 'button.action-btn',
		$status: 'span.status'
	};

	connectedCallback() {
		this.innerHTML = html`
			<button class="action-btn">Click Me</button>
			<span class="status">Idle</span>
		`;

		this.$button.onclick = () => {
			this.$status.textContent = 'Clicked';
		};
	}
}

register(ActionButton);
```

### 2. State & Getters / Setters

Use custom getters and setters for reactive properties and state management.

```js
class CounterWidget extends CustomComponent {
	static selectors = {
		$add_button: 'button.add-btn',
		$count_label: 'span.count-val'
	};

	#count = 0;

	get count() {
		return this.#count;
	}

	set count(value) {
		this.#count = value;
		if (this.$count_label) this.$count_label.textContent = value;
	}

	connectedCallback() {
		this.innerHTML = html`
			<button class="add-btn">+1</button>
			<span class="count-val">0</span>
		`;

		this.$add_button.onclick = () => {
			this.count++;
		};
	}
}

register(CounterWidget);
```

### 3. Dynamic DOM & Emmet Helpers

Create and append DOM elements dynamically using Emmet syntax via `emmet` or component methods like `this.emmet` and `element.emmet`.

```js
class TodoList extends CustomComponent {
	static selectors = {
		$input: 'input.todo-input',
		$add_button: 'button.add-todo',
		$list: 'ul.todo-list'
	};

	connectedCallback() {
		this.innerHTML = html`
			<input class="todo-input" type="text" placeholder="New task..." />
			<button class="add-todo">Add Task</button>
			<ul class="todo-list"></ul>
		`;

		this.$add_button.onclick = () => {
			const task_text = this.$input.value.trim();
			if (!task_text) return;

			const $item = this.$list.emmet`li.todo-item{${task_text}}`;
			$item.onclick = () => $item.remove();
			this.$input.value = '';
		};
	}
}

register(TodoList);
```

### 4. Global Event Listeners & Class Manipulation

Attach window event listeners using `globalListener`, which automatically unbinds when the component disconnects. Use standard getters/setters or `classList` toggles for class management.

```js
class ModalDialog extends CustomComponent {
	static selectors = {
		$close_button: 'button.close-btn'
	};

	get active() {
		return this.classList.contains('active');
	}

	set active(is_active) {
		this.classList.toggle('active', is_active);
	}

	connectedCallback() {
		this.innerHTML = html`
			<h2>Modal Title</h2>
			<button class="close-btn">Close</button>
		`;

		this.$close_button.onclick = () => {
			this.active = false;
		};

		this.globalListener('keydown', event => {
			if (event.key === 'Escape') this.active = false;
		});
	}
}

register(ModalDialog);
```

### 5. Real-Time Socket.io Integration & Rooms

Use `useSockets` on the server and `socketListener` on frontend `CustomComponent` instances. Listeners are automatically unbound when the component disconnects.

```js
// Backend (server.js)
const Server = require('nolib/backend/server');

const server = new Server(3000, __dirname, app => {
	app.useHTML();
});

server.useSockets((socket, io) => {
	socket.on('join_room', room_name => {
		socket.join(room_name);
		io.to(room_name).emit('user_joined', { socket_id: socket.id });
	});

	socket.on('send_message', ({ room_name, message }) => {
		io.to(room_name).emit('new_message', { socket_id: socket.id, message });
	});
});

// Frontend (ChatRoom.js)
class ChatRoom extends CustomComponent {
	static selectors = {
		$messages: 'ul.messages',
		$input: 'input.msg-input',
		$button: 'button.send-btn'
	};

	connectedCallback() {
		this.innerHTML = html`
			<ul class="messages"></ul>
			<input class="msg-input" type="text" />
			<button class="send-btn">Send</button>
		`;

		this.room_name = 'lobby';
		this.emit('join_room', this.room_name);

		this.socketListener('new_message', data => {
			this.$messages.emmet`li{${data.socket_id}: ${data.message}}`;
		});

		this.$button.onclick = () => {
			const message = this.$input.value.trim();
			if (!message) return;
			this.emit('send_message', { room_name: this.room_name, message });
			this.$input.value = '';
		};
	}
}

register(ChatRoom);
```
