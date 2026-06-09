/**
 * 检测图片是否包含alpha通道数据（透明或半透明像素）
 * 用于判断是否需要保留PNG格式，还是可以转换为WebP以减小文件大小
 *
 * @param dataUrl 图片的data URL
 * @returns Promise<boolean> 是否包含alpha通道数据
 */
export const hasAlphaChannel = async (dataUrl: string): Promise<boolean> => {
  return new Promise(resolve => {
    const img = new Image();

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });

        if (!ctx) {
          resolve(false);
          return;
        }

        ctx.drawImage(img, 0, 0);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        // 检查是否存在alpha值不为255（完全不透明）的像素
        // 只要找到一个透明或半透明的像素，就说明包含alpha通道数据
        for (let i = 3; i < data.length; i += 4) {
          if (data[i] < 255) {
            resolve(true); // 找到透明或半透明像素
            return;
          }
        }

        resolve(false); // 所有像素都是完全不透明的
      } catch (error) {
        console.error('Error checking alpha channel:', error);
        resolve(false);
      }
    };

    img.onerror = error => {
      console.error('Error loading image for alpha check:', error);
      resolve(false);
    };

    img.src = dataUrl;
  });
};
