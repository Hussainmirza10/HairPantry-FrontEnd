import React, { useState, useEffect } from 'react';
import { QrCode, Tag, Plus, Edit, Trash2 } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { apiService } from '../services/api';
import { Product, Category } from '../types';

const ProductManagement: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [scannerActive, setScannerActive] = useState(false);
  const [removalScannerActive, setRemovalScannerActive] = useState(false);
  const [scannedProduct, setScannedProduct] = useState<Product | null>(null);
  const [scannedCode, setScannedCode] = useState('');
  const [scannerBuffer, setScannerBuffer] = useState('');
  const [lastKeyTime, setLastKeyTime] = useState(0);
  const [newProduct, setNewProduct] = useState({
    name: '',
    description: '',
    qrCode: '',
    price: '',
    quantity: '',
    categoryId: '',
    imageFile: null as File | null,
  });
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [newCategory, setNewCategory] = useState({
    name: '',
    description: '',
    color: '#3B82F6',
  });
  const [showRemoveConfirmation, setShowRemoveConfirmation] = useState(false);
  const [productToRemove, setProductToRemove] = useState<Product | null>(null);
  const [manualRemoveQrCode, setManualRemoveQrCode] = useState('');
  const [showManualRemove, setShowManualRemove] = useState(false);
  // const videoRef = useRef<HTMLVideoElement>(null);
  // const qrCodeRef = useRef<any>(null);

  // Load products and categories from API
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [productsData, categoriesData] = await Promise.all([
          apiService.getProducts(),
          apiService.getCategories(),
        ]);
        
        // Map backend response to frontend format
        const mappedProducts = (productsData as any[]).map((product: any) => ({
          id: product.id?.toString() || product.Id?.toString() || '',
          name: product.name || product.Name || '',
          description: product.description || product.Description || '',
          imageUrl: product.imageUrl || product.ImageUrl,
          qrCode: product.qrCode || product.QrCode || '',
          price: product.price || product.Price,
          quantity: product.quantity || product.Quantity,
          categoryId: product.categoryId || product.CategoryId,
          categoryName: product.categoryName || product.CategoryName,
          createdAt: product.createdAt || product.CreatedAt || new Date().toISOString(),
          updatedAt: product.updatedAt || product.UpdatedAt || new Date().toISOString(),
          status: (product.status || product.Status || 'Active').toLowerCase() === 'active' ? 'active' : 'removed',
        })) as Product[];
        
        setProducts(mappedProducts);
        setCategories(categoriesData as Category[]);
        
        console.log('Loaded products:', mappedProducts);
        console.log('Loaded categories:', categoriesData);
      } catch (error) {
        console.error('Error loading data:', error);
        // Fallback to empty arrays
        setProducts([]);
        setCategories([]);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Barcode scanner listener - detects rapid keystrokes from barcode scanner
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input field (except the QR code field)
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        if ((target as HTMLInputElement).name !== 'qrCode') {
          return;
        }
      }

      const currentTime = Date.now();
      const timeDiff = currentTime - lastKeyTime;

      // Barcode scanners typically input characters very quickly (< 50ms between chars)
      // Regular typing is usually > 100ms between chars
      if (e.key === 'Enter') {
        // Scanner finished - process the barcode
        if (scannerBuffer.length > 0) {
          console.log('Barcode scanned:', scannerBuffer);
          setScannedCode(scannerBuffer);
          setNewProduct(prev => ({ ...prev, qrCode: scannerBuffer }));
          setScannerBuffer('');
          
          // Focus on the name field so user can immediately start typing
          const nameInput = document.querySelector('input[name="name"]') as HTMLInputElement;
          if (nameInput) {
            nameInput.focus();
          }
        }
      } else if (timeDiff < 50 && e.key.length === 1) {
        // Fast typing detected - likely from scanner
        setScannerBuffer(prev => prev + e.key);
        setLastKeyTime(currentTime);
      } else if (timeDiff > 100) {
        // Reset buffer if too much time passed (regular typing)
        setScannerBuffer(e.key.length === 1 ? e.key : '');
        setLastKeyTime(currentTime);
      } else {
        setScannerBuffer(prev => prev + e.key);
        setLastKeyTime(currentTime);
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [lastKeyTime, scannerBuffer]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif']
    },
    onDrop: (acceptedFiles) => {
      if (acceptedFiles.length > 0) {
        setNewProduct(prev => ({ ...prev, imageFile: acceptedFiles[0] }));
      }
    }
  });

  const handleQRScan = (result: string) => {
    setNewProduct(prev => ({ ...prev, qrCode: result }));
    setScannerActive(false);
  };

  const handleRemovalQRScan = (result: string) => {
    // Find product by QR code
    const product = products.find(p => p.qrCode === result && p.status === 'active');
    if (product) {
      setScannedProduct(product);
      setRemovalScannerActive(false);
    } else {
      alert('Product not found or already removed');
      setRemovalScannerActive(false);
    }
  };

  const handleAddProduct = async () => {
    if (!newProduct.name || !newProduct.qrCode) {
      alert('Please fill in all required fields (Name and QR Code)');
      return;
    }

    setLoading(true);
    try {
      let imageUrl = '';
      
      if (newProduct.imageFile) {
        // Create local URL for demo (in production, this would upload to S3)
        imageUrl = URL.createObjectURL(newProduct.imageFile);
      }

      // Try to create product via API first
      try {
        const createdProduct: any = await apiService.createProduct({
          name: newProduct.name,
          description: newProduct.description,
          qrCode: newProduct.qrCode,
          imageUrl,
          price: newProduct.price ? parseFloat(newProduct.price) : undefined,
          quantity: newProduct.quantity ? parseInt(newProduct.quantity) : undefined,
          categoryId: newProduct.categoryId ? parseInt(newProduct.categoryId) : undefined,
        });
        
        // Map backend response to frontend format
        const mappedProduct: Product = {
          id: createdProduct.id?.toString() || createdProduct.Id?.toString() || Date.now().toString(),
          name: createdProduct.name || createdProduct.Name || '',
          description: createdProduct.description || createdProduct.Description || '',
          imageUrl: createdProduct.imageUrl || createdProduct.ImageUrl,
          qrCode: createdProduct.qrCode || createdProduct.QrCode || '',
          price: createdProduct.price || createdProduct.Price,
          quantity: createdProduct.quantity || createdProduct.Quantity,
          categoryId: createdProduct.categoryId || createdProduct.CategoryId,
          categoryName: createdProduct.categoryName || createdProduct.CategoryName,
          createdAt: createdProduct.createdAt || createdProduct.CreatedAt || new Date().toISOString(),
          updatedAt: createdProduct.updatedAt || createdProduct.UpdatedAt || new Date().toISOString(),
          status: (createdProduct.status || createdProduct.Status || 'Active').toLowerCase() === 'active' ? 'active' : 'removed',
        };
        
        setProducts(prev => [...prev, mappedProduct]);
      } catch (apiError) {
        console.error('API error, falling back to local state:', apiError);
        // Fallback to local state for development
        const product: Product = {
          id: Date.now().toString(),
          name: newProduct.name,
          description: newProduct.description,
          qrCode: newProduct.qrCode,
          imageUrl,
          price: newProduct.price ? parseFloat(newProduct.price) : undefined,
          quantity: newProduct.quantity ? parseInt(newProduct.quantity) : undefined,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          status: 'active',
        };
        setProducts(prev => [...prev, product]);
      }

      // Reset form and clear scanned code
      setNewProduct({ name: '', description: '', qrCode: '', price: '', quantity: '', categoryId: '', imageFile: null });
      setScannedCode('');
      alert('Product added successfully!');
    } catch (error) {
      console.error('Error adding product:', error);
      alert('Error adding product. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveProductClick = (product: Product) => {
    setProductToRemove(product);
    setShowRemoveConfirmation(true);
  };

  const handleConfirmRemoveProduct = async () => {
    if (!productToRemove) return;

    try {
      setLoading(true);
        // Try to remove via API first
        try {
        await apiService.removeProduct(productToRemove.qrCode);
          // Update local state
          setProducts(prev => 
            prev.map(product => 
            product.id === productToRemove.id 
                ? { ...product, status: 'removed' as const, updatedAt: new Date().toISOString() }
                : product
            )
          );
        alert('Product removed successfully!');
        } catch (apiError) {
          console.error('API error, falling back to local state:', apiError);
          // Fallback to local state for development
        setProducts(prev => 
          prev.map(product => 
            product.id === productToRemove.id 
              ? { ...product, status: 'removed' as const, updatedAt: new Date().toISOString() }
              : product
          )
        );
        alert('Product removed (local state only)');
        }
      } catch (error) {
        console.error('Error removing product:', error);
        alert('Error removing product. Please try again.');
    } finally {
      setLoading(false);
      setShowRemoveConfirmation(false);
      setProductToRemove(null);
    }
  };

  const handleConfirmRemoval = async () => {
    if (scannedProduct) {
      setProductToRemove(scannedProduct);
      setShowRemoveConfirmation(true);
    }
  };

  const handleManualRemove = async () => {
    if (!manualRemoveQrCode.trim()) {
      alert('Please enter a QR code');
      return;
    }

    try {
      setLoading(true);
      // Find product by QR code
      const product = products.find(p => p.qrCode === manualRemoveQrCode && p.status === 'active');
      
      if (!product) {
        alert('Product not found with this QR code');
        return;
      }

      setProductToRemove(product);
      setShowRemoveConfirmation(true);
      setShowManualRemove(false);
    } catch (error) {
      console.error('Error finding product:', error);
      alert('Error finding product. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Category management functions
  const handleCreateCategory = async () => {
    if (!newCategory.name.trim()) {
      alert('Please enter a category name');
      return;
    }

    try {
      const category = await apiService.createCategory(newCategory);
      setCategories(prev => [...prev, category as Category]);
      setShowCategoryModal(false);
      setNewCategory({ name: '', description: '', color: '#3B82F6' });
      alert('Category created successfully!');
    } catch (error) {
      console.error('Error creating category:', error);
      alert('Error creating category. Please try again.');
    }
  };

  const handleUpdateCategory = async () => {
    if (!editingCategory || !newCategory.name.trim()) {
      alert('Please enter a category name');
      return;
    }

    try {
      const updatedCategory = await apiService.updateCategory(editingCategory.id, newCategory);
      setCategories(prev => prev.map(c => c.id === editingCategory.id ? updatedCategory as Category : c));
      setShowCategoryModal(false);
      setEditingCategory(null);
      setNewCategory({ name: '', description: '', color: '#3B82F6' });
      alert('Category updated successfully!');
    } catch (error) {
      console.error('Error updating category:', error);
      alert('Error updating category. Please try again.');
    }
  };

  const handleDeleteCategory = async (categoryId: number) => {
    if (!window.confirm('Are you sure you want to delete this category? Products in this category will have their category removed.')) {
      return;
    }

    try {
      await apiService.deleteCategory(categoryId);
      setCategories(prev => prev.filter(c => c.id !== categoryId));
      // Remove category from products
      setProducts(prev => prev.map(p => 
        p.categoryId === categoryId ? { ...p, categoryId: undefined, categoryName: undefined } : p
      ));
      alert('Category deleted successfully!');
    } catch (error) {
      console.error('Error deleting category:', error);
      alert('Error deleting category. Please try again.');
    }
  };

  const openEditCategory = (category: Category) => {
    setEditingCategory(category);
    setNewCategory({
      name: category.name,
      description: category.description || '',
      color: category.color || '#3B82F6',
    });
    setShowCategoryModal(true);
  };

  const activeProducts = products.filter(p => p.status === 'active');
  const removedProducts = products.filter(p => p.status === 'removed');

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Product Management</h1>
        <p className="text-gray-600">Add and manage your products using QR codes</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Add Product Section */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Add New Product</h2>
          
          {/* Scanner Status Indicator */}
          {scannedCode && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm text-green-800">
                ✓ Barcode Scanned: <span className="font-mono font-semibold">{scannedCode}</span>
              </p>
              <p className="text-xs text-green-600 mt-1">Now enter the product details below</p>
            </div>
          )}

          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800 font-medium">📷 Scanner Ready</p>
            <p className="text-xs text-blue-600 mt-1">
              Just scan any barcode/QR code with your scanner. The code will appear automatically below.
            </p>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Barcode / QR Code *
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  name="qrCode"
                  value={newProduct.qrCode}
                  onChange={(e) => setNewProduct(prev => ({ ...prev, qrCode: e.target.value }))}
                  className="input-field flex-1 font-mono"
                  placeholder="Scan with your scanner or enter manually"
                  readOnly={false}
                />
                <button
                  onClick={() => setNewProduct(prev => ({ ...prev, qrCode: '' }))}
                  className="btn-secondary"
                  title="Clear"
                >
                  Clear
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Product Name *
              </label>
              <input
                type="text"
                name="name"
                value={newProduct.name}
                onChange={(e) => setNewProduct(prev => ({ ...prev, name: e.target.value }))}
                className="input-field"
                placeholder="Enter product name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <textarea
                name="description"
                value={newProduct.description}
                onChange={(e) => setNewProduct(prev => ({ ...prev, description: e.target.value }))}
                className="input-field"
                rows={3}
                placeholder="Enter product description"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Price ($)
                </label>
                <input
                  type="number"
                  name="price"
                  value={newProduct.price}
                  onChange={(e) => setNewProduct(prev => ({ ...prev, price: e.target.value }))}
                  className="input-field"
                  placeholder="0.00"
                  step="0.01"
                  min="0"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Quantity
                </label>
                <input
                  type="number"
                  name="quantity"
                  value={newProduct.quantity}
                  onChange={(e) => setNewProduct(prev => ({ ...prev, quantity: e.target.value }))}
                  className="input-field"
                  placeholder="0"
                  min="0"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Category
              </label>
              <div className="flex gap-2">
                <select
                  name="categoryId"
                  value={newProduct.categoryId}
                  onChange={(e) => setNewProduct(prev => ({ ...prev, categoryId: e.target.value }))}
                  className="input-field flex-1"
                >
                  <option value="">Select a category (optional)</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCategory(null);
                    setNewCategory({ name: '', description: '', color: '#3B82F6' });
                    setShowCategoryModal(true);
                  }}
                  className="btn-secondary flex items-center gap-2"
                  title="Add Category"
                >
                  <Plus className="h-4 w-4" />
                  Add
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Product Image
              </label>
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                  isDragActive ? 'border-primary-400 bg-primary-50' : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                <input {...getInputProps()} />
                {newProduct.imageFile ? (
                  <div className="space-y-2">
                    <img
                      src={URL.createObjectURL(newProduct.imageFile)}
                      alt="Preview"
                      className="mx-auto h-20 w-20 object-cover rounded"
                    />
                    <p className="text-sm text-gray-600">{newProduct.imageFile.name}</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="mx-auto h-12 w-12 text-gray-400">
                      <svg fill="none" stroke="currentColor" viewBox="0 0 48 48">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" />
                      </svg>
                    </div>
                    <p className="text-sm text-gray-600">
                      Drag & drop an image here, or click to select
                    </p>
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={handleAddProduct}
              disabled={loading || !newProduct.name || !newProduct.qrCode}
              className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Adding Product...' : 'Add Product'}
            </button>
          </div>
        </div>

        {/* Product List Section */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Product List</h2>
          
          <div className="space-y-4">
            {activeProducts.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No products added yet</p>
            ) : (
              activeProducts.map((product) => (
                <div key={product.id} className="flex items-center space-x-4 p-4 border border-gray-200 rounded-lg">
                  {product.imageUrl && (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="h-16 w-16 object-cover rounded"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-medium text-gray-900 truncate">
                      {product.name}
                    </h3>
                    <p className="text-sm text-gray-500 truncate">
                      {product.description}
                    </p>
                    <div className="flex items-center gap-3 mt-1 flex-wrap">
                      <p className="text-xs text-gray-400 font-mono">
                        Barcode: {product.qrCode}
                      </p>
                      {product.categoryName && (
                        <span 
                          className="text-xs px-2 py-0.5 rounded flex items-center gap-1"
                          style={{ 
                            backgroundColor: categories.find(c => c.id === product.categoryId)?.color + '20' || '#3B82F620',
                            color: categories.find(c => c.id === product.categoryId)?.color || '#3B82F6'
                          }}
                        >
                          <Tag className="h-3 w-3" />
                          {product.categoryName}
                        </span>
                      )}
                      {product.price && (
                        <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded">
                          ${product.price.toFixed(2)}
                        </span>
                      )}
                      {product.quantity !== undefined && (
                        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded">
                          Qty: {product.quantity}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => handleRemoveProductClick(product)}
                    className="text-red-600 hover:text-red-800 text-sm font-medium"
                  >
                    Remove
                  </button>
                </div>
              ))
            )}
          </div>

          {removedProducts.length > 0 && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <h3 className="text-sm font-medium text-gray-900 mb-3">Recently Removed</h3>
              <div className="space-y-2">
                {removedProducts.slice(0, 3).map((product) => (
                  <div key={product.id} className="flex items-center space-x-3 p-2 bg-gray-50 rounded">
                    {product.imageUrl && (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="h-8 w-8 object-cover rounded"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-600 truncate">{product.name}</p>
                    </div>
                    <span className="text-xs text-red-600">Removed</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Product Removal Section */}
      <div className="mt-8">
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Remove Product</h2>
          <p className="text-gray-600 mb-4">Remove products by scanning QR code or entering manually</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Remove by QR Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={manualRemoveQrCode}
                  onChange={(e) => setManualRemoveQrCode(e.target.value)}
                  className="input-field flex-1 font-mono"
                  placeholder="Enter QR code manually"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      handleManualRemove();
                    }
                  }}
                />
                <button
                  onClick={handleManualRemove}
                  disabled={!manualRemoveQrCode.trim() || loading}
                  className="btn-secondary flex items-center gap-2 disabled:opacity-50"
                >
                  Remove
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Scan QR Code
              </label>
          <button
            onClick={() => setRemovalScannerActive(true)}
                className="btn-secondary flex items-center gap-2 w-full"
          >
            <QrCode className="h-4 w-4" />
            Scan QR Code to Remove
          </button>
            </div>
          </div>
        </div>
      </div>

      {/* QR Scanner Modal */}
      {scannerActive && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Scan QR Code</h3>
            <div className="aspect-square bg-gray-100 rounded-lg flex items-center justify-center mb-4">
              <p className="text-gray-500">QR Scanner would be implemented here</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setScannerActive(false)}
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
              <button
                onClick={() => handleQRScan('MOCK_QR_CODE')}
                className="btn-primary flex-1"
              >
                Use Mock Code
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Removal QR Scanner Modal */}
      {removalScannerActive && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Scan QR Code to Remove Product</h3>
            <div className="aspect-square bg-gray-100 rounded-lg flex items-center justify-center mb-4">
              <p className="text-gray-500">QR Scanner would be implemented here</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setRemovalScannerActive(false)}
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
              <div className="flex gap-2">
                <button
                  onClick={() => handleRemovalQRScan('PROD001')}
                  className="btn-primary flex-1"
                >
                  Mock PROD001
                </button>
                <button
                  onClick={() => handleRemovalQRScan('PROD002')}
                  className="btn-primary flex-1"
                >
                  Mock PROD002
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Product Confirmation Modal */}
      {scannedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Product Found</h3>
            
            <div className="space-y-4">
              <div className="flex items-center space-x-4 p-4 border border-gray-200 rounded-lg">
                {scannedProduct.imageUrl && (
                  <img
                    src={scannedProduct.imageUrl}
                    alt={scannedProduct.name}
                    className="h-16 w-16 object-cover rounded"
                  />
                )}
                <div className="flex-1">
                  <h4 className="text-sm font-medium text-gray-900">{scannedProduct.name}</h4>
                  <p className="text-sm text-gray-500">{scannedProduct.description}</p>
                  <p className="text-xs text-gray-400">QR: {scannedProduct.qrCode}</p>
                </div>
              </div>
            </div>
            
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setScannedProduct(null);
                  setRemovalScannerActive(false);
                }}
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmRemoval}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex-1"
              >
                Remove Product
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Remove Confirmation Dialog */}
      {showRemoveConfirmation && productToRemove && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Confirm Product Removal</h3>
            
            <div className="space-y-4">
              <div className="flex items-center space-x-4 p-4 border border-gray-200 rounded-lg">
                {productToRemove.imageUrl && (
                  <img
                    src={productToRemove.imageUrl}
                    alt={productToRemove.name}
                    className="h-16 w-16 object-cover rounded"
                  />
                )}
                <div className="flex-1">
                  <h4 className="text-sm font-medium text-gray-900">{productToRemove.name}</h4>
                  <p className="text-sm text-gray-500">{productToRemove.description}</p>
                  <p className="text-xs text-gray-400 font-mono">QR: {productToRemove.qrCode}</p>
                  {productToRemove.price && (
                    <p className="text-xs text-gray-500 mt-1">Price: ${productToRemove.price.toFixed(2)}</p>
                  )}
                  {productToRemove.quantity !== undefined && (
                    <p className="text-xs text-gray-500">Quantity: {productToRemove.quantity}</p>
                  )}
                </div>
              </div>
              
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <p className="text-sm text-yellow-800">
                  <strong>Warning:</strong> Are you sure you want to remove this product? This will mark the product as removed and it will no longer appear in your active inventory.
                </p>
              </div>
            </div>
            
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowRemoveConfirmation(false);
                  setProductToRemove(null);
                  setScannedProduct(null);
                  setManualRemoveQrCode('');
                }}
                className="btn-secondary flex-1"
                disabled={loading}
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmRemoveProduct}
                disabled={loading}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Removing...' : 'Yes, Remove Product'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Category Management Section */}
      <div className="mt-8">
        <div className="card">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900">Categories</h2>
            <button
              onClick={() => {
                setEditingCategory(null);
                setNewCategory({ name: '', description: '', color: '#3B82F6' });
                setShowCategoryModal(true);
              }}
              className="btn-primary flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Add Category
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.length === 0 ? (
              <p className="text-gray-500 col-span-full text-center py-8">No categories yet. Create one to organize your products!</p>
            ) : (
              categories.map((category) => (
                <div
                  key={category.id}
                  className="p-4 border border-gray-200 rounded-lg hover:border-gray-300 transition-colors"
                  style={{ borderLeftColor: category.color || '#3B82F6', borderLeftWidth: '4px' }}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900 mb-1">{category.name}</h3>
                      {category.description && (
                        <p className="text-sm text-gray-500 mb-2">{category.description}</p>
                      )}
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-400">
                          {category.productCount || 0} product{category.productCount !== 1 ? 's' : ''}
                        </span>
                        {category.color && (
                          <span
                            className="w-4 h-4 rounded-full border border-gray-300"
                            style={{ backgroundColor: category.color }}
                          />
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => openEditCategory(category)}
                        className="text-blue-600 hover:text-blue-800 p-1"
                        title="Edit"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteCategory(category.id)}
                        className="text-red-600 hover:text-red-800 p-1"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Category Modal */}
      {showCategoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              {editingCategory ? 'Edit Category' : 'Add New Category'}
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Category Name *
                </label>
                <input
                  type="text"
                  value={newCategory.name}
                  onChange={(e) => setNewCategory(prev => ({ ...prev, name: e.target.value }))}
                  className="input-field"
                  placeholder="Enter category name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={newCategory.description}
                  onChange={(e) => setNewCategory(prev => ({ ...prev, description: e.target.value }))}
                  className="input-field"
                  rows={3}
                  placeholder="Enter category description"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Color
                </label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={newCategory.color}
                    onChange={(e) => setNewCategory(prev => ({ ...prev, color: e.target.value }))}
                    className="h-10 w-20 rounded border border-gray-300 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={newCategory.color}
                    onChange={(e) => setNewCategory(prev => ({ ...prev, color: e.target.value }))}
                    className="input-field flex-1 font-mono"
                    placeholder="#3B82F6"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowCategoryModal(false);
                  setEditingCategory(null);
                  setNewCategory({ name: '', description: '', color: '#3B82F6' });
                }}
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
              <button
                onClick={editingCategory ? handleUpdateCategory : handleCreateCategory}
                className="btn-primary flex-1"
              >
                {editingCategory ? 'Update' : 'Create'} Category
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductManagement;
