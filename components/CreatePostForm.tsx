'use client';

import React from "react"
import { useState, useRef } from 'react';
import { createPost, Category, Token } from '@/lib/db';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { MapPin, Image as ImageIcon, X } from 'lucide-react';

interface CreatePostFormProps {
  userId: string;
  onPostCreated: (token: Token) => void | Promise<void>;
}

export default function CreatePostForm({ userId, onPostCreated }: CreatePostFormProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Category>('Infrastructure');
  const [location, setLocation] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const categories: Category[] = ['Infrastructure', 'Education', 'Electricity', 'Water', 'Roads', 'Healthcare', 'Other'];

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    if (photos.length + files.length > 5) {
      toast.error('Maximum 5 photos allowed');
      return;
    }

    Array.from(files).forEach(file => {
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} is too large. Max size is 5MB`);
        return;
      }

      if (!file.type.startsWith('image/')) {
        toast.error(`${file.name} is not an image`);
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotos(prev => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removePhoto = (index: number) => {
    setPhotos(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (!title.trim()) {
        toast.error('Title is required');
        return;
      }
      if (title.length < 10) {
        toast.error('Title must be at least 10 characters');
        return;
      }
      if (!description.trim()) {
        toast.error('Description is required');
        return;
      }
      if (description.length < 20) {
        toast.error('Description must be at least 20 characters');
        return;
      }

      const { token } = await createPost(userId, title, description, category, location || undefined, photos);
      await onPostCreated(token);

      // Reset form
      setTitle('');
      setDescription('');
      setCategory('Infrastructure');
      setLocation('');
      setPhotos([]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const titleLength = title.length;
  const descLength = description.length;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="block text-sm font-medium text-foreground mb-2">
          Title *
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g., Pothole on Main Street needs urgent repair"
          className="w-full px-4 py-2.5 border border-input rounded-lg bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
          required
          maxLength={100}
        />
        <div className="flex justify-between mt-1">
          <p className="text-xs text-muted-foreground">Minimum 10 characters</p>
          <p className={`text-xs ${titleLength < 10 ? 'text-destructive' : 'text-muted-foreground'}`}>
            {titleLength}/100
          </p>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-foreground mb-2">
          Category *
        </label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as Category)}
          className="w-full px-4 py-2.5 border border-input rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all cursor-pointer"
        >
          {categories.map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-foreground mb-2 flex items-center gap-2">
          <MapPin className="w-4 h-4" />
          Location
        </label>
        <input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="e.g., Main Street near City Hall, Downtown Area"
          className="w-full px-4 py-2.5 border border-input rounded-lg bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
          maxLength={100}
        />
        <p className="text-xs text-muted-foreground mt-1">
          Optional: Help others find the exact location
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-foreground mb-2">
          Description *
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Provide detailed information about the issue, location, and why it needs attention..."
          rows={6}
          className="w-full px-4 py-2.5 border border-input rounded-lg bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none transition-all"
          required
          maxLength={500}
        />
        <div className="flex justify-between mt-1">
          <p className="text-xs text-muted-foreground">Minimum 20 characters</p>
          <p className={`text-xs ${descLength < 20 ? 'text-destructive' : 'text-muted-foreground'}`}>
            {descLength}/500
          </p>
        </div>
      </div>

      {/* Photo Upload Section */}
      <div>
        <label className="block text-sm font-medium text-foreground mb-2 flex items-center gap-2">
          <ImageIcon className="w-4 h-4" />
          Photos (Optional)
        </label>

        <div className="space-y-3">
          {/* Upload Button */}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handlePhotoUpload}
              className="hidden"
              id="photo-upload"
            />
            <label
              htmlFor="photo-upload"
              className="inline-flex items-center gap-2 px-4 py-2.5 border-2 border-dashed border-input rounded-lg bg-muted/30 hover:bg-muted/50 text-foreground cursor-pointer transition-all"
            >
              <ImageIcon className="w-4 h-4" />
              <span className="text-sm">Add Photos</span>
            </label>
            <p className="text-xs text-muted-foreground mt-1">
              Max 5 photos, 5MB each. Supports JPG, PNG, GIF
            </p>
          </div>

          {/* Photo Previews */}
          {photos.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {photos.map((photo, index) => (
                <div key={index} className="relative group">
                  <img
                    src={photo}
                    alt={`Upload ${index + 1}`}
                    className="w-full h-32 object-cover rounded-lg border border-border"
                  />
                  <button
                    type="button"
                    onClick={() => removePhoto(index)}
                    className="absolute top-1 right-1 p-1 bg-destructive text-destructive-foreground rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    aria-label="Remove photo"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <Button
          type="submit"
          disabled={loading || titleLength < 10 || descLength < 20}
          className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          {loading ? 'Posting...' : 'Post Issue'}
        </Button>
      </div>
    </form>
  );
}
