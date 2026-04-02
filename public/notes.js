const container = document.getElementById('notes-container');

async function deleteNote(id) {
    const confirmed = await confirmDialog('¿Seguro que quieres eliminar esta nota?');
    if (!confirmed) return;

    const response = await fetch(`/api/notes/${id}`, {
        method: 'DELETE',
    });

    if (response.ok) {
        location.reload();
    }
}

async function loadNotes() {
    const response = await fetch('/api/notes');
    const notes = await response.json();

    if (notes.length === 0) {
        container.innerHTML = '<p>No hay notas</p>';
        return;
    }

    container.className = 'cards-grid';

    notes.forEach(note => {
        const card = document.createElement('div');
        card.className = 'note-card';
        card.innerHTML = `
            <div class="card-actions">
                <a href="/notes/${note.id}/edit" class="icon-btn" title="Editar">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>
                </a>
                <button class="icon-btn icon-btn-danger" title="Eliminar" onclick="deleteNote('${note.id}')">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>
                </button>
            </div>
            <h3>${note.title}</h3>
            <p>${note.content}</p>
            <p><strong>Owner:</strong> ${note.owner || 'Sin asignar'}</p>
            <a href="/notes/${note.id}">Ver detalle</a>
        `;
        container.appendChild(card);
    });
}

loadNotes();
