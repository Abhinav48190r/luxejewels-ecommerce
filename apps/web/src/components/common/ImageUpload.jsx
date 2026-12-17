import { useRef, useState } from 'react';
import { uploadService } from '../../services/uploadService';
import { Upload, X, Star, Loader2, Image as ImageIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import { ALT_TEXT_MAX, altTextProblem } from '@luxe/shared/images';

const ImageUpload = ({
  folder = 'products',
  multiple = false,
  maxFiles = 8,
  label = 'Upload Image',
  currentImages = [],
  onUpload,           // single upload callback
  onUploadMultiple,   // multiple upload callback
  onRemove,           // remove by index
  onSetPrimary,       // set primary by index
  onAltChange,        // (index, text): shows an alt text field under each image
  showAltErrors = false, // mark empty alt text fields (after a save attempt)
}) => {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const handleFiles = async (files) => {
    if (!files || files.length === 0) return;

    const fileList = Array.from(files);

    // Validate sizes (5 MB)
    const tooBig = fileList.find((f) => f.size > 5 * 1024 * 1024);
    if (tooBig) {
      toast.error(`"${tooBig.name}" is over 5 MB`);
      return;
    }

    // Validate types
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
    const badType = fileList.find((f) => !allowed.includes(f.type));
    if (badType) {
      toast.error(`"${badType.name}" is not a supported image`);
      return;
    }

    // Enforce max count
    if (multiple && currentImages.length + fileList.length > maxFiles) {
      toast.error(`Max ${maxFiles} images allowed`);
      return;
    }

    setUploading(true);
    try {
      if (multiple) {
        const res = await uploadService.uploadMultiple(fileList, folder);
        if (res.success && Array.isArray(res.data)) {
          onUploadMultiple?.(res.data);
          toast.success(`${res.data.length} image${res.data.length > 1 ? 's' : ''} uploaded`);
        } else {
          toast.error(res.message || 'Upload failed');
        }
      } else {
        const res = await uploadService.uploadSingle(fileList[0], folder);
        if (res.success && res.data) {
          onUpload?.(res.data);
          toast.success('Image uploaded');
        } else {
          toast.error(res.message || 'Upload failed');
        }
      }
    } catch (error) {
      const msg = error.response?.data?.message || 'Upload failed';
      toast.error(msg);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFiles(e.dataTransfer.files);
  };

  return (
    <div className="space-y-4">
      {label && (
        <label className="block text-xs font-semibold uppercase tracking-[0.24em] text-gold-500/80">
          {label}
        </label>
      )}

      {/* Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => !uploading && inputRef.current?.click()}
        className={`relative cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition-all duration-300 ${
          dragOver
            ? 'border-gold-400 bg-gold-400/5 shadow-gold-glow'
            : 'border-white/10 hover:border-gold-400/50 hover:bg-white/[0.02]'
        } ${uploading ? 'opacity-60 pointer-events-none' : ''}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple={multiple}
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />

        <div className="flex flex-col items-center gap-3">
          {uploading ? (
            <Loader2 size={32} className="text-gold-400 animate-spin" />
          ) : (
            <div className="w-14 h-14 rounded-full bg-gold-500/10 border border-gold-400/30 flex items-center justify-center">
              <Upload size={22} className="text-gold-400" strokeWidth={1.75} />
            </div>
          )}

          <div>
            <p className="text-sm text-obsidian-100 font-medium">
              {uploading
                ? 'Uploading...'
                : dragOver
                  ? 'Drop images here'
                  : 'Click to upload or drag & drop'}
            </p>
            <p className="text-xs text-obsidian-500 mt-1">
              JPEG, PNG, WebP, GIF · max 5 MB{multiple ? ` · up to ${maxFiles}` : ''}
            </p>
          </div>
        </div>
      </div>

      {/* Current Images Grid */}
      {currentImages.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {currentImages.map((img, idx) => (
            <div key={img.id || img.url || idx} className="space-y-1.5">
            <div className="relative group rounded-xl overflow-hidden border border-white/10 bg-white/[0.02] aspect-square">
              <img
                src={uploadService.getOptimizedUrl(img.url, 400)}
                alt={img.altText || `Image ${idx + 1}`}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100"%3E%3Crect width="100" height="100" fill="%23222"/%3E%3C/svg%3E';
                }}
              />

              {/* Primary badge */}
              {img.isPrimary && (
                <div className="absolute top-2 left-2 flex items-center gap-1 px-2 py-1 rounded-full bg-gold-400 text-obsidian-900 text-xs font-bold uppercase tracking-[0.15em]">
                  <Star size={8} fill="currentColor" />
                  Primary
                </div>
              )}

              {/* Hover overlay */}
              <div className="absolute inset-0 bg-obsidian-900/70 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 [@media(hover:none)]:bg-obsidian-900/40 transition-opacity flex items-center justify-center gap-2">
                {!img.isPrimary && onSetPrimary && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSetPrimary(idx);
                      toast.success('Set as primary');
                    }}
                    className="p-2 rounded-full bg-gold-400/20 hover:bg-gold-400/40 border border-gold-400/40 text-gold-300 transition-colors"
                    title="Set as primary"
                    aria-label={`Make image ${idx + 1} the main image`}
                  >
                    <Star size={14} />
                  </button>
                )}

                {onRemove && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (window.confirm('Remove this image?')) {
                        onRemove(idx);
                      }
                    }}
                    className="p-2 rounded-full bg-ruby-500/20 hover:bg-ruby-500/40 border border-ruby-400/40 text-ruby-300 transition-colors"
                    title="Remove image"
                    aria-label={`Remove image ${idx + 1}`}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
            {onAltChange && (() => {
              const altId = `img-alt-${idx}`;
              const problem = showAltErrors ? altTextProblem(img.altText, idx + 1) : null;
              return (
                <div>
                  <label htmlFor={altId} className="block text-xs text-obsidian-400 mb-1">Alt text (what the photo shows)</label>
                  <input
                    id={altId}
                    type="text"
                    value={img.altText || ''}
                    maxLength={ALT_TEXT_MAX}
                    placeholder="e.g. Rose gold ring, side view"
                    onChange={(e) => onAltChange(idx, e.target.value)}
                    aria-invalid={problem ? true : undefined}
                    aria-describedby={problem ? `${altId}-err` : undefined}
                    className="input-glass !py-2 !text-xs w-full"
                  />
                  {problem && <p id={`${altId}-err`} className="mt-1 text-xs text-ruby-300">Describe this photo (at least 3 characters)</p>}
                </div>
              );
            })()}
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {currentImages.length === 0 && !uploading && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/[0.02] border border-white/5">
          <ImageIcon size={16} className="text-obsidian-500" />
          <p className="text-xs text-obsidian-500">
            No images yet — upload at least one
          </p>
        </div>
      )}
    </div>
  );
};

export default ImageUpload;