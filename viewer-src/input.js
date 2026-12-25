module.exports = function attachInput(vm, canvas) {
	const document = canvas.ownerDocument;
	const form = document.getElementById('answer-form');
	const question = document.getElementById('question');
	const answer = document.getElementById('answer');
	const pressed = new Map();

	canvas.addEventListener('mousedown', () => {
		if (form.hidden) {
			canvas.focus();
		} else {
			answer.focus();
		}
	});

	function releaseKeys() {
		for (const key of pressed.values()) {
			vm.postIOData('keyboard', {key, isDown: false});
		}
		pressed.clear();
	}

	document.addEventListener('keydown', e => {
		if (!form.hidden || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) {
			return;
		}
		if (e.key.length !== 1 && !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter'].includes(e.key)) {
			return;
		}

		// Keep the original key even if Shift changes before keyup.
		const code = e.code || e.key;
		const key = pressed.get(code) || e.key;
		pressed.set(code, key);
		vm.postIOData('keyboard', {key, isDown: true});
		e.preventDefault();
	});

	document.addEventListener('keyup', e => {
		const code = e.code || e.key;
		const key = pressed.get(code);
		if (key) {
			pressed.delete(code);
			vm.postIOData('keyboard', {key, isDown: false});
		}
	});
	document.defaultView.addEventListener('blur', releaseKeys);

	function closeQuestion() {
		form.hidden = true;
		answer.value = '';
		question.textContent = '';
		canvas.focus();
	}

	vm.runtime.on('QUESTION', prompt => {
		// Visible sprites ask in a speech bubble and send an empty prompt.
		if (prompt === null) {
			if (!form.hidden) closeQuestion();
			return;
		}
		releaseKeys();
		question.textContent = prompt;
		answer.value = '';
		form.hidden = false;
		answer.focus();
	});

	form.addEventListener('submit', e => {
		e.preventDefault();
		if (form.hidden) return;
		const value = answer.value;
		// ANSWER can synchronously open the next queued question.
		closeQuestion();
		vm.runtime.emit('ANSWER', value);
	});
};
