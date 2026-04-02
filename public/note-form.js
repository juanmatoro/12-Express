const form = document.getElementById('note-form');
const formTitle = document.getElementById('form-title');

// Detectar si estamos editando (URL: /notes/:id/edit) o creando (/notes/create)
const pathParts = window.location.pathname.split('/');
const isEditing = pathParts[pathParts.length - 1] === 'edit';
const noteId = isEditing ? pathParts[pathParts.length - 2] : null;

// Obtener los tags seleccionados (checkboxes marcados)
function getSelectedTags() {
    const checkboxes = document.querySelectorAll('input[name="tags"]:checked');
    return Array.from(checkboxes).map(cb => cb.value);
}

// Marcar los checkboxes de tags que ya tiene la nota
function setSelectedTags(tags) {
    if (!tags) return;
    const checkboxes = document.querySelectorAll('input[name="tags"]');
    checkboxes.forEach(cb => {
        cb.checked = tags.includes(cb.value);
    });
}

// Si estamos editando, cargar los datos de la nota en el formulario
async function loadNote() {
    if (!isEditing) return;

    formTitle.textContent = 'Editar nota';

    const response = await fetch(`/api/notes/${noteId}`);
    if (!response.ok) {
        alert('Nota no encontrada');
        window.location.href = '/notes';
        return;
    }

    const note = await response.json();
    document.getElementById('title').value = note.title;
    document.getElementById('content').value = note.content;
    document.getElementById('owner').value = note.owner || '';
    setSelectedTags(note.tags);
}

// Enviar el formulario
form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const tags = getSelectedTags();

    const note = {
        title: document.getElementById('title').value,
        content: document.getElementById('content').value,
        owner: document.getElementById('owner').value || undefined,
        tags: tags.length > 0 ? tags : undefined,
    };

    const url = isEditing ? `/api/notes/${noteId}` : '/api/notes';
    const method = isEditing ? 'PATCH' : 'POST';

    const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(note),
    });

    if (response.ok) {
        window.location.href = '/notes';
    } else {
        alert('Error al guardar la nota');
    }
});

loadNote();
