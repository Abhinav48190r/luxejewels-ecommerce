import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import Modal from '../../components/common/Modal';
import ImageUpload from '../../components/common/ImageUpload';
import {
  Plus, Edit, Trash2, Search, Filter, ChevronLeft, ChevronRight,
  Eye, EyeOff, Star, TrendingUp, Package, Copy, RefreshCw, Check, X
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedSort, setSelectedSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [meta, setMeta] = useState({});
  const [selectedIds, setSelectedIds] = useState([]);
  const [showFilters, setShowFilters] = useState(false);

  const emptyForm = {
    name: '', description: '', shortDescription: '', categoryId: '', brand: 'LuxeJewels',
    material: '', gender: 'women', basePrice: '', compareAtPrice: '', discount: 0,
    isFeatured: false, isBestSeller: false, isNewArrival: false, isActive: true,
    metalType: '', metalPurity: '', metalKarat: '', metalColor: '', metalWeight: '', metalFinish: '',
    stoneType: '', stoneShape: '', stoneCut: '', stoneColor: '', stoneColorGrade: '', stoneClarity: '',
    stoneCarat: '', totalCaratWeight: '', stoneCount: '', stoneSetting: '', stonePolish: '', stoneSymmetry: '',
    certification: '', certificationNo: '', certificationUrl: '', certificationDate: '', hallmark: '',
    dimensions: '', size: '', length: '', width: '', height: '', thickness: '', weight: '',
    careInstructions: '', warranty: '', madeIn: '',
    variants: [{ sku: '', price: '', compareAtPrice: '', stockQuantity: 0, size: '', metalType: '' }],
    images: [], collectionIds: []
  };

  const [formData, setFormData] = useState(emptyForm);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 500);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    loadCategories();
    loadCollections();
  }, []);

  useEffect(() => {
    loadProducts();
  }, [debouncedSearch, selectedCategory, selectedStatus, selectedSort, page]);

  const loadCategories = async () => {
    try {
      const r = await adminService.getCategories();
      if (r.success) setCategories(r.data);
    } catch (e) { console.error(e); }
  };

  const loadCollections = async () => {
    try {
      const r = await adminService.getCollections();
      if (r.success) setCollections(r.data);
    } catch (e) { console.error(e); }
  };

  const loadProducts = async () => {
    try {
      setLoading(true);
      const r = await adminService.getProducts({
        page, limit,
        search: debouncedSearch || undefined,
        category: selectedCategory || undefined,
        isActive: selectedStatus || undefined,
        sort: selectedSort
      });
      if (r.success) {
        setProducts(r.data);
        setMeta(r.meta || {});
      }
    } catch (e) {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData(emptyForm);
    setEditingProduct(null);
  };

  const handleAdd = () => {
    resetForm();
    setShowModal(true);
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name || '',
      description: product.description || '',
      shortDescription: product.shortDescription || '',
      categoryId: product.categoryId || '',
      brand: product.brand || 'LuxeJewels',
      material: product.material || '',
      gender: product.gender || 'women',
      basePrice: product.basePrice || '',
      compareAtPrice: product.compareAtPrice || '',
      discount: product.discount || 0,
      isFeatured: product.isFeatured || false,
      isBestSeller: product.isBestSeller || false,
      isNewArrival: product.isNewArrival || false,
      isActive: product.isActive !== false,
      metalType: product.metalType || '',
      metalPurity: product.metalPurity || '',
      metalKarat: product.metalKarat || '',
      metalColor: product.metalColor || '',
      metalWeight: product.metalWeight || '',
      metalFinish: product.metalFinish || '',
      stoneType: product.stoneType || '',
      stoneShape: product.stoneShape || '',
      stoneCut: product.stoneCut || '',
      stoneColor: product.stoneColor || '',
      stoneColorGrade: product.stoneColorGrade || '',
      stoneClarity: product.stoneClarity || '',
      stoneCarat: product.stoneCarat || '',
      totalCaratWeight: product.totalCaratWeight || '',
      stoneCount: product.stoneCount || '',
      stoneSetting: product.stoneSetting || '',
      stonePolish: product.stonePolish || '',
      stoneSymmetry: product.stoneSymmetry || '',
      certification: product.certification || '',
      certificationNo: product.certificationNo || '',
      certificationUrl: product.certificationUrl || '',
      certificationDate: product.certificationDate
        ? new Date(product.certificationDate).toISOString().split('T')[0] : '',
      hallmark: product.hallmark || '',
      dimensions: product.dimensions || '',
      size: product.size || '',
      length: product.length || '',
      width: product.width || '',
      height: product.height || '',
      thickness: product.thickness || '',
      weight: product.weight || '',
      careInstructions: product.careInstructions || '',
      warranty: product.warranty || '',
      madeIn: product.madeIn || '',
      variants: product.variants?.length > 0
        ? product.variants.map((v) => ({
            id: v.id, sku: v.sku || '', price: v.price || '', compareAtPrice: v.compareAtPrice || '',
            stockQuantity: v.stockQuantity || 0, size: v.size || '', metalType: v.metalType || ''
          }))
        : [{ sku: '', price: '', compareAtPrice: '', stockQuantity: 0, size: '', metalType: '' }],
      images: product.images?.length > 0
        ? product.images.map((img, i) => ({
            id: img.id, url: img.url || '', publicId: img.publicId || null,
            altText: img.altText || '', isPrimary: img.isPrimary || i === 0, sortOrder: img.sortOrder || i
          }))
        : [],
      collectionIds: product.collections?.map((c) => c.collection?.id || c.collectionId) || []
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product? (It will be deactivated)')) return;
    try {
      const r = await adminService.deleteProduct(id);
      if (r.success) {
        toast.success('Product deleted');
        loadProducts();
      }
    } catch (e) { toast.error('Failed to delete'); }
  };

  const handleToggleActive = async (product) => {
    try {
      const r = await adminService.updateProduct(product.id, { isActive: !product.isActive });
      if (r.success) {
        toast.success(product.isActive ? 'Deactivated' : 'Activated');
        loadProducts();
      }
    } catch (e) { toast.error('Failed to update'); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (!formData.name.trim()) { toast.error('Name is required'); setSaving(false); return; }
      if (!formData.categoryId) { toast.error('Category is required'); setSaving(false); return; }
      if (!formData.basePrice || parseFloat(formData.basePrice) <= 0) {
        toast.error('Valid base price required'); setSaving(false); return;
      }

      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        shortDescription: formData.shortDescription.trim() || null,
        categoryId: formData.categoryId,
        brand: formData.brand || null,
        material: formData.material || null,
        gender: formData.gender || null,
        basePrice: parseFloat(formData.basePrice),
        compareAtPrice: formData.compareAtPrice ? parseFloat(formData.compareAtPrice) : null,
        discount: parseFloat(formData.discount) || 0,
        isFeatured: formData.isFeatured,
        isBestSeller: formData.isBestSeller,
        isNewArrival: formData.isNewArrival,
        isActive: formData.isActive,
        metalType: formData.metalType || null,
        metalPurity: formData.metalPurity || null,
        metalKarat: formData.metalKarat || null,
        metalColor: formData.metalColor || null,
        metalWeight: formData.metalWeight ? parseFloat(formData.metalWeight) : null,
        metalFinish: formData.metalFinish || null,
        stoneType: formData.stoneType || null,
        stoneShape: formData.stoneShape || null,
        stoneCut: formData.stoneCut || null,
        stoneColor: formData.stoneColor || null,
        stoneColorGrade: formData.stoneColorGrade || null,
        stoneClarity: formData.stoneClarity || null,
        stoneCarat: formData.stoneCarat ? parseFloat(formData.stoneCarat) : null,
        totalCaratWeight: formData.totalCaratWeight ? parseFloat(formData.totalCaratWeight) : null,
        stoneCount: formData.stoneCount ? parseInt(formData.stoneCount) : null,
        stoneSetting: formData.stoneSetting || null,
        stonePolish: formData.stonePolish || null,
        stoneSymmetry: formData.stoneSymmetry || null,
        certification: formData.certification || null,
        certificationNo: formData.certificationNo || null,
        certificationUrl: formData.certificationUrl || null,
        certificationDate: formData.certificationDate ? new Date(formData.certificationDate) : null,
        hallmark: formData.hallmark || null,
        dimensions: formData.dimensions || null,
        size: formData.size || null,
        length: formData.length || null,
        width: formData.width || null,
        height: formData.height || null,
        thickness: formData.thickness || null,
        weight: formData.weight ? parseFloat(formData.weight) : null,
        careInstructions: formData.careInstructions || null,
        warranty: formData.warranty || null,
        madeIn: formData.madeIn || null,
        collectionIds: formData.collectionIds
      };

      const validVariants = formData.variants
        .filter((v) => v.sku && v.sku.trim())
        .map((v) => ({
          sku: v.sku.trim(),
          price: parseFloat(v.price) || parseFloat(formData.basePrice),
          compareAtPrice: v.compareAtPrice ? parseFloat(v.compareAtPrice) : null,
          stockQuantity: parseInt(v.stockQuantity) || 0,
          size: v.size || null,
          metalType: v.metalType || null
        }));

      const validImages = formData.images
        .filter((img) => img.url && img.url.trim())
        .map((img, idx) => ({
          url: img.url.trim(),
          publicId: img.publicId || null,
          altText: img.altText?.trim() || null,
          isPrimary: img.isPrimary,
          sortOrder: idx
        }));

      if (validVariants.length > 0) payload.variants = validVariants;
      if (validImages.length > 0) payload.images = validImages;

      const response = editingProduct
        ? await adminService.updateProduct(editingProduct.id, payload)
        : await adminService.createProduct(payload);

      if (response.success) {
        toast.success(editingProduct ? 'Product updated' : 'Product created');
        setShowModal(false);
        resetForm();
        loadProducts();
      } else {
        toast.error(response.message || 'Operation failed');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed');
    } finally {
      setSaving(false);
    }
  };

  const addVariant = () => setFormData((p) => ({
    ...p, variants: [...p.variants, { sku: '', price: p.basePrice, compareAtPrice: '', stockQuantity: 0, size: '', metalType: '' }]
  }));

  const removeVariant = (i) => setFormData((p) => ({ ...p, variants: p.variants.filter((_, idx) => idx !== i) }));

  const updateVariant = (i, field, value) => setFormData((p) => ({
    ...p, variants: p.variants.map((v, idx) => idx === i ? { ...v, [field]: value } : v)
  }));

  const toggleCollection = (id) => setFormData((p) => ({
    ...p, collectionIds: p.collectionIds.includes(id)
      ? p.collectionIds.filter((x) => x !== id)
      : [...p.collectionIds, id]
  }));

  const toggleSelectAll = () => {
    if (selectedIds.length === products.length) setSelectedIds([]);
    else setSelectedIds(products.map((p) => p.id));
  };

  const toggleSelect = (id) => setSelectedIds((prev) =>
    prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
  );

  const handleBulkAction = async (action) => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Apply "${action}" to ${selectedIds.length} products?`)) return;
    try {
      for (const id of selectedIds) {
        if (action === 'activate') await adminService.updateProduct(id, { isActive: true });
        else if (action === 'deactivate') await adminService.updateProduct(id, { isActive: false });
        else if (action === 'delete') await adminService.deleteProduct(id);
      }
      toast.success(`Bulk ${action} done`);
      setSelectedIds([]);
      loadProducts();
    } catch (e) { toast.error('Bulk action failed'); }
  };

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-500 mb-3">
            Catalog
          </p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-ink-900">
            Products
          </h1>
          <p className="text-taupe-500 mt-2">
            {meta.total || 0} {meta.total === 1 ? 'product' : 'products'} in catalog
          </p>
        </div>
        <button onClick={handleAdd} className="btn btn-primary self-start md:self-auto">
          <Plus size={16} />
          Add Product
        </button>
      </div>

      {/* Toolbar */}
      <div className="bg-white p-5 mb-6">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-taupe-400" size={16} />
            <input
              type="text"
              placeholder="Search products, SKUs, brands..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full pl-11 pr-4 py-3 bg-ivory-100 border border-taupe-200 text-sm
                         focus:outline-none focus:border-gold-500 transition-colors"
            />
          </div>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className="lg:hidden flex items-center justify-center gap-2 px-5 py-3 border border-taupe-200 text-sm"
          >
            <Filter size={16} />
            Filters
          </button>

          <div className={`lg:flex gap-3 ${showFilters ? 'flex flex-col' : 'hidden'}`}>
            <select
              value={selectedCategory}
              onChange={(e) => { setSelectedCategory(e.target.value); setPage(1); }}
              className="px-4 py-3 border border-taupe-200 text-sm bg-white focus:outline-none focus:border-gold-500 cursor-pointer"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>{c.name}</option>
              ))}
            </select>
            <select
              value={selectedStatus}
              onChange={(e) => { setSelectedStatus(e.target.value); setPage(1); }}
              className="px-4 py-3 border border-taupe-200 text-sm bg-white focus:outline-none focus:border-gold-500 cursor-pointer"
            >
              <option value="">All Status</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
            <select
              value={selectedSort}
              onChange={(e) => setSelectedSort(e.target.value)}
              className="px-4 py-3 border border-taupe-200 text-sm bg-white focus:outline-none focus:border-gold-500 cursor-pointer"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name-asc">A → Z</option>
              <option value="name-desc">Z → A</option>
            </select>
          </div>
        </div>

        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 mt-5 pt-5 border-t border-taupe-100">
            <span className="text-xs uppercase tracking-[0.15em] font-semibold text-taupe-500">
              {selectedIds.length} selected
            </span>
            <button
              onClick={() => handleBulkAction('activate')}
              className="text-xs px-4 py-2 bg-sage-100 text-sage-600 hover:bg-sage-500 hover:text-white transition-colors uppercase tracking-[0.15em] font-semibold"
            >
              Activate
            </button>
            <button
              onClick={() => handleBulkAction('deactivate')}
              className="text-xs px-4 py-2 bg-gold-100 text-gold-700 hover:bg-gold-500 hover:text-white transition-colors uppercase tracking-[0.15em] font-semibold"
            >
              Deactivate
            </button>
            <button
              onClick={() => handleBulkAction('delete')}
              className="text-xs px-4 py-2 bg-blush-100 text-blush-500 hover:bg-blush-500 hover:text-white transition-colors uppercase tracking-[0.15em] font-semibold"
            >
              Delete
            </button>
            <button
              onClick={() => setSelectedIds([])}
              className="text-xs text-taupe-500 hover:text-ink-900 ml-auto"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center items-center py-20 bg-white">
          <Loader size="lg" />
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white p-16 text-center">
          <Package size={48} className="text-taupe-300 mx-auto mb-6" strokeWidth={1.5} />
          <h2 className="font-serif text-2xl text-ink-900 mb-3">No products found</h2>
          <p className="text-taupe-500 mb-8">Try adjusting your filters or add a new product.</p>
          <button onClick={handleAdd} className="btn btn-primary inline-flex">
            <Plus size={16} />
            Add Product
          </button>
        </div>
      ) : (
        <div className="bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px]">
              <thead>
                <tr className="border-b border-taupe-100">
                  <th className="w-12 px-5 py-4">
                    <input
                      type="checkbox"
                      checked={selectedIds.length === products.length && products.length > 0}
                      onChange={toggleSelectAll}
                      className="rounded border-taupe-300 text-gold-500 focus:ring-gold-500"
                    />
                  </th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-taupe-500">Product</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-taupe-500">Category</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-taupe-500">Price</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-taupe-500">Stock</th>
                  <th className="text-left px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-taupe-500">Status</th>
                  <th className="text-right px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-taupe-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-taupe-100">
                {products.map((product) => (
                  <tr key={product.id} className="hover:bg-ivory-100/50 transition-colors">
                    <td className="px-5 py-4">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(product.id)}
                        onChange={() => toggleSelect(product.id)}
                        className="rounded border-taupe-300 text-gold-500 focus:ring-gold-500"
                      />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-ivory-200 overflow-hidden flex-shrink-0">
                          {product.images?.[0]?.url ? (
                            <img src={product.images[0].url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Package size={16} className="text-taupe-400" strokeWidth={1.5} />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-ink-900 text-sm truncate max-w-[240px]">
                            {product.name}
                          </p>
                          <p className="text-[10px] font-mono text-taupe-500 mt-0.5">
                            {product.variants?.[0]?.sku || 'No SKU'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm text-taupe-600">{product.category?.name || '—'}</td>
                    <td className="px-5 py-4">
                      <p className="font-serif text-base text-ink-900">
                        ₹{parseFloat(product.basePrice).toLocaleString('en-IN')}
                      </p>
                      {product.compareAtPrice && (
                        <p className="text-xs text-taupe-400 line-through">
                          ₹{parseFloat(product.compareAtPrice).toLocaleString('en-IN')}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`text-sm font-medium ${
                        (product.variants?.[0]?.stockQuantity || 0) <= 5 ? 'text-blush-500' : 'text-sage-600'
                      }`}>
                        {product.variants?.[0]?.stockQuantity || 0}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <button
                        onClick={() => handleToggleActive(product)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 text-[10px] uppercase tracking-[0.15em] font-semibold transition-colors ${
                          product.isActive
                            ? 'bg-sage-100 text-sage-600 hover:bg-sage-500 hover:text-white'
                            : 'bg-taupe-100 text-taupe-500 hover:bg-taupe-500 hover:text-white'
                        }`}
                      >
                        {product.isActive ? <Eye size={10} /> : <EyeOff size={10} />}
                        {product.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleEdit(product)}
                          className="p-2 text-taupe-500 hover:text-gold-600 hover:bg-gold-50 transition-colors"
                          title="Edit"
                        >
                          <Edit size={15} />
                        </button>
                        <button
                          onClick={() => handleDelete(product.id)}
                          className="p-2 text-taupe-500 hover:text-blush-500 hover:bg-blush-100/40 transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-4 border-t border-taupe-100">
              <p className="text-xs text-taupe-500">
                Showing {((page - 1) * limit) + 1}–{Math.min(page * limit, meta.total)} of {meta.total}
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-2 border border-taupe-200 hover:bg-ivory-100 transition-colors disabled:opacity-30"
                >
                  <ChevronLeft size={14} />
                </button>
                <span className="px-3 text-xs text-taupe-500">
                  {page} / {meta.totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                  disabled={page === meta.totalPages}
                  className="p-2 border border-taupe-200 hover:bg-ivory-100 transition-colors disabled:opacity-30"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal — same as before */}
      <Modal
        isOpen={showModal}
        onClose={() => { setShowModal(false); resetForm(); }}
        title={editingProduct ? 'Edit Product' : 'Add New Product'}
        size="xl"
      >
        <form onSubmit={handleSubmit} className="space-y-6 max-h-[75vh] overflow-y-auto pr-2">
          {/* Basic Info */}
          <div className="bg-ivory-100 p-5">
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.24em] text-taupe-500 mb-5">
              Basic Information
            </h3>
            <div className="space-y-4">
              <div>
                <label className="label-lux">Product Name *</label>
                <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="input-lux" required />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label-lux">Category *</label>
                  <select value={formData.categoryId} onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })} className="input-lux bg-white" required>
                    <option value="">Select</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label-lux">Brand</label>
                  <input type="text" value={formData.brand} onChange={(e) => setFormData({ ...formData, brand: e.target.value })} className="input-lux" />
                </div>
              </div>

              <div>
                <label className="label-lux">Description *</label>
                <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={3} className="input-lux resize-none" required />
              </div>

              <div>
                <label className="label-lux">Short Description</label>
                <input type="text" value={formData.shortDescription} onChange={(e) => setFormData({ ...formData, shortDescription: e.target.value })} className="input-lux" />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="label-lux">Base Price *</label>
                  <input type="number" value={formData.basePrice} onChange={(e) => setFormData({ ...formData, basePrice: e.target.value })} className="input-lux" required />
                </div>
                <div>
                  <label className="label-lux">Compare Price</label>
                  <input type="number" value={formData.compareAtPrice} onChange={(e) => setFormData({ ...formData, compareAtPrice: e.target.value })} className="input-lux" />
                </div>
                <div>
                  <label className="label-lux">Discount %</label>
                  <input type="number" value={formData.discount} onChange={(e) => setFormData({ ...formData, discount: e.target.value })} className="input-lux" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="label-lux">Gender</label>
                  <select value={formData.gender} onChange={(e) => setFormData({ ...formData, gender: e.target.value })} className="input-lux bg-white">
                    <option value="women">Women</option>
                    <option value="men">Men</option>
                    <option value="unisex">Unisex</option>
                  </select>
                </div>
                <div>
                  <label className="label-lux">Material</label>
                  <input type="text" value={formData.material} onChange={(e) => setFormData({ ...formData, material: e.target.value })} className="input-lux" />
                </div>
                <div>
                  <label className="label-lux">Made In</label>
                  <input type="text" value={formData.madeIn} onChange={(e) => setFormData({ ...formData, madeIn: e.target.value })} className="input-lux" />
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-2">
                {[
                  { key: 'isActive', label: 'Active' },
                  { key: 'isFeatured', label: 'Featured' },
                  { key: 'isBestSeller', label: 'Best Seller' },
                  { key: 'isNewArrival', label: 'New Arrival' }
                ].map(({ key, label }) => (
                  <label key={key} className="flex items-center gap-2 cursor-pointer">
                    <span className={`w-4 h-4 border flex items-center justify-center transition-colors ${
                      formData[key] ? 'border-gold-500 bg-gold-500' : 'border-taupe-300'
                    }`}>
                      {formData[key] && <Check size={10} className="text-white" strokeWidth={3} />}
                    </span>
                    <input type="checkbox" checked={formData[key]} onChange={(e) => setFormData({ ...formData, [key]: e.target.checked })} className="hidden" />
                    <span className="text-sm text-taupe-600">{label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Metal */}
          <div className="bg-ivory-100 p-5">
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.24em] text-taupe-500 mb-5">Metal</h3>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="label-lux">Type</label>
                <select value={formData.metalType} onChange={(e) => setFormData({ ...formData, metalType: e.target.value })} className="input-lux bg-white">
                  <option value="">Select</option>
                  {['Gold', 'Silver', 'Platinum', 'Rose Gold', 'White Gold', 'Yellow Gold', 'Steel'].map(m => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="label-lux">Karat</label>
                <select value={formData.metalKarat} onChange={(e) => setFormData({ ...formData, metalKarat: e.target.value, metalPurity: e.target.value })} className="input-lux bg-white">
                  <option value="">Select</option>
                  {['14K', '18K', '22K', '24K', '950 Platinum', '925 Silver', '316L Steel'].map(k => <option key={k}>{k}</option>)}
                </select>
              </div>
              <div>
                <label className="label-lux">Color</label>
                <input type="text" value={formData.metalColor} onChange={(e) => setFormData({ ...formData, metalColor: e.target.value })} className="input-lux" />
              </div>
              <div>
                <label className="label-lux">Weight (g)</label>
                <input type="number" value={formData.metalWeight} onChange={(e) => setFormData({ ...formData, metalWeight: e.target.value })} className="input-lux" step="0.001" />
              </div>
              <div>
                <label className="label-lux">Finish</label>
                <input type="text" value={formData.metalFinish} onChange={(e) => setFormData({ ...formData, metalFinish: e.target.value })} className="input-lux" />
              </div>
              <div>
                <label className="label-lux">Hallmark</label>
                <input type="text" value={formData.hallmark} onChange={(e) => setFormData({ ...formData, hallmark: e.target.value })} className="input-lux" />
              </div>
            </div>
          </div>

          {/* Stone */}
          <div className="bg-ivory-100 p-5">
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.24em] text-taupe-500 mb-5">Stone — 4Cs</h3>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="label-lux">Type</label>
                <select value={formData.stoneType} onChange={(e) => setFormData({ ...formData, stoneType: e.target.value })} className="input-lux bg-white">
                  <option value="">Select</option>
                  {['Diamond', 'Sapphire', 'Ruby', 'Emerald', 'Pearl', 'Amethyst', 'Topaz', 'Opal'].map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="label-lux">Shape</label>
                <select value={formData.stoneShape} onChange={(e) => setFormData({ ...formData, stoneShape: e.target.value })} className="input-lux bg-white">
                  <option value="">Select</option>
                  {['Round', 'Princess', 'Oval', 'Emerald', 'Pear', 'Cushion', 'Marquise', 'Heart'].map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="label-lux">Cut</label>
                <select value={formData.stoneCut} onChange={(e) => setFormData({ ...formData, stoneCut: e.target.value })} className="input-lux bg-white">
                  <option value="">Select</option>
                  {['Excellent', 'Very Good', 'Good', 'Fair'].map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="label-lux">Color</label>
                <input type="text" value={formData.stoneColorGrade} onChange={(e) => setFormData({ ...formData, stoneColorGrade: e.target.value })} className="input-lux" placeholder="D-F (Colorless)" />
              </div>
              <div>
                <label className="label-lux">Clarity</label>
                <select value={formData.stoneClarity} onChange={(e) => setFormData({ ...formData, stoneClarity: e.target.value })} className="input-lux bg-white">
                  <option value="">Select</option>
                  {['FL', 'IF', 'VVS1', 'VVS2', 'VS1', 'VS2', 'SI1', 'SI2', 'AAA'].map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="label-lux">Carat</label>
                <input type="number" value={formData.stoneCarat} onChange={(e) => setFormData({ ...formData, stoneCarat: e.target.value })} className="input-lux" step="0.01" />
              </div>
              <div>
                <label className="label-lux">Stone Count</label>
                <input type="number" value={formData.stoneCount} onChange={(e) => setFormData({ ...formData, stoneCount: e.target.value })} className="input-lux" min="1" />
              </div>
              <div>
                <label className="label-lux">Setting</label>
                <input type="text" value={formData.stoneSetting} onChange={(e) => setFormData({ ...formData, stoneSetting: e.target.value })} className="input-lux" />
              </div>
              <div>
                <label className="label-lux">Symmetry</label>
                <input type="text" value={formData.stoneSymmetry} onChange={(e) => setFormData({ ...formData, stoneSymmetry: e.target.value })} className="input-lux" />
              </div>
            </div>
          </div>

          {/* Certification */}
          <div className="bg-ivory-100 p-5">
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.24em] text-taupe-500 mb-5">Certification</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label-lux">Authority</label>
                <select value={formData.certification} onChange={(e) => setFormData({ ...formData, certification: e.target.value })} className="input-lux bg-white">
                  <option value="">Select</option>
                  {['IGI', 'GIA', 'HRD', 'AGS', 'SGL'].map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="label-lux">Certificate No.</label>
                <input type="text" value={formData.certificationNo} onChange={(e) => setFormData({ ...formData, certificationNo: e.target.value })} className="input-lux" />
              </div>
              <div>
                <label className="label-lux">Verify URL</label>
                <input type="url" value={formData.certificationUrl} onChange={(e) => setFormData({ ...formData, certificationUrl: e.target.value })} className="input-lux" />
              </div>
              <div>
                <label className="label-lux">Issue Date</label>
                <input type="date" value={formData.certificationDate} onChange={(e) => setFormData({ ...formData, certificationDate: e.target.value })} className="input-lux" />
              </div>
            </div>
          </div>

          {/* Images */}
          <div className="bg-ivory-100 p-5">
            <ImageUpload
              folder="products"
              multiple={true}
              maxFiles={8}
              label="Product Images"
              currentImages={formData.images}
              onUploadMultiple={(newImages) => {
                if (newImages.length === 0) return;
                setFormData((prev) => ({ ...prev, images: [...prev.images, ...newImages] }));
              }}
            />
          </div>

          {/* Variants */}
          <div className="bg-ivory-100 p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[10px] font-semibold uppercase tracking-[0.24em] text-taupe-500">
                Variants
              </h3>
              <button type="button" onClick={addVariant} className="text-xs text-gold-600 hover:text-gold-700 font-semibold flex items-center gap-1">
                <Plus size={12} /> Add
              </button>
            </div>
            <div className="space-y-3">
              {formData.variants.map((v, i) => (
                <div key={i} className="bg-white p-4 border border-taupe-200">
                  <div className="grid grid-cols-5 gap-2">
                    <input type="text" value={v.sku} onChange={(e) => updateVariant(i, 'sku', e.target.value)} placeholder="SKU *" className="input-lux text-sm" />
                    <input type="number" value={v.price} onChange={(e) => updateVariant(i, 'price', e.target.value)} placeholder="Price" className="input-lux text-sm" />
                    <input type="number" value={v.stockQuantity} onChange={(e) => updateVariant(i, 'stockQuantity', e.target.value)} placeholder="Stock" className="input-lux text-sm" />
                    <input type="text" value={v.size} onChange={(e) => updateVariant(i, 'size', e.target.value)} placeholder="Size" className="input-lux text-sm" />
                    {formData.variants.length > 1 && (
                      <button type="button" onClick={() => removeVariant(i)} className="text-blush-500 hover:bg-blush-100/40 transition-colors">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Collections */}
          {collections.length > 0 && (
            <div className="bg-ivory-100 p-5">
              <h3 className="text-[10px] font-semibold uppercase tracking-[0.24em] text-taupe-500 mb-4">
                Collections
              </h3>
              <div className="flex flex-wrap gap-2">
                {collections.map((c) => {
                  const active = formData.collectionIds.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleCollection(c.id)}
                      className={`px-4 py-2 text-xs uppercase tracking-[0.15em] font-semibold transition-colors ${
                        active
                          ? 'bg-ink-900 text-ivory-100'
                          : 'bg-white border border-taupe-200 text-taupe-600 hover:border-ink-900'
                      }`}
                    >
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-taupe-200 sticky bottom-0 bg-white">
            <button type="button" onClick={() => { setShowModal(false); resetForm(); }} className="btn btn-outline">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving ? (
                <>
                  <RefreshCw size={14} className="animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Check size={14} />
                  {editingProduct ? 'Update' : 'Create'}
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminProducts;