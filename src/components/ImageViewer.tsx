'use client';

import React from 'react';
import { X, ZoomIn } from 'lucide-react';

interface ImageViewerProps {
  imageUri: string;
  isOpen: boolean;
  onClose: () => void;
}

export const ImageViewer: React.FC<ImageViewerProps> = ({
  imageUri,
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <button
        className="absolute top-4 right-4 p-2 text-white hover:bg-white/20 rounded-full transition-colors"
        onClick={onClose}
      >
        <X className="w-6 h-6" />
      </button>

      <div className="relative max-w-4xl max-h-full">
        <img
          src={imageUri}
          alt="查看图片"
          className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        />
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 text-white/80 text-sm">
          <ZoomIn className="w-4 h-4" />
          <span>点击任意处关闭</span>
        </div>
      </div>
    </div>
  );
};
