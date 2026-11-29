var deleteModal = document.getElementById('deleteModal');

if (deleteModal) {
  deleteModal.addEventListener('show.bs.modal', (event) => {
    const button = event.relatedTarget; // the Delete button that was clicked
    deleteModal.querySelector('#deleteTitle').textContent = button.dataset.title;
    deleteModal.querySelector('#deleteForm').action =
      '/assignments/' + encodeURIComponent(button.dataset.id) + '?_method=DELETE';
  });
}
