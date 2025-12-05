const API_BASE_URL = process.env.REACT_APP_API_URL || 'https://localhost:4462/api';

interface AuthTokens {
  accessToken: string;
  idToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: string;
}

class ApiService {
  private authTokens: AuthTokens | null = null;

  setAuthTokens(tokens: AuthTokens) {
    this.authTokens = tokens;
    // Store in localStorage for persistence
    localStorage.setItem('auth_tokens', JSON.stringify(tokens));
  }

  private getStoredTokens(): AuthTokens | null {
    if (this.authTokens) {
      return this.authTokens;
    }
    
    const stored = localStorage.getItem('auth_tokens');
    if (stored) {
      try {
        this.authTokens = JSON.parse(stored);
        return this.authTokens;
      } catch (error) {
        console.error('Error parsing stored tokens:', error);
        localStorage.removeItem('auth_tokens');
      }
    }
    return null;
  }

  private async getAuthToken(): Promise<string | null> {
    const tokens = this.getStoredTokens();
    if (!tokens) {
      return null; // Return null instead of throwing error when no auth
    }
    return tokens.accessToken;
  }

  clearAuthTokens() {
    this.authTokens = null;
    localStorage.removeItem('auth_tokens');
  }

  private async makeRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = await this.getAuthToken();
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };
    
    // Only add Authorization header if we have a token
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Unauthorized - please sign in again');
      }
      throw new Error(`API request failed: ${response.statusText}`);
    }

    return response.json();
  }

  // Auth endpoints
  async register(name: string, email: string, password: string) {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, email, password }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Registration failed');
    }

    return response.json();
  }

  async confirmRegistration(email: string, confirmationCode: string) {
    const response = await fetch(`${API_BASE_URL}/auth/confirm-registration`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, confirmationCode }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Confirmation failed');
    }

    return response.json();
  }

  async login(email: string, password: string) {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Login failed');
    }

    const result = await response.json();
    if (result.success) {
      this.setAuthTokens({
        accessToken: result.accessToken,
        idToken: result.idToken,
        refreshToken: result.refreshToken,
        expiresIn: result.expiresIn,
        tokenType: result.tokenType,
      });
    }
    return result;
  }

  async refreshToken() {
    const tokens = this.getStoredTokens();
    if (!tokens) {
      throw new Error('No refresh token available');
    }

    const response = await fetch(`${API_BASE_URL}/auth/refresh-token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refreshToken: tokens.refreshToken }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Token refresh failed');
    }

    const result = await response.json();
    if (result.success) {
      this.setAuthTokens({
        accessToken: result.accessToken,
        idToken: result.idToken,
        refreshToken: tokens.refreshToken, // Keep the original refresh token
        expiresIn: result.expiresIn,
        tokenType: result.tokenType,
      });
    }
    return result;
  }

  async logout() {
    const tokens = this.getStoredTokens();
    if (tokens) {
      try {
        await fetch(`${API_BASE_URL}/auth/logout`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${tokens.accessToken}`,
          },
          body: JSON.stringify({ accessToken: tokens.accessToken }),
        });
      } catch (error) {
        console.error('Error during logout:', error);
      }
    }
    this.clearAuthTokens();
  }

  async getCurrentUser() {
    return this.makeRequest('/auth/me');
  }

  async validateToken() {
    return this.makeRequest('/auth/validate', { method: 'POST' });
  }

  // Product endpoints
  async getProducts() {
    return this.makeRequest('/Products/get-products');
  }

  async getProduct(id: number) {
    return this.makeRequest(`/Products/get-product-by-id/${id}`);
  }

  async getProductByQrCode(qrCode: string) {
    return this.makeRequest(`/Products/qr/${encodeURIComponent(qrCode)}`);
  }

  async createProduct(productData: {
    name: string;
    description?: string;
    qrCode: string;
    imageUrl?: string;
    price?: number;
    quantity?: number;
    categoryId?: number;
  }) {
    return this.makeRequest('/Products/add-products', {
      method: 'POST',
      body: JSON.stringify(productData),
    });
  }

  async updateProduct(id: number, productData: {
    name: string;
    description?: string;
    imageUrl?: string;
  }) {
    return this.makeRequest(`/Products/update-products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(productData),
    });
  }

  async removeProduct(qrCode: string) {
    return this.makeRequest('/Products/remove', {
      method: 'POST',
      body: JSON.stringify({ qrCode }),
    });
  }

  async getRemovedProducts() {
    return this.makeRequest('/Products/removed');
  }

  // Category endpoints
  async getCategories() {
    return this.makeRequest('/Categories/get-categories');
  }

  async getCategory(id: number) {
    return this.makeRequest(`/Categories/get-category-by-id/${id}`);
  }

  async createCategory(categoryData: {
    name: string;
    description?: string;
    color?: string;
  }) {
    return this.makeRequest('/Categories/add-category', {
      method: 'POST',
      body: JSON.stringify(categoryData),
    });
  }

  async updateCategory(id: number, categoryData: {
    name: string;
    description?: string;
    color?: string;
  }) {
    return this.makeRequest(`/Categories/update-category/${id}`, {
      method: 'PUT',
      body: JSON.stringify(categoryData),
    });
  }

  async deleteCategory(id: number) {
    return this.makeRequest(`/Categories/delete-category/${id}`, {
      method: 'DELETE',
    });
  }

  // Analytics endpoints
  async getStatistics() {
    return this.makeRequest('/Analytics/statistics');
  }

  async getRecentActivity(limit: number = 10) {
    return this.makeRequest(`/Analytics/recent-activity?limit=${limit}`);
  }

  async getChartData(range: 'week' | 'month' | 'year' = 'week') {
    return this.makeRequest(`/Analytics/chart-data?range=${range}`);
  }
}

export const apiService = new ApiService();
