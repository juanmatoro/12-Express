const id = window.location.pathname.split('/').pop();
const container = document.getElementById('note-detail');

async function loadNote() {
    const response = await fetch(`/api/notes/${id}`);

    if (!response.ok) {
        container.innerHTML = '<p>Nota no encontrada</p>';
        return;
    }

    const note = await response.json();

    container.className = 'detail';
    container.innerHTML = `
        <h1>${note.title}</h1>
        <p>${note.content}</p>
        <p><strong>Owner:</strong> ${note.owner || 'Sin asignar'}</p>
        <p><strong>Tags:</strong> ${note.tags ? note.tags.join(', ') : 'Sin tags'}</p>
    `;
}

loadNote();
