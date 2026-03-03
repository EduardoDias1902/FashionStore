const API_BASE_URL = 'https://api.escuelajs.co/api/v1';

// --- UTILIDADES ---

const formatCurrency = (value) =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value ?? 0);

/**
 * Limpa URLs malformadas vindas da API (remove [" "])
 * e garante o protocolo HTTPS.
 */
const getSafeImageUrl = (images) => {
  const placeholder = 'https://placehold.co/600x400/1e293b/6366f1?text=Sem+Imagem';
  let url = placeholder;

  // Tenta pegar a primeira imagem se for array ou a string se for texto
  if (Array.isArray(images) && images.length > 0) {
    url = images[0];
  } else if (typeof images === 'string' && images.trim() !== '') {
    url = images;
  }

  if (typeof url === 'string') {
    // LIMPEZA CRÍTICA: Remove caracteres [ ] " e espaços extras que quebram a URL
    url = url.replace(/[\[\]\" ]/g, '');

    // Força HTTPS
    if (url.startsWith('http://')) {
      url = url.replace('http://', 'https://');
    }

    // Se após a limpeza a URL estiver vazia ou inválida, volta para o placeholder
    if (!url.startsWith('http')) {
      url = placeholder;
    }
  }

  return url;
};

const createProductCard = (product) => {
  const article = document.createElement('article');
  article.className = 'card';

  const imageUrl = getSafeImageUrl(product.images);

  // Adicionado onerror para tratar imagens que existem na string mas o link está quebrado
  article.innerHTML = `
    <div class="card-img-wrapper">
      <img src="${imageUrl}" 
           alt="${product.title}" 
           class="card-img" 
           onerror="this.src='https://placehold.co/600x400/1e293b/ffffff?text=Imagem+Indisponivel'">
    </div>
    <div class="card-content">
      <span class="card-category">${
        product.category?.name ?? 'Sem categoria'
      }</span>
      <h3 class="card-title">${product.title}</h3>
      <div class="card-footer">
        <span class="card-price">${formatCurrency(product.price)}</span>
        <a href="detail.html?id=${product.id}" class="btn-primary btn-small">Ver Detalhes</a>
      </div>
    </div>
  `;

  return article;
};

// --- FUNÇÕES DE INTERFACE ---

function toggleTheme() {
  const html = document.documentElement;
  const current = html.getAttribute('data-theme') || 'dark';
  const next = current === 'dark' ? 'light' : 'dark';
  html.setAttribute('data-theme', next);
  try {
    localStorage.setItem('theme', next);
  } catch {
    // Ignora falhas de acesso ao localStorage
  }
}

// Carregar destaques (Home)
const loadFeaturedProducts = async () => {
  const container = document.getElementById('featured-list');
  if (!container) return;

  container.innerHTML = '<div class="loader">Carregando destaques...</div>';

  try {
    const response = await fetch(`${API_BASE_URL}/products?limit=3&offset=0`);
    if (!response.ok) throw new Error('Falha ao carregar produtos');
    const products = await response.json();

    container.innerHTML = '';
    products.forEach((product) => {
      container.appendChild(createProductCard(product));
    });
  } catch (error) {
    container.innerHTML =
      '<div class="loader">Não foi possível carregar os destaques.</div>';
  }
};

// Carregar catálogo completo
const loadAllProducts = async () => {
  const container = document.getElementById('products-list');
  if (!container) return;

  container.innerHTML = '<div class="loader">Carregando produtos...</div>';

  try {
    const response = await fetch(`${API_BASE_URL}/products`);
    if (!response.ok) throw new Error('Falha ao carregar produtos');
    const products = await response.json();

    container.innerHTML = '';
    products.forEach((product) => {
      container.appendChild(createProductCard(product));
    });
  } catch (error) {
    container.innerHTML =
      '<div class="loader">Erro ao carregar os produtos.</div>';
  }
};

// Carregar categorias no Select
const loadCategories = async () => {
  const select = document.getElementById('category-filter');
  if (!select) return;

  try {
    const response = await fetch(`${API_BASE_URL}/categories`);
    if (!response.ok) throw new Error('Falha ao carregar categorias');
    const categories = await response.json();

    categories.forEach((category) => {
      const option = document.createElement('option');
      option.value = category.id;
      option.textContent = category.name;
      select.appendChild(option);
    });
  } catch {
    // Silencioso: mantém apenas a opção padrão
  }
};

// Filtrar por categoria
async function filterProducts(categoryId) {
  const container = document.getElementById('products-list');
  if (!container) return;

  if (!categoryId) {
    loadAllProducts();
    return;
  }

  container.innerHTML = '<div class="loader">Filtrando produtos...</div>';

  try {
    const url = `${API_BASE_URL}/products/?categoryId=${encodeURIComponent(categoryId)}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Falha ao filtrar');
    const products = await response.json();

    container.innerHTML = '';
    if (products.length === 0) {
      container.innerHTML = '<div class="loader">Nenhum produto encontrado.</div>';
      return;
    }
    products.forEach((product) => {
      container.appendChild(createProductCard(product));
    });
  } catch {
    container.innerHTML = '<div class="loader">Erro ao filtrar produtos.</div>';
  }
}

// Detalhes do Produto
const loadProductDetail = async () => {
  const detailContainer = document.getElementById('product-detail');
  if (!detailContainer) return;

  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');

  if (!id) {
    detailContainer.innerHTML = '<div class="loader">Produto não encontrado.</div>';
    return;
  }

  detailContainer.innerHTML = '<div class="loader">Carregando detalhes...</div>';

  try {
    const response = await fetch(`${API_BASE_URL}/products/${id}`);
    if (!response.ok) throw new Error('Falha');
    const product = await response.json();

    const imageUrl = getSafeImageUrl(product.images);

    detailContainer.innerHTML = `
      <img src="${imageUrl}" alt="${product.title}" class="detail-img" onerror="this.src='https://placehold.co/600x400?text=Erro+na+Imagem'">
      <div class="detail-info">
        <span class="card-category" style="font-size:1rem; margin-bottom:1rem; display:block;">
          Categoria: ${product.category?.name ?? 'Sem categoria'}
        </span>
        <h1>${product.title}</h1>
        <div class="detail-price">${formatCurrency(product.price)}</div>
        <p class="detail-description">${product.description}</p>
        <button class="btn-primary">Adicionar ao Carrinho</button>
      </div>
    `;
  } catch {
    detailContainer.innerHTML = '<div class="loader">Erro ao carregar detalhes.</div>';
  }
};

// --- INICIALIZAÇÃO ---

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('featured-list')) loadFeaturedProducts();
  if (document.getElementById('products-list')) {
    loadAllProducts();
    loadCategories();
  }
  if (document.getElementById('product-detail')) loadProductDetail();

  // Recupera tema salvo
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme) {
    document.documentElement.setAttribute('data-theme', savedTheme);
  }
});

// Expõe para o escopo global (HTML inline)
window.toggleTheme = toggleTheme;
window.filterProducts = filterProducts;