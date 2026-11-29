export function shrinkPicture(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read"));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("image"));
      image.onload = () => {
        const max = 1280;
        const scale = Math.min(1, max / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const pen = canvas.getContext("2d");
        if (pen === null) {
          reject(new Error("canvas"));
          return;
        }
        pen.drawImage(image, 0, 0, canvas.width, canvas.height);
        const url = canvas.toDataURL("image/jpeg", 0.72);
        const encoded = url.split(",")[1] ?? "";
        if (encoded.length === 0 || encoded.length > 800_000) {
          reject(new Error("size"));
          return;
        }
        resolve(encoded);
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
