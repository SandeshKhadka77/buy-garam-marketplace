export const productApi = {
  create: async (formData) => {
    // formData is already FormData object from the component
    const response = await fetch(`${API_BASE_URL}/products`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${getToken()}`
        // Don't set Content-Type header - let browser set it with multipart/form-data
      },
      body: formData
    });
    
    if (!response.ok) throw new Error('Failed to create product');
    return response.json();
  },

  update: async (id, formData) => {
    const response = await fetch(`${API_BASE_URL}/products/${id}`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${getToken()}`
        // Don't set Content-Type header
      },
      body: formData
    });
    
    if (!response.ok) throw new Error('Failed to update product');
    return response.json();
  },

  getMyProducts: async (params) => {
    const url = new URL(`${API_BASE_URL}/products/my-products`);
    if (params) {
      Object.keys(params).forEach(key => {
        if (params[key]) url.searchParams.append(key, params[key]);
      });
    }
    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    });
    if (!response.ok) throw new Error('Failed to fetch products');
    return response.json();
  },

  getById: async (id) => {
    const response = await fetch(`${API_BASE_URL}/products/${id}`);
    if (!response.ok) throw new Error('Failed to fetch product');
    return response.json();
  },

  deleteProduct: async (id) => {
    const response = await fetch(`${API_BASE_URL}/products/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    });
    if (!response.ok) throw new Error('Failed to delete product');
    return response.json();
  },

  getAll: async (params) => {
    const url = new URL(`${API_BASE_URL}/products`);
    if (params) {
      Object.keys(params).forEach(key => {
        if (params[key]) url.searchParams.append(key, params[key]);
      });
    }
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to fetch products');
    return response.json();
  }
};
