// Modal de confirmacion custom que reemplaza al confirm() nativo
// Devuelve una Promise que se resuelve con true (aceptar) o false (cancelar)

function confirmDialog(message) {
    return new Promise((resolve) => {
        // Crear el overlay y el modal
        const overlay = document.createElement('div');
        overlay.className = 'confirm-overlay';

        const modal = document.createElement('div');
        modal.className = 'confirm-modal';
        modal.innerHTML = `
            <p class="confirm-message">${message}</p>
            <div class="confirm-actions">
                <button class="btn btn-secondary confirm-cancel">Cancelar</button>
                <button class="btn btn-primary confirm-accept">Eliminar</button>
            </div>
        `;

        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        // Forzar reflow para que la animacion funcione
        requestAnimationFrame(() => {
            overlay.classList.add('active');
        });

        function close(result) {
            overlay.classList.remove('active');
            setTimeout(() => overlay.remove(), 200);
            resolve(result);
        }

        // Eventos
        modal.querySelector('.confirm-cancel').addEventListener('click', () => close(false));
        modal.querySelector('.confirm-accept').addEventListener('click', () => close(true));
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) close(false);
        });

        // Cerrar con Escape
        const onKey = (e) => {
            if (e.key === 'Escape') {
                close(false);
                document.removeEventListener('keydown', onKey);
            }
        };
        document.addEventListener('keydown', onKey);
    });
}
