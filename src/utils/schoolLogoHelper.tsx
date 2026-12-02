import React from 'react';

export function getSchoolInitials(name: string): string {
  const cleaned = (name || 'SC').trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export async function compressSchoolLogoFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        const maxDim = 256;
        let width = img.width;
        let height = img.height;

        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }

        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        // Prefer PNG for transparency if small enough, fallback to JPEG
        let dataUrl = canvas.toDataURL('image/png');
        if (dataUrl.length > 180000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        }
        if (dataUrl.length > 230000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.65);
        }
        resolve(dataUrl);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

interface SchoolLogoAvatarProps {
  logoUrl?: string;
  schoolName: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const SchoolLogoAvatar: React.FC<SchoolLogoAvatarProps> = ({
  logoUrl,
  schoolName,
  size = 'md',
  className = '',
}) => {
  const sizeClasses =
    size === 'sm'
      ? 'h-10 w-10 text-sm rounded-xl'
      : size === 'lg'
      ? 'h-16 w-16 text-xl rounded-2xl'
      : 'h-14 w-14 text-lg rounded-xl';

  if (logoUrl && logoUrl.trim().length > 0) {
    return (
      <img
        src={logoUrl}
        alt={schoolName}
        className={`${sizeClasses} object-contain bg-white border border-slate-200/80 p-0.5 shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizeClasses} bg-gradient-to-br from-[#00288e] to-[#1e40af] text-white font-extrabold flex items-center justify-center shadow-xs border border-blue-900/20 shrink-0 select-none ${className}`}
      aria-label={schoolName}
    >
      {getSchoolInitials(schoolName)}
    </div>
  );
};
