const state = { mode: 'top', files: {}, selected: {}, keep: {}, lookNumber: 0 };
const favorites = JSON.parse(localStorage.getItem('closetCueFavorites') || '[]');

const modeButtons = document.querySelectorAll('.mode-button');
const cards = document.querySelectorAll('.upload-card');
const resultEmpty = document.querySelector('#result-empty');
const resultContent = document.querySelector('#result-content');
const formMessage = document.querySelector('.form-message');
const favoritesSection = document.querySelector('#favorites-section');

function setMode(mode) {
  state.mode = mode;
  modeButtons.forEach(button => button.classList.toggle('active', button.dataset.mode === mode));
  cards.forEach(card => {
    if (card.dataset.category === 'top') card.hidden = mode !== 'top';
    if (card.dataset.category === 'dress') card.hidden = mode !== 'dress';
  });
  document.querySelector('.bottom-requirement').textContent = mode === 'dress' ? 'NOT NEEDED' : 'REQUIRED';
  document.querySelector('[data-category="bottom"].upload-trigger').disabled = mode === 'dress';
  document.querySelector('[data-category="bottom"].clear-button').disabled = mode === 'dress';
}

function renderUpload(category, selectedFiles) {
  const files = Array.from(selectedFiles);
  state.files[category] = [...(state.files[category] || []), ...files];
  renderCategory(category);
}

function renderCategory(category) {
  const slot = document.querySelector(`#slot-${category}`);
  slot.querySelectorAll('img, .upload-count, .image-gallery').forEach(element => element.remove());
  const files = state.files[category] || [];
  if (!files.length) return;
  const image = document.createElement('img');
  image.className = 'slot-preview';
  image.alt = `${category} preview`;
  image.src = URL.createObjectURL(files[0]);
  slot.prepend(image);
  slot.querySelectorAll('span, small, .slot-icon').forEach(element => element.style.visibility = 'hidden');
  let count = slot.querySelector('.upload-count');
  if (!count) { count = document.createElement('b'); count.className = 'upload-count'; slot.append(count); }
  count.textContent = `${files.length} collected`;
  const gallery = document.createElement('div');
  gallery.className = 'image-gallery';
  files.forEach((file, index) => {
    const thumbnail = document.createElement('div');
    thumbnail.className = 'thumbnail';
    thumbnail.innerHTML = `<img src="${URL.createObjectURL(file)}" alt="${category} image ${index + 1}"><button type="button" class="delete-image" data-category="${category}" data-index="${index}" aria-label="Delete ${category} image ${index + 1}">&times;</button>`;
    gallery.append(thumbnail);
  });
  slot.append(gallery);
  document.querySelector(`.clear-button[data-category="${category}"]`).hidden = false;
  document.querySelector(`.upload-trigger[data-category="${category}"]`).textContent = 'Add more';
}

function deleteImage(category, index) {
  state.files[category].splice(index, 1);
  if (state.files[category].length) renderCategory(category);
  else clearUpload(category);
}

function clearUpload(category) {
  delete state.files[category];
  delete state.selected[category];
  delete state.keep[category];
  const slot = document.querySelector(`#slot-${category}`);
  slot.querySelectorAll('img, .upload-count, .image-gallery').forEach(element => element.remove());
  slot.querySelectorAll('span, small, .slot-icon').forEach(element => element.style.visibility = 'visible');
  document.querySelector(`.clear-button[data-category="${category}"]`).hidden = true;
  document.querySelector(`.upload-trigger[data-category="${category}"]`).textContent = 'Add images';
  document.querySelector(`.file-input[data-category="${category}"]`).value = '';
}

function openFilePicker(category) { document.querySelector(`.file-input[data-category="${category}"]`).click(); }

function fileToDataUrl(file) {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(reader.result));
    reader.readAsDataURL(file);
  });
}

function renderFavorites() {
  favoritesSection.hidden = favorites.length === 0;
  document.querySelector('#favorites-count').textContent = `${favorites.length} saved`;
  document.querySelector('#favorites-list').innerHTML = favorites.map((favorite, index) => `<article class="favorite-look"><div class="favorite-look-images">${favorite.items.map(item => `<img src="${item.src}" alt="${item.name}">`).join('')}</div><div class="favorite-details"><strong>Look ${String(index + 1).padStart(2, '0')}</strong><small>${favorite.items.map(item => item.name).join(' + ')}</small></div><button class="delete-favorite" type="button" data-favorite-index="${index}" aria-label="Delete saved look ${index + 1}">&times;</button></article>`).join('');
}

