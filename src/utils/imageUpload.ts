export async function fileToChatImageDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Vui lòng chọn tệp hình ảnh hợp lệ (PNG, JPG, WEBP, GIF).');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Ảnh quá lớn (tối đa 12MB). Vui lòng chọn ảnh nhẹ hơn.');
  }

  const readAsDataUrl = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          reject(new Error('Không thể đọc dữ liệu ảnh.'));
        }
      };
      reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
      reader.readAsDataURL(blob);
    });

  // Preserve small GIFs directly without re-encoding
  if (file.type === 'image/gif' && file.size <= 1.5 * 1024 * 1024) {
    return readAsDataUrl(file);
  }

  const rawDataUrl = await readAsDataUrl(file);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1280;
      let { width, height } = img;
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
      canvas.width = Math.max(1, width);
      canvas.height = Math.max(1, height);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const outputMime =
        file.type === 'image/png' && file.size <= 350 * 1024
          ? 'image/png'
          : 'image/jpeg';
      const compressed = canvas.toDataURL(outputMime, 0.84);
      resolve(compressed);
    };
    img.onerror = () => reject(new Error('Định dạng hình ảnh không được hỗ trợ.'));
    img.src = rawDataUrl;
  });
}
