/**
 * Shrinks a picked image so it uploads fast and fits the server's limits.
 * Keeps the aspect ratio (no cropping) and returns a JPEG data URL.
 */
export function shrinkImage(
  file: File,
  { max, quality }: { max: number; quality: number },
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type))
      return reject(new Error("Use a JPG, PNG or WEBP image."));
    if (file.size > 10 * 1024 * 1024)
      return reject(new Error("That image is too large (10 MB maximum)."));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(max / img.width, max / img.height, 1);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("Your browser can't process images."));
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("That file isn't a supported image."));
    };
    img.src = url;
  });
}
