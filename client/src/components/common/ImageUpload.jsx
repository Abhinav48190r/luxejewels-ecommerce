import { useState, useRef } from 'react';
import {
  Upload,
  X,
  Loader2,
  Image as ImageIcon,
  Link as LinkIcon
} from 'lucide-react';
import { uploadService } from '../../services/uploadService';
import toast from 'react-hot-toast';

const ImageUpload = ({
  folder = 'products',
  onUpload,
  onUploadMultiple,
  multiple = false,
  maxFiles = 8,
  currentImages = [],
  currentImage = null,
  label = 'Upload Image'
}) => {
  const [uploading, setUploading] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const fileInputRef = useRef(null);

  // ============================================
  // HANDLE FILE SELECT
  // ============================================
  const handleFileSelect = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (multiple && files.length + currentImages.length > maxFiles) {
      toast.error(`Maximum ${maxFiles} images allowed`);
      return;
    }

    // Validate size + type client-side
    for (const file of files) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} exceeds 5MB`);
        return;
      }
      if (!file.type.startsWith('image/')) {
        toast.error(`${file.name} is not an image`);
        return;
      }
    }

    setUploading(true);

    try {
      if (multiple) {
        const response = await uploadService.uploadMultiple(files, folder);
        if (response.success) {
          onUploadMultiple?.(response.data); // pass [{ url, publicId }, ...]
          toast.success(`${response.data.length} image(s) uploaded`);
        } else {
          toast.error(response.message || 'Upload failed');
        }
      } else {
        const response = await uploadService.uploadSingle(files[0], folder);
        if (response.success) {
          onUpload?.(response.data); // pass { url, publicId }
          toast.success('Image uploaded');
        } else {
          toast.error(response.message || 'Upload failed');
        }
      }
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // ============================================
  // ADD VIA URL
  // ============================================
  const handleAddUrl = () => {
    const url = urlInput.trim();
    if (!url) return;

    const payload = { url, publicId: null };
    if (multiple) onUploadMultiple?.([payload]);
    else onUpload?.(payload);

    setUrlInput('');
    setShowUrlInput(false);
  };

  // ============================================
  // DRAG & DROP
  // ============================================
  const handleDrop = (e) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) handleFileSelect({ target: { files } });
  };

  const handleDragOver = (e) => e.preventDefault();

  // ============================================
  // DELETE
  // ============================================
  const handleDelete = async (image) => {
    if (!window.confirm('Remove this image?')) return;
    try {
      if (image.publicId) {
        await uploadService.deleteImage(image.publicId);
      }
      toast.success('Image removed');
      // Parent should refresh list — trigger by passing empty to signal update
      onUploadMultiple?.([]);
    } catch (error) {
      toast.error('Failed to remove');
    }
  };

  // ============================================
  // RENDER — MULTIPLE
  // ============================================
  if (multiple) {
    return (
      <div className="space-y-3">
        {label && (
          <label className="block text-sm font-medium text-gray-700">{label}</label>
        )}

        {currentImages.length > 0 && (
          <div className="grid grid-cols-3 md:grid-cols-4 gap-3">
            {currentImages.map((img, index) => {
              const url = typeof img === 'string' ? img : img.url;
              const publicId = typeof img === 'object' ? img.publicId : null;
              return (
                <div key={index} className="relative group aspect-square">
                  <img
                    src={uploadService.getOptimizedUrl(url, 300)}
                    alt={`Upload ${index + 1}`}
                    className="w-full h-full object-cover rounded-lg border border-gray-200"
                  />
                  <button
                    type="button"
                    onClick={() => handleDelete({ url, publicId })}
                    className="absolute top-1 right-1 p-1.5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                    title="Delete"
                  >
                    <X size={12} />
                  </button>
                  {index === 0 && (
                    <span className="absolute bottom-1 left-1 bg-gold-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                      PRIMARY
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {currentImages.length < maxFiles && (
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-gray-300 rounded-lg p-5 text-center hover:border-gold-400 hover:bg-gold-50/30 transition-colors cursor-pointer"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileSelect}
              className="hidden"
            />
            {uploading ? (
              <div className="flex flex-col items-center py-1">
                <Loader2 size={24} className="text-gold-500 animate-spin mb-2" />
                <p className="text-xs text-gray-600">Uploading to Cloudinary...</p>
              </div>
            ) : (
              <div className="flex flex-col items-center py-1">
                <Upload size={24} className="text-gray-400 mb-2" />
                <p className="text-sm font-medium text-charcoal-700">
                  Click to upload or drag & drop
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  PNG, JPG, WebP, GIF · Max 5MB · {currentImages.length}/{maxFiles}
                </p>
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowUrlInput(!showUrlInput)}
          className="text-xs text-gold-600 hover:text-gold-700 flex items-center gap-1"
        >
          <LinkIcon size={12} />
          Or paste an image URL instead
        </button>

        {showUrlInput && (
          <div className="flex gap-2">
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://example.com/image.jpg"
              className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
            />
            <button
              type="button"
              onClick={handleAddUrl}
              className="px-4 py-2 bg-charcoal-800 text-white rounded-lg text-sm hover:bg-charcoal-900"
            >
              Add
            </button>
          </div>
        )}
      </div>
    );
  }

  // ============================================
  // RENDER — SINGLE
  // ============================================
  const currentUrl =
    typeof currentImage === 'string' ? currentImage : currentImage?.url;

  return (
    <div className="space-y-3">
      {label && (
        <label className="block text-sm font-medium text-gray-700">{label}</label>
      )}

      {currentUrl ? (
        <div className="relative group">
          <img
            src={uploadService.getOptimizedUrl(currentUrl, 600)}
            alt="Current"
            className="w-full h-48 object-cover rounded-lg border border-gray-200"
          />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 bg-white text-charcoal-800 rounded-lg text-xs font-semibold hover:bg-gray-100"
            >
              Change
            </button>
            <button
              type="button"
              onClick={() => onUpload?.({ url: '', publicId: null })}
              className="px-3 py-1.5 bg-red-500 text-white rounded-lg text-xs font-semibold hover:bg-red-600"
            >
              Remove
            </button>
          </div>
        </div>
      ) : (
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gold-400 hover:bg-gold-50/30 transition-colors cursor-pointer"
        >
          {uploading ? (
            <div className="flex flex-col items-center">
              <Loader2 size={28} className="text-gold-500 animate-spin mb-2" />
              <p className="text-sm text-gray-600">Uploading to Cloudinary...</p>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <ImageIcon size={32} className="text-gray-400 mb-2" />
              <p className="text-sm font-medium text-charcoal-700">Click to upload</p>
              <p className="text-xs text-gray-500 mt-1">PNG, JPG, WebP · Max 5MB</p>
            </div>
          )}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />

      {!currentUrl && (
        <button
          type="button"
          onClick={() => setShowUrlInput(!showUrlInput)}
          className="text-xs text-gold-600 hover:text-gold-700 flex items-center gap-1"
        >
          <LinkIcon size={12} />
          Or paste an image URL
        </button>
      )}

      {showUrlInput && !currentUrl && (
        <div className="flex gap-2">
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://example.com/image.jpg"
            className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
          />
          <button
            type="button"
            onClick={handleAddUrl}
            className="px-4 py-2 bg-charcoal-800 text-white rounded-lg text-sm hover:bg-charcoal-900"
          >
            Add
          </button>
        </div>
      )}
    </div>
  );
};

export default ImageUpload;