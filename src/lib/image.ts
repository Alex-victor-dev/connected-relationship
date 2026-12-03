const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

/** Validates a picked image and shrinks it so uploads stay fast. Throws a friendly message. */
export async function prepareImage(file: File): Promise<File> {
  const type = file.type || "";
  if (!ACCEPTED.includes(type)) {
    throw new Error("Esse arquivo não pode ser usado. Escolha uma foto JPG, PNG ou WEBP.");
  }
  if (file.size > 25 * 1024 * 1024) throw new Error("Essa foto é muito grande. Escolha uma de até 25 MB.");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("Não conseguimos abrir essa imagem. Ela pode estar corrompida.");
  }
  const max = 1600;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.86));
  if (!blob) return file.size <= 10 * 1024 * 1024 ? file : Promise.reject(new Error("Foto muito grande."));
  return new File([blob], "foto.jpg", { type: "image/jpeg" });
}