function deleteFavorite(index) {
  favorites.splice(index, 1);
  localStorage.setItem('closetCueFavorites', JSON.stringify(favorites));
  renderFavorites();
}

async function saveFavorite() {
  const pieces = state.mode === 'top' ? ['top', 'bottom', 'shoes'] : ['dress', 'shoes'];
  if (!pieces.every(category => state.selected[category])) return;
  const names = { top: 'Top', dress: 'Dress', bottom: 'Bottom wear', shoes: 'Footwear' };
  const items = await Promise.all(pieces.map(async category => ({ name: names[category], src: await fileToDataUrl(state.selected[category]) })));
  favorites.unshift({ id: Date.now(), items });
  localStorage.setItem('closetCueFavorites', JSON.stringify(favorites));
  document.querySelector('#favorite-button').textContent = '\u2665 Saved to favorites';
  renderFavorites();
}

function generate() {
  const required = state.mode === 'top' ? ['top', 'bottom', 'shoes'] : ['dress', 'shoes'];
  const missingFile = required.find(category => !state.files[category]?.length);
  if (missingFile) { formMessage.textContent = `Add your ${missingFile === 'shoes' ? 'footwear' : missingFile} image to continue.`; return; }
  formMessage.textContent = '';
  state.lookNumber += 1;
  const pieces = state.mode === 'top' ? ['top', 'bottom', 'shoes'] : ['dress', 'shoes'];
  const names = { top: 'Top', dress: 'Dress', bottom: 'Bottom wear', shoes: 'Footwear' };
  const selectedFiles = Object.fromEntries(pieces.map(category => [category, state.keep[category] && state.selected[category] ? state.selected[category] : state.files[category][Math.floor(Math.random() * state.files[category].length)]]));
  state.selected = selectedFiles;
  const lookGrid = document.querySelector('#look-grid');
  lookGrid.innerHTML = pieces.map(category => `<div class="look-item"><img src="${URL.createObjectURL(selectedFiles[category])}" alt="${names[category]}"><span>${names[category]}</span><label class="generated-keep"><input type="checkbox" data-generated-keep="${category}" ${state.keep[category] ? 'checked' : ''}> Keep this</label></div>`).join('');
  document.querySelector('#look-number').textContent = String(state.lookNumber).padStart(2, '0');
  document.querySelector('#result-title').textContent = state.mode === 'top' ? 'The easy, considered set' : 'The one-piece answer';
  document.querySelector('#result-description').textContent = state.mode === 'top' ? 'A random top, bottom wear, and footwear pairing from your wardrobe.' : 'A random dress and footwear pairing from your wardrobe.';
  resultEmpty.hidden = true;
  resultContent.hidden = false;
}

modeButtons.forEach(button => button.addEventListener('click', () => setMode(button.dataset.mode)));
document.querySelectorAll('.upload-trigger').forEach(button => button.addEventListener('click', () => openFilePicker(button.dataset.category)));
document.querySelectorAll('.image-slot').forEach(slot => slot.addEventListener('click', event => {
  const deleteButton = event.target.closest('.delete-image');
  if (deleteButton) {
    event.stopPropagation();
    deleteImage(deleteButton.dataset.category, Number(deleteButton.dataset.index));
    return;
  }
  openFilePicker(slot.id.replace('slot-', ''));
}));
document.querySelectorAll('.file-input').forEach(input => input.addEventListener('change', event => { if (event.target.files.length) renderUpload(input.dataset.category, event.target.files); event.target.value = ''; }));
document.querySelectorAll('.clear-button').forEach(button => button.addEventListener('click', () => clearUpload(button.dataset.category)));
document.querySelector('#look-grid').addEventListener('change', event => { if (event.target.matches('input[data-generated-keep]')) state.keep[event.target.dataset.generatedKeep] = event.target.checked; });
document.querySelector('#generate-button').addEventListener('click', generate);
document.querySelector('#regenerate-button').addEventListener('click', generate);
document.querySelector('#favorite-button').addEventListener('click', saveFavorite);
document.querySelector('#favorites-list').addEventListener('click', event => {
  const deleteButton = event.target.closest('.delete-favorite');
  if (deleteButton) deleteFavorite(Number(deleteButton.dataset.favoriteIndex));
});
renderFavorites();
setMode('top');
