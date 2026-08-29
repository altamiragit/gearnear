"use client";
import { useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Upload, Trash2, Star, X, ImagePlus, Loader2 } from "lucide-react";
import { getListingPhotos, uploadListingPhoto, deleteListingPhoto } from "@/lib/api/supplier";
import type { UserSession } from "@/types/auth";
import Image from "next/image";
import { toast } from "sonner";

interface Props {
  user: UserSession;
  itemId: string;
  itemTitle: string;
  onClose: () => void;
}

const MAX_PHOTOS = 8;
const ACCEPTED = "image/jpeg,image/png,image/webp";

export function PhotoManager({ user, itemId, itemTitle, onClose }: Props) {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const { data: photos = [], isLoading } = useQuery({
    queryKey: ["listing-photos", itemId],
    queryFn: () => getListingPhotos(user.accessToken, itemId),
  });

  const upload = useMutation({
    mutationFn: (file: File) => uploadListingPhoto(user.accessToken, itemId, file),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["listing-photos", itemId] });
      qc.invalidateQueries({ queryKey: ["supplier-listings"] });
      toast.success("Photo added.");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: (photoId: string) => deleteListingPhoto(user.accessToken, itemId, photoId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["listing-photos", itemId] });
      qc.invalidateQueries({ queryKey: ["supplier-listings"] });
      toast.success("Photo removed.");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  function handleFiles(files: FileList | null) {
    if (!files) return;
    const remaining = MAX_PHOTOS - photos.length;
    const toUpload = Array.from(files).slice(0, remaining);
    toUpload.forEach(f => upload.mutate(f));
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    handleFiles(e.dataTransfer.files);
  }

  const canAdd = photos.length < MAX_PHOTOS;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-100">
          <div>
            <h2 className="text-lg font-display font-semibold text-neutral-900">Listing photos</h2>
            <p className="text-xs text-neutral-500 mt-0.5 truncate max-w-sm">{itemTitle}</p>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-neutral-100 rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 p-6">
          {/* Upload zone */}
          {canAdd && (
            <div
              onClick={() => fileRef.current?.click()}
              onDragOver={e => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-colors mb-6 ${
                dragging ? "border-primary-400 bg-primary-50" : "border-neutral-200 hover:border-primary-300 hover:bg-neutral-50"
              }`}
            >
              <input
                ref={fileRef}
                type="file"
                accept={ACCEPTED}
                multiple
                className="hidden"
                onChange={e => handleFiles(e.target.files)}
              />
              {upload.isPending ? (
                <div className="flex items-center justify-center gap-2 text-primary-600">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span className="text-sm">Uploading…</span>
                </div>
              ) : (
                <>
                  <ImagePlus className="w-8 h-8 text-neutral-300 mx-auto mb-2" />
                  <p className="text-sm font-medium text-neutral-600">Drag photos here or click to browse</p>
                  <p className="text-xs text-neutral-400 mt-1">
                    JPEG, PNG, WebP · Up to 10 MB each · {photos.length}/{MAX_PHOTOS} uploaded
                  </p>
                </>
              )}
            </div>
          )}

          {/* Photo grid */}
          {isLoading ? (
            <div className="grid grid-cols-3 gap-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="aspect-square rounded-xl bg-neutral-100 animate-pulse" />
              ))}
            </div>
          ) : photos.length === 0 ? (
            <div className="text-center py-8 text-neutral-400">
              <Upload className="w-8 h-8 mx-auto mb-2 text-neutral-200" />
              <p className="text-sm">No photos yet — add some above.</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              {photos.map(photo => (
                <div key={photo.photoId} className="relative group aspect-square rounded-xl overflow-hidden bg-neutral-100">
                  <Image src={photo.url} alt="" fill className="object-cover" />
                  {photo.isPrimary && (
                    <div className="absolute top-2 left-2 flex items-center gap-1 bg-amber-400 text-white text-xs font-semibold px-2 py-0.5 rounded-full shadow">
                      <Star className="w-3 h-3 fill-white" /> Primary
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                    <button
                      onClick={() => remove.mutate(photo.photoId)}
                      disabled={remove.isPending}
                      className="opacity-0 group-hover:opacity-100 transition-opacity p-2 bg-red-600 text-white rounded-xl hover:bg-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-neutral-100 flex justify-between items-center">
          <p className="text-xs text-neutral-400">
            First photo becomes the primary listing image.
          </p>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-neutral-900 text-white rounded-xl text-sm font-medium hover:bg-neutral-700 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
